import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Search, 
  LayoutGrid, 
  List, 
  Filter, 
  ChevronDown,
  X,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { productService } from '../services/productService';
import { Product, Category } from '../types';
import { ProductCard } from '../components/ProductCard';
import { motion, AnimatePresence } from 'motion/react';

import { useProducts } from '../context/ProductContext';

export function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { products: allProducts, categories, loading } = useProducts();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Filter states
  const categoryId = searchParams.get('category') || 'all';
  const searchQuery = searchParams.get('q') || '';
  const sortBy = searchParams.get('sort') || 'newest';

  const products = useMemo(() => {
    if (categoryId === 'all') return allProducts;
    return allProducts.filter(p => p.categoryId === categoryId);
  }, [allProducts, categoryId]);

  const filteredProducts = useMemo(() => {
    let result = [...products];
    
    // Search filter
    if (searchQuery) {
      result = result.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Sort
    if (sortBy === 'price-low') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'newest') {
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return result;
  }, [products, searchQuery, sortBy]);

  // 当筛选条件改变时，重置到第一页
  useEffect(() => {
    setCurrentPage(1);
  }, [categoryId, searchQuery, sortBy]);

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

  const handleCategoryChange = (id: string) => {
    const params = new URLSearchParams(searchParams);
    if (id === 'all') {
      params.delete('category');
    } else {
      params.set('category', id);
    }
    setSearchParams(params);
  };

  const handleSortChange = (sort: string) => {
    const params = new URLSearchParams(searchParams);
    params.set('sort', sort);
    setSearchParams(params);
  };

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const q = formData.get('search') as string;
    const params = new URLSearchParams(searchParams);
    if (q) {
      params.set('q', q);
    } else {
      params.delete('q');
    }
    setSearchParams(params);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-12">
        <div>
          <h1 className="text-4xl font-black text-gray-900 mb-2">
            {categoryId === 'all' ? '全部商品' : categories.find(c => c.id === categoryId)?.name}
          </h1>
          <p className="text-gray-500 font-medium">
            共发现 {filteredProducts.length} 件智能家电
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <form onSubmit={handleSearch} className="relative flex-1 md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              name="search"
              type="text" 
              defaultValue={searchQuery}
              placeholder="搜索商品名称或描述..."
              className="w-full bg-white border border-gray-100 rounded-2xl py-3 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm"
            />
          </form>

          <div className="flex items-center bg-white border border-gray-100 rounded-2xl p-1 shadow-sm">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-gray-400 hover:bg-gray-50'}`}
            >
              <LayoutGrid size={20} />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-xl transition-all ${viewMode === 'list' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-gray-400 hover:bg-gray-50'}`}
            >
              <List size={20} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-12">
        {/* Sidebar Filters */}
        <aside className="lg:w-64 space-y-10">
          <div>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6">商品分类</h3>
            <div className="space-y-2">
              <button 
                onClick={() => handleCategoryChange('all')}
                className={`w-full text-left px-4 py-3 rounded-2xl font-bold transition-all ${categoryId === 'all' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                全部商品
              </button>
              {categories.map(cat => (
                <button 
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`w-full text-left px-4 py-3 rounded-2xl font-bold transition-all ${categoryId === cat.id ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6">排序方式</h3>
            <select 
              title="排序方式"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="w-full bg-white border border-gray-100 rounded-2xl py-3 px-4 font-bold text-gray-700 focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
            >
              <option value="newest">最新上架</option>
              <option value="price-low">价格从低到高</option>
              <option value="price-high">价格从高到低</option>
            </select>
          </div>

          {(categoryId !== 'all' || searchQuery || sortBy !== 'newest') && (
            <button 
              onClick={clearFilters}
              className="w-full flex items-center justify-center space-x-2 py-3 rounded-2xl border border-dashed border-gray-200 text-gray-400 font-bold hover:border-red-200 hover:text-red-500 transition-all"
            >
              <X size={18} />
              <span>重置所有筛选</span>
            </button>
          )}
        </aside>

        {/* Main Content */}
        <div className="flex-1">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-[32px] h-[450px] animate-pulse border border-gray-100" />
              ))}
            </div>
          ) : currentProducts.length > 0 ? (
            <>
              <div className={viewMode === 'grid' 
                ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8" 
                : "space-y-6"
              }>
                <AnimatePresence mode="popLayout">
                  {currentProducts.map((product) => (
                    <motion.div
                      key={product.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.3 }}
                    >
                      {viewMode === 'grid' ? (
                        <ProductCard 
                          product={product} 
                          onClick={(p) => navigate(`/product/${p.id}`)} 
                        />
                      ) : (
                        <div 
                          onClick={() => navigate(`/product/${product.id}`)}
                          className="bg-white rounded-3xl p-6 border border-gray-100 flex flex-col sm:flex-row gap-8 hover:shadow-xl transition-all cursor-pointer group"
                        >
                          <div className="w-full sm:w-48 h-48 rounded-2xl overflow-hidden bg-gray-100 flex-shrink-0">
                            <img 
                              src={product.images[0]} 
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                              alt={product.name} 
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="flex-1 flex flex-col justify-between py-2">
                            <div className="space-y-2">
                              <h3 className="text-xl font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{product.name}</h3>
                              <p className="text-gray-500 line-clamp-2 leading-relaxed">{product.description}</p>
                            </div>
                            <div className="flex items-center justify-between mt-4">
                              <span className="text-2xl font-black text-gray-900">¥{product.price.toLocaleString()}</span>
                              <button className="bg-gray-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-600 transition-all">
                                立即查看
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
              
              {/* 分页组件 */}
              {!loading && totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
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
                <div className="mt-4 text-center text-sm text-gray-500">
                  第 {currentPage} 页 / 共 {totalPages} 页，显示 {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredProducts.length)} 件，共 {filteredProducts.length} 件
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-[40px] py-32 flex flex-col items-center justify-center text-center space-y-6 border border-dashed border-gray-200">
              <div className="w-24 h-24 bg-gray-50 rounded-[32px] flex items-center justify-center text-gray-300">
                <Search size={48} />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-gray-900">未找到相关商品</h3>
                <p className="text-gray-500 font-medium max-w-xs mx-auto">
                  尝试调整您的搜索关键词或筛选条件以获得更多结果
                </p>
              </div>
              <button 
                onClick={clearFilters}
                className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
              >
                显示全部商品
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
