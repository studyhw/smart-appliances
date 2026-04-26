import { Order, Cart, CartItem, OrderStatus } from '../types';
import { productService } from './productService';

const CARTS_KEY = 'smarthome_carts';
const ORDERS_KEY = 'smarthome_orders';
const API_BASE_URL = 'http://localhost:8080/api';

// API 请求工具函数
const apiRequest = async (url: string, options: RequestInit = {}) => {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }
  
  return response.json();
};

const getLocalCarts = (): Record<string, Cart> => {
  const carts = localStorage.getItem(CARTS_KEY);
  return carts ? JSON.parse(carts) : {};
};

const saveLocalCarts = (carts: Record<string, Cart>) => {
  localStorage.setItem(CARTS_KEY, JSON.stringify(carts));
};

const getLocalOrders = (): Order[] => {
  const raw = localStorage.getItem(ORDERS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as any[];
    return parsed.map((o) => ({
      ...o,
      id: o.id ?? o.orderNo,
      orderNo: o.orderNo ?? o.id
    }));
  } catch {
    return [];
  }
};

const saveLocalOrders = (orders: Order[]) => {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
};

/** 后端自增 ID 形态的字符串（仅数字） */
const isNumericDbId = (s: string) => /^\d+$/.test(s);

function mapBackendOrder(o: any): Order {
  const hasOrderNo = o.orderNo != null && String(o.orderNo).trim() !== '';
  const orderNo = hasOrderNo ? String(o.orderNo).trim() : String(o.id ?? '');
  const uid = o.userUid != null ? String(o.userUid) : String(o.userId);
  const nid = typeof o.id === 'number' ? o.id : Number(o.id);
  return {
    id: orderNo,
    orderNo,
    numericId: Number.isFinite(nid) ? nid : undefined,
    userUid: o.userUid != null ? String(o.userUid) : undefined,
    userId: uid,
    totalAmount: parseFloat(o.totalAmount),
    status: o.status,
    shippingAddress: o.shippingAddress,
    recipientName: o.recipientName,
    phoneNumber: o.phoneNumber,
    paymentMethod: o.paymentMethod,
    createdAt: o.createdAt,
    items: (o.items || []).map((i: any) => ({
      productId: i.productId.toString(),
      quantity: i.quantity,
      priceAtPurchase: parseFloat(i.priceAtPurchase),
      name: i.name
    }))
  };
}

export const orderService = {
  // Cart
  async getCart(userId: string): Promise<Cart | null> {
    try {
      // 尝试从后端获取购物车数据
      const response = await apiRequest(`${API_BASE_URL}/cart/${userId}`);
      if (response.code === 200) {
        // 转换后端数据格式为前端格式
        const items: CartItem[] = response.data.map((item: any) => ({
          productId: item.productId.toString(),
          quantity: item.quantity
        }));
        return { userId, items };
      }
    } catch (error) {
      console.warn('无法从后端获取购物车数据，使用本地缓存:', error);
    }
    
    // 后端不可用时回退到本地存储
    const carts = getLocalCarts();
    return carts[userId] || { userId, items: [] };
  },

  async updateCart(userId: string, items: CartItem[]) {
    try {
      // 先清空后端购物车
      await apiRequest(`${API_BASE_URL}/cart/clear/${userId}`, {
        method: 'DELETE'
      });
      
      // 重新添加所有商品到后端
      const promises = items.map(item => 
        apiRequest(`${API_BASE_URL}/cart/add?userId=${userId}&productId=${item.productId}&quantity=${item.quantity}`, {
          method: 'POST'
        })
      );
      await Promise.all(promises);
    } catch (error) {
      console.warn('无法同步购物车到后端，保存到本地:', error);
      // 回退到本地存储
      const carts = getLocalCarts();
      carts[userId] = { userId, items };
      saveLocalCarts(carts);
    }
  },
  
  async addToCart(userId: string, productId: string, quantity: number = 1): Promise<void> {
    try {
      // 直接调用后端API添加到购物车
      const response = await apiRequest(
        `${API_BASE_URL}/cart/add?userId=${userId}&productId=${productId}&quantity=${quantity}`,
        { method: 'POST' }
      );
      
      if (response.code !== 200) {
        throw new Error(response.message || '添加购物车失败');
      }
      
      console.log('购物车数据已同步到数据库');
    } catch (error) {
      console.warn('添加购物车到数据库失败，尝试本地存储:', error);
      // 回退方案：使用本地存储
      const cart = await this.getCart(userId);
      const items = cart?.items || [];
      const existingItem = items.find(item => item.productId === productId);
      
      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        items.push({ productId, quantity });
      }
      
      const carts = getLocalCarts();
      carts[userId] = { userId, items };
      saveLocalCarts(carts);
      
      // 如果是网络错误，抛出异常让用户知道
      if ((error as Error).message.includes('fetch')) {
        throw new Error('网络连接失败，请检查后端服务是否运行');
      }
    }
  },

  // Orders
  async createOrder(order: Omit<Order, 'id' | 'createdAt' | 'orderNo'>) {
    try {
      // 1. 将前端数据格式转换为后端期望的格式
      const backendOrder = {
        // 直接传uid字符串，后端会映射为内部用户ID
        userId: order.userId,
        totalAmount: order.totalAmount,
        status: order.status,
        shippingAddress: order.shippingAddress,
        recipientName: order.recipientName,
        phoneNumber: order.phoneNumber,
        paymentMethod: order.paymentMethod,
        items: order.items.map(item => ({
          productId: parseInt(item.productId),
          quantity: item.quantity,
          priceAtPurchase: item.priceAtPurchase,
          name: item.name
        }))
      };

      // 2. 调用后端接口创建订单
      const response = await apiRequest(`${API_BASE_URL}/orders`, {
        method: 'POST',
        body: JSON.stringify(backendOrder)
      });

      if (response.code === 200) {
        const data = response.data;
        const orderNo = data?.orderNo != null ? String(data.orderNo) : '';
        if (!orderNo) {
          throw new Error('服务器未返回订单号，无法完成下单，请重试');
        }
        await this.updateCart(order.userId, []);
        // 统一使用业务订单号 orderNo，避免与数据库自增 id 混用导致支付/后台查询失败
        return orderNo;
      }
      throw new Error(response.message || '创建订单失败');
    } catch (error) {
      const msg = (error as Error).message || '';
      // apiRequest 在 HTTP 非 2xx 时会抛出 `HTTP 403: ...`，此类不应写入本地假订单
      if (/^HTTP \d+/.test(msg)) {
        console.error('创建订单失败:', error);
        throw error;
      }
      console.warn('后端不可达，使用本地暂存订单:', error);
      const orders = getLocalOrders();
      const localId = Math.random().toString(36).substring(2, 11);
      const newOrder: Order = {
        ...order,
        id: localId,
        orderNo: localId,
        createdAt: new Date().toISOString()
      };
      orders.push(newOrder);
      saveLocalOrders(orders);
      await this.updateCart(order.userId, []);
      return newOrder.orderNo;
    }
  },

  async getOrders(userId?: string): Promise<Order[]> {
    const localOrders = getLocalOrders();
    try {
      let url = `${API_BASE_URL}/orders`;
      if (userId) {
        url += `?userId=${userId}`;
      }
      
      const response = await apiRequest(url);
      if (response.code === 200) {
        const backendOrders: Order[] = response.data.map((o: any) => mapBackendOrder(o));

        // 合并本地回退订单，避免“后端有响应但本地待支付订单消失”
        const normalizedBackendIds = new Set(backendOrders.map(o => o.orderNo));
        const localFallbackOrders = (userId ? localOrders.filter(o => o.userId === userId) : localOrders)
          .filter(o => !normalizedBackendIds.has(o.id));
        return [...backendOrders, ...localFallbackOrders]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    } catch (error) {
      console.warn('无法从后端获取订单数据，使用本地缓存:', error);
    }

    const orders = localOrders;
    if (userId) {
      return orders.filter(o => o.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async updateOrderStatus(id: string, status: OrderStatus) {
    try {
      const path = isNumericDbId(id)
        ? `${API_BASE_URL}/orders/${id}/status?status=${status}`
        : `${API_BASE_URL}/orders/by-order-no/${encodeURIComponent(id)}/status?status=${status}`;
      const response = await apiRequest(path, {
        method: 'PUT'
      });
      
      if (response.code !== 200) {
        throw new Error(response.message || '更新状态失败');
      }
      
      // 同步更新本地存储
      const orders = getLocalOrders();
      const index = orders.findIndex(o => o.id === id);
      if (index !== -1) {
        orders[index] = { ...orders[index], status };
        saveLocalOrders(orders);
      }
    } catch (error) {
      console.error('更新订单状态失败:', error);
      throw error;
    }
  },

  async updateOrder(id: string, data: Partial<Order>) {
    try {
      const path = isNumericDbId(id)
        ? `${API_BASE_URL}/orders/${id}/details`
        : `${API_BASE_URL}/orders/by-order-no/${encodeURIComponent(id)}`;
      const response = await apiRequest(path, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      
      if (response.code !== 200) {
        throw new Error(response.message || '更新订单失败');
      }
    } catch (error) {
      console.warn('无法更新订单到后端:', error);
    }

    const orders = getLocalOrders();
    const index = orders.findIndex(o => o.id === id);
    if (index !== -1) {
      orders[index] = { ...orders[index], ...data };
      saveLocalOrders(orders);
    }
  },

  async getOrderById(id: string): Promise<Order | null> {
    try {
      const url = isNumericDbId(id)
        ? `${API_BASE_URL}/orders/${id}`
        : `${API_BASE_URL}/orders/by-order-no/${encodeURIComponent(id)}`;
      const response = await apiRequest(url);
      if (response.code === 200) {
        return mapBackendOrder(response.data);
      }
    } catch (error) {
      console.warn('无法从后端获取订单详情:', error);
    }

    const orders = getLocalOrders();
    return orders.find(o => o.id === id) || null;
  },

  async payOrder(id: string, paymentMethod: 'wechat' | 'alipay' | 'bank_card') {
    try {
      const path = isNumericDbId(id)
        ? `${API_BASE_URL}/orders/${id}/status?status=paid&paymentMethod=${paymentMethod}`
        : `${API_BASE_URL}/orders/by-order-no/${encodeURIComponent(id)}/status?status=paid&paymentMethod=${paymentMethod}`;
      const response = await apiRequest(path, {
        method: 'PUT'
      });
      
      if (response.code !== 200) {
        throw new Error(response.message || '支付失败');
      }
    } catch (error) {
      console.warn('后端支付状态更新失败，使用本地存储:', error);
    }

    // 确保本地存储中正确设置支付方式
    const orders = getLocalOrders();
    const index = orders.findIndex(o => o.id === id);
    if (index !== -1) {
      orders[index].status = 'paid';
      orders[index].paymentMethod = paymentMethod;
      saveLocalOrders(orders);
      console.log('本地存储中支付方式已更新:', paymentMethod);
    }
  },

  async hasPurchasedProduct(userId: string, productId: string): Promise<boolean> {
    const orders = await this.getOrders(userId);
    return orders.some(order => 
      order.status !== 'cancelled' && 
      order.items.some(item => item.productId === productId)
    );
  }
};
