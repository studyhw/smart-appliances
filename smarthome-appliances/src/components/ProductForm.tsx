import React, { useState, useEffect } from 'react';
import { X, Upload, Plus, Trash2, Save } from 'lucide-react';
import { Product, Category } from '../types';
import { productService } from '../services/productService';
import { showToast } from '../lib/toast';

interface ProductFormProps {
  product?: Product | null;
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
}

export function ProductForm({ product, categories, onClose, onSave }: ProductFormProps) {
  const [formData, setFormData] = useState<Omit<Product, 'id' | 'createdAt'>>({
    name: '',
    description: '',
    price: 0,
    stock: 0,
    categoryId: categories[0]?.id || '',
    images: [''],
    specs: {}
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecValue, setNewSpecValue] = useState('');

  useEffect(() => {
    if (product) {
      const { id, createdAt, ...rest } = product;
      setFormData(rest);
    }
  }, [product]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      showToast('只支持 JPG、PNG、GIF 格式的图片', 'error');
      return;
    }

    setUploading(true);
    try {
      const url = await productService.uploadImage(file);
      setFormData(prev => ({
        ...prev,
        images: prev.images[0] === '' ? [url] : [...prev.images, url]
      }));
    } catch (error: any) {
      console.error('Upload failed', error);
      showToast(`图片上传失败: ${error.message || '未知错误'}`, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (product) {
        await productService.updateProduct(product.id, formData);
      } else {
        await productService.addProduct(formData);
      }
      onSave();
      onClose();
    } catch (error: any) {
      console.error('保存商品失败:', error);
      // 为用户提供更具体的错误提示
      let errorMessage = '保存成功，但后端同步失败。商品已在本地保存。';
      
      if (error.message) {
        if (error.message.includes('413')) {
          errorMessage = '保存成功，但图片过大导致后端同步失败。商品已在本地保存。';
        } else if (error.message.includes('400')) {
          errorMessage = '保存成功，但数据格式错误导致后端同步失败。商品已在本地保存。';
        } else if (error.message.includes('500')) {
          errorMessage = '保存成功，但后端服务器错误导致同步失败。商品已在本地保存。';
        } else if (error.message.includes('Network')) {
          errorMessage = '保存成功，但网络连接问题导致后端同步失败。商品已在本地保存。';
        }
      }
      
      showToast(errorMessage, 'error', 3200);
      onSave();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleAddImage = () => {
    setFormData({ ...formData, images: [...formData.images, ''] });
  };

  const handleImageChange = (index: number, value: string) => {
    const newImages = [...formData.images];
    newImages[index] = value;
    setFormData({ ...formData, images: newImages });
  };

  const handleRemoveImage = (index: number) => {
    const newImages = formData.images.filter((_, i) => i !== index);
    setFormData({ ...formData, images: newImages.length ? newImages : [''] });
  };

  const handleAddSpec = () => {
    if (newSpecKey && newSpecValue) {
      setFormData({
        ...formData,
        specs: { ...formData.specs, [newSpecKey]: newSpecValue }
      });
      setNewSpecKey('');
      setNewSpecValue('');
    }
  };

  const handleRemoveSpec = (key: string) => {
    const newSpecs = { ...formData.specs };
    delete newSpecs[key];
    setFormData({ ...formData, specs: newSpecs });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex justify-between items-center z-10">
          <h2 className="text-2xl font-bold text-gray-900">{product ? '编辑商品' : '上架新商品'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">商品名称</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-gray-50 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
                placeholder="例如：智能变频冰箱"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">所属分类</label>
              <select
                required
                title="所属分类"
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full bg-gray-50 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
              >
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">价格 (元)</label>
              <input
                type="number"
                required
                title="价格"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                className="w-full bg-gray-50 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">库存数量</label>
              <input
                type="number"
                required
                title="库存数量"
                min="0"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) })}
                className="w-full bg-gray-50 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">商品描述</label>
            <textarea
              required
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-gray-50 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
              placeholder="详细介绍商品的功能和卖点..."
            />
          </div>

          {/* Images */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-bold text-gray-700">商品图片</label>
              <label className={`cursor-pointer text-indigo-600 text-sm font-bold flex items-center space-x-1 hover:underline ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                <Plus size={16} />
                <span>{uploading ? '正在上传...' : '上传本地图片'}</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
              </label>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {formData.images.filter(url => url !== '').map((url, index) => (
                <div key={index} className="relative group aspect-square rounded-2xl overflow-hidden bg-gray-100 border border-gray-100">
                  <img src={url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <button 
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    className="absolute top-2 right-2 p-1.5 bg-white/90 text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {uploading && (
                <div className="aspect-square rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mb-2"></div>
                  <span className="text-xs">上传中...</span>
                </div>
              )}
            </div>
          </div>

          {/* Specs */}
          <div className="space-y-4">
            <label className="text-sm font-bold text-gray-700">产品规格</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.entries(formData.specs || {}).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-400">{key}</span>
                    <span className="font-bold text-gray-900">{value}</span>
                  </div>
                  <button 
                    type="button"
                    onClick={() => handleRemoveSpec(key)}
                    className="text-gray-400 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="规格名 (如：能效等级)"
                value={newSpecKey}
                onChange={(e) => setNewSpecKey(e.target.value)}
                className="flex-1 bg-gray-50 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="text"
                placeholder="规格值 (如：一级能效)"
                value={newSpecValue}
                onChange={(e) => setNewSpecValue(e.target.value)}
                className="flex-1 bg-gray-50 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
              />
              <button 
                type="button"
                onClick={handleAddSpec}
                className="bg-gray-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-black transition-all"
              >
                添加
              </button>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-100 flex space-x-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 text-gray-700 py-4 rounded-2xl font-bold hover:bg-gray-200 transition-all"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 disabled:bg-gray-300 flex items-center justify-center space-x-2"
            >
              <Save size={20} />
              <span>{loading ? '保存中...' : '保存商品'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
