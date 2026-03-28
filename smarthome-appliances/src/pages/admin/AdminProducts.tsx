import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Filter,
  Package,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { productService } from '../../services/productService';
import { Product, Category } from '../../types';
import { formatPrice } from '../../lib/utils';
import { showToast } from '../../lib/toast';
import { ProductForm } from '../../components/ProductForm';

import { useProducts } from '../../context/ProductContext';

export function AdminProducts() {
  const { products, categories, loading, refreshProducts } = useProducts();
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || p.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // 当筛选条件改变时，重置到第一页
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  // 检查URL中的edit参数，自动打开编辑表单
  useEffect(() => {
    const editProductId = searchParams.get('edit');
    if (editProductId && products.length > 0) {
      const productToEdit = products.find(p => p.id === editProductId);
      if (productToEdit) {
        setEditingProduct(productToEdit);
        setIsFormOpen(true);
      }
    }
  }, [searchParams, products]);

  // 分页计算
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentProducts = filteredProducts.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('确定要删除这个商品吗？')) {
      try {
        await productService.deleteProduct(id);
        await refreshProducts();
      } catch (error) {
        showToast('删除失败', 'error');
      }
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };

  const handleAdd = () => {
    setEditingProduct(null);
    setIsFormOpen(true);
  };

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">商品管理</h1>
          <p className="text-sm text-gray-500">共 {products.length} 件商品</p>
        </div>
        <button 
          onClick={handleAdd}
          className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center space-x-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
        >
          <Plus size={20} />
          <span>添加商品</span>
        </button>
      </div>

      {/* Form Modal */}
      {isFormOpen && (
        <ProductForm 
          product={editingProduct}
          categories={categories}
          onClose={() => setIsFormOpen(false)}
          onSave={refreshProducts}
        />
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-3 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="搜索商品名称..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 border-none rounded-xl py-2.5 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Filter className="absolute left-4 top-3 text-gray-400" size={18} />
            <select
              title="选择商品分类"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-gray-50 border-none rounded-xl py-2.5 pl-12 pr-10 focus:ring-2 focus:ring-indigo-500 transition-all appearance-none"
            >
              <option value="all">所有分类</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-8 py-4 font-semibold">商品信息</th>
                <th className="px-8 py-4 font-semibold">分类</th>
                <th className="px-8 py-4 font-semibold">价格</th>
                <th className="px-8 py-4 font-semibold">库存</th>
                <th className="px-8 py-4 font-semibold">状态</th>
                <th className="px-8 py-4 font-semibold text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {currentProducts.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-8 py-4">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                        <img src={product.images[0]} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <div>
                        <div className="font-bold text-gray-900">{product.name}</div>
                        <div className="text-xs text-gray-400 font-mono">ID: {product.id.slice(-8)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-4">
                    <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">
                      {categories.find(c => c.id === product.categoryId)?.name || '未分类'}
                    </span>
                  </td>
                  <td className="px-8 py-4 font-bold text-gray-900">
                    {formatPrice(product.price)}
                  </td>
                  <td className="px-8 py-4">
                    <div className="flex items-center space-x-2">
                      <span className={product.stock < 5 ? 'text-red-500 font-bold' : 'text-gray-900'}>
                        {product.stock}
                      </span>
                      {product.stock < 5 && <AlertCircle size={14} className="text-red-500" />}
                    </div>
                  </td>
                  <td className="px-8 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      product.stock > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {product.stock > 0 ? '销售中' : '已售罄'}
                    </span>
                  </td>
                  <td className="px-8 py-4 text-right">
                    <div className="flex justify-end space-x-2">
                      <button 
                        onClick={() => handleEdit(product)}
                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(product.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {currentProducts.length === 0 && filteredProducts.length === 0 && (
          <div className="p-20 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 text-gray-400 mb-4">
              <Package size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">未找到商品</h3>
            <p className="text-gray-500">尝试更改搜索词或分类过滤</p>
          </div>
        )}

        {/* 分页组件 */}
        {!loading && totalPages > 1 && (
          <div className="p-6 border-t border-gray-100 flex items-center justify-center gap-2">
            {/* 上一页按钮 */}
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className={`p-3 rounded-xl transition-all ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600'
              }`}
            >
              <ChevronLeft size={20} />
            </button>
            
            {/* 页码按钮 */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
              // 只显示当前页附近的页码
              const shouldShow = 
                page === 1 || 
                page === totalPages || 
                (page >= currentPage - 1 && page <= currentPage + 1);
              
              if (!shouldShow && page === currentPage - 2) {
                return (
                  <span key={`ellipsis-${page}`} className="px-2 text-gray-400">...</span>
                );
              }
              if (!shouldShow && page === currentPage + 2) {
                return (
                  <span key={`ellipsis-${page}`} className="px-2 text-gray-400">...</span>
                );
              }
              
              if (!shouldShow) return null;
              
              return (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`w-10 h-10 rounded-xl font-bold transition-all ${
                    page === currentPage
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                      : 'bg-white border border-gray-200 text-gray-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600'
                  }`}
                >
                  {page}
                </button>
              );
            })}
            
            {/* 下一页按钮 */}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className={`p-3 rounded-xl transition-all ${
                currentPage === totalPages
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600'
              }`}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
        
        {/* 页码信息 */}
        {!loading && filteredProducts.length > 0 && (
          <div className="pb-4 text-center text-sm text-gray-500">
            第 {currentPage} 页 / 共 {totalPages} 页，显示 {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredProducts.length)} 件，共 {filteredProducts.length} 件
          </div>
        )}
      </div>
    </div>
  );
}
