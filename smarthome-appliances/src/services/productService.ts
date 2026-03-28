import { Product, Category } from '../types';

const CATEGORIES_KEY = 'smarthome_categories';
const API_BASE_URL = 'http://localhost:8080/api';

type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  body?: any;
};

const apiRequest = async (url: string, options: ApiRequestOptions = {}) => {
  const processedOptions = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body: options.body && typeof options.body === 'object' 
      ? JSON.stringify(options.body) 
      : options.body
  };
  
  try {
    const response = await fetch(url, processedOptions);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    return response.json();
  } catch (error: any) {
    console.error('API 请求失败:', {
      url,
      error: error.message,
      stack: error.stack
    });
    throw error;
  }
};

const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-1', name: '智能照明', description: '智能灯泡、灯带及控制器', icon: 'Lamp' },
  { id: 'cat-2', name: '安防监控', description: '摄像头、智能门锁及传感器', icon: 'Shield' },
  { id: 'cat-3', name: '智能家电', description: '扫地机器人、智能插座等', icon: 'Home' },
  { id: 'cat-4', name: '影音娱乐', description: '智能音箱、投屏器等', icon: 'Music' }
];

const compressImageToDataUrl = (file: File): Promise<string> => {
  const MAX_SIZE = 2 * 1024 * 1024;

  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      try {
        const maxWidth = 1200;
        const maxHeight = 1200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = height * (maxWidth / width);
            width = maxWidth;
          }
        } else if (height > maxHeight) {
          width = width * (maxHeight / height);
          height = maxHeight;
        }

        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);

        const compressedDataURL = canvas.toDataURL('image/jpeg', 0.8);
        if (compressedDataURL.length > MAX_SIZE * 1.3) {
          reject(new Error('图片压缩后大小仍然超过限制'));
          return;
        }

        resolve(compressedDataURL);
      } catch (error) {
        reject(new Error('图片压缩失败'));
      }
    };

    img.onerror = () => reject(new Error('图片加载失败'));

    try {
      img.src = URL.createObjectURL(file);
    } catch (error) {
      reject(new Error('创建图片对象失败'));
    }
  });
};

export const productService = {
  async uploadImage(file: File): Promise<string> {
    const MAX_SIZE = 2 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      throw new Error('图片大小不能超过 2MB');
    }

    try {
      const dataUrl = await compressImageToDataUrl(file);
      const response = await apiRequest(`${API_BASE_URL}/uploads/base64`, {
        method: 'POST',
        body: { dataUrl }
      });

      if (response.code === 200 && response.data?.url) {
        return response.data.url;
      }

      throw new Error(response.message || '图片上传失败');
    } catch (error: any) {
      console.error('图片上传到后端失败:', error);
      throw new Error(error.message || '图片上传失败');
    }
  },

  async getCategories(): Promise<Category[]> {
    const response = await apiRequest(`${API_BASE_URL}/categories`);
    if (response.code === 200) {
      return response.data.map((item: any) => ({
        id: item.id.toString(),
        name: item.name,
        description: item.description,
        icon: item.icon || 'Package'
      }));
    }
    throw new Error('无法获取分类数据');
  },

  async addCategory(category: Omit<Category, 'id'>) {
    const backendCategory = {
      name: category.name,
      description: category.description,
      icon: category.icon
    };
    
    const response = await apiRequest(`${API_BASE_URL}/categories`, {
      method: 'POST',
      body: JSON.stringify(backendCategory)
    });
    
    if (response.code === 200) {
      const item = response.data;
      return {
        id: item.id.toString(),
        name: item.name,
        description: item.description,
        icon: item.icon || 'Package'
      };
    } else {
      throw new Error(`后端返回错误：${response.message || '未知错误'}`);
    }
  },

  async updateCategory(id: string, category: Partial<Category>) {
    await apiRequest(`${API_BASE_URL}/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(category)
    });
  },

  async deleteCategory(id: string) {
    await apiRequest(`${API_BASE_URL}/categories/${id}`, {
      method: 'DELETE'
    });
  },

  async getProducts(categoryId?: string): Promise<Product[]> {
    let url = `${API_BASE_URL}/products`;
    if (categoryId && categoryId !== 'all') {
      url += `?categoryId=${categoryId}`;
    }
    
    console.log('开始从后端获取商品数据:', url);
    const response = await apiRequest(url);
    console.log('后端返回响应:', { code: response.code, dataLength: response.data?.length });
    
    if (response.code === 200 && Array.isArray(response.data)) {
      const products: Product[] = [];
      
      for (let i = 0; i < response.data.length; i++) {
        try {
          const item = response.data[i];
          const product: Product = {
            id: item.id.toString(),
            name: item.name || '未命名商品',
            description: item.description || '',
            price: (() => {
              try {
                if (typeof item.price === 'number') {
                  return item.price;
                } else if (typeof item.price === 'string') {
                  return parseFloat(item.price);
                } else if (item.price && typeof item.price === 'object' && item.price.toString) {
                  return parseFloat(item.price.toString());
                } else {
                  return 0;
                }
              } catch (e) {
                console.error(`处理第${i}个商品的 price 失败:`, e);
                return 0;
              }
            })(),
            stock: item.stock || 0,
            categoryId: item.categoryId?.toString() || '',
            images: typeof item.images === 'string' ? (() => {
              try {
                return JSON.parse(item.images);
              } catch (e) {
                console.error(`解析第${i}个商品的 images 失败:`, e);
                return [];
              }
            })() : item.images || [],
            specs: typeof item.specs === 'string' ? (() => {
              try {
                return JSON.parse(item.specs);
              } catch (e) {
                console.error(`解析第${i}个商品的 specs 失败:`, e);
                return {};
              }
            })() : item.specs || {},
            createdAt: item.createdAt || new Date().toISOString()
          };
          products.push(product);
        } catch (error) {
          console.error(`处理第${i}个商品失败:`, error);
          continue;
        }
      }
      
      console.log('成功转换后端数据，商品数量:', products.length);
      
      if (categoryId && categoryId !== 'all') {
        const filtered = products.filter(p => p.categoryId === categoryId);
        console.log('按分类筛选后商品数量:', filtered.length);
        return filtered;
      }
      
      return products.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      console.error('后端返回的数据格式不正确:', response);
      throw new Error('后端数据格式错误');
    }
  },

  async getProductById(id: string): Promise<Product | null> {
    try {
      const response = await apiRequest(`${API_BASE_URL}/products/${id}`);
      if (response.code === 200) {
        const item = response.data;
        return {
          id: item.id.toString(),
          name: item.name,
          description: item.description,
          price: parseFloat(item.price),
          stock: item.stock,
          categoryId: item.categoryId?.toString() || '',
          images: item.images ? JSON.parse(item.images) : [],
          specs: item.specs ? JSON.parse(item.specs) : {},
          createdAt: item.createdAt
        };
      }
    } catch (error) {
      console.error('无法从后端获取商品详情:', error);
      throw error;
    }
    
    return null;
  },

  async addProduct(product: Omit<Product, 'id'>) {
    const backendProduct = {
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      categoryId: product.categoryId && !isNaN(parseInt(product.categoryId)) ? parseInt(product.categoryId) : null,
      images: JSON.stringify(product.images),
      specs: JSON.stringify(product.specs)
    };
    
    console.log('发送到后端的商品数据:', backendProduct);
    
    const response = await apiRequest(`${API_BASE_URL}/products`, {
      method: 'POST',
      body: backendProduct
    });
    
    if (response.code === 200) {
      const item = response.data;
      return {
        id: item.id.toString(),
        name: item.name,
        description: item.description,
        price: typeof item.price === 'number' ? item.price : parseFloat(item.price.toString()),
        stock: item.stock,
        categoryId: item.categoryId?.toString() || '',
        images: typeof item.images === 'string' ? JSON.parse(item.images) : [],
        specs: typeof item.specs === 'string' ? JSON.parse(item.specs) : {},
        createdAt: item.createdAt
      };
    } else {
      throw new Error(`后端返回错误：${response.message || '未知错误'}`);
    }
  },

  async updateProduct(id: string, product: Partial<Product>) {
    const backendProduct = {
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      categoryId: product.categoryId && !isNaN(parseInt(product.categoryId)) ? parseInt(product.categoryId) : null,
      images: product.images ? JSON.stringify(product.images) : undefined,
      specs: product.specs ? JSON.stringify(product.specs) : undefined
    };
    
    console.log('发送到后端的更新数据:', { id, ...backendProduct });
    
    if (!isNaN(parseInt(id))) {
      await apiRequest(`${API_BASE_URL}/products/${id}`, {
        method: 'PUT',
        body: backendProduct
      });
    } else {
      throw new Error('商品 ID 格式不正确');
    }
  },

  async deleteProduct(id: string) {
    await apiRequest(`${API_BASE_URL}/products/${id}`, {
      method: 'DELETE'
    });
  },

  async searchProducts(keyword: string): Promise<Product[]> {
    const products = await this.getProducts();
    return products.filter(p => 
      p.name.toLowerCase().includes(keyword.toLowerCase()) || 
      p.description.toLowerCase().includes(keyword.toLowerCase())
    );
  },

  async getLowStockProducts(threshold: number = 10): Promise<Product[]> {
    const response = await apiRequest(`${API_BASE_URL}/products/low-stock?threshold=${threshold}`);
    if (response.code === 200) {
      return response.data.map((item: any) => ({
        id: item.id.toString(),
        name: item.name,
        description: item.description,
        price: parseFloat(item.price),
        stock: item.stock,
        categoryId: item.categoryId?.toString() || '',
        images: item.images ? JSON.parse(item.images) : [],
        specs: item.specs ? JSON.parse(item.specs) : {},
        createdAt: item.createdAt
      }));
    }
    throw new Error('无法获取低库存商品数据');
  }
};
