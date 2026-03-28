import React from 'react';
import { ShoppingCart, Eye } from 'lucide-react';
import { Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { showToast } from '../lib/toast';

interface ProductCardProps {
  product: Product;
  onClick: (product: Product) => void;
}

export function ProductCard({ product, onClick }: ProductCardProps) {
  const { user } = useAuth();
  const { addToCart } = useCart();

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      showToast('请先登录后再加入购物车', 'info');
      return;
    }
    if (product.stock <= 0) {
      showToast('该商品已售罄，无法加入购物车', 'error');
      return;
    }

    try {
      await addToCart(product.id, 1);
      showToast('已成功加入购物车', 'success');
    } catch (error) {
      console.error('Failed to add to cart', error);
      showToast('添加失败，请稍后重试', 'error');
    }
  };

  return (
    <div 
      onClick={() => onClick(product)}
      className="group bg-white rounded-3xl overflow-hidden border border-gray-100 hover:shadow-2xl hover:shadow-indigo-100 transition-all duration-500 cursor-pointer"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        <img 
          src={product.images[0] || 'https://picsum.photos/seed/placeholder/800/600'} 
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-3">
          <div className="bg-white p-3 rounded-2xl text-gray-900 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
            <Eye size={20} />
          </div>
        </div>
        {product.stock <= 5 && (
          <div className="absolute top-4 left-4 bg-orange-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg uppercase tracking-wider">
            库存紧张
          </div>
        )}
      </div>
      
      <div className="p-6 flex flex-col flex-grow">
        <div className="flex-grow space-y-2">
          <h3 className="text-lg font-bold text-gray-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">
            {product.name}
          </h3>
          <p className="text-sm text-gray-400 line-clamp-2 leading-relaxed min-h-[40px]">
            {product.description}
          </p>
        </div>
        
        <div className="flex items-center justify-between pt-6 mt-auto border-t border-gray-50">
          <div className="flex flex-col">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-0.5">售价</span>
            <span className="text-xl font-black text-gray-900">
              <span className="text-sm mr-0.5 font-medium">¥</span>
              {product.price.toLocaleString()}
            </span>
          </div>
          <button 
            onClick={handleAddToCart}
            disabled={product.stock <= 0}
            className={`p-3.5 rounded-2xl transition-all shadow-lg active:scale-95 ${
              product.stock <= 0 
                ? 'bg-gray-400 text-gray-200 cursor-not-allowed shadow-gray-200' 
                : 'bg-gray-900 text-white hover:bg-indigo-600 shadow-gray-200 hover:shadow-indigo-200'
            }`}
          >
            <ShoppingCart size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
