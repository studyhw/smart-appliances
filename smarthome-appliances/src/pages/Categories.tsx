import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Tv, 
  Refrigerator, 
  WashingMachine, 
  Microwave, 
  Wind, 
  Package,
  ChevronRight
} from 'lucide-react';
import { useProducts } from '../context/ProductContext';
import { motion } from 'motion/react';

export function Categories() {
  const { categories } = useProducts();

  const categoryIcons: { [key: string]: any } = {
    '电视': Tv,
    '冰箱': Refrigerator,
    '洗衣机': WashingMachine,
    '厨房': Microwave,
    '空调': Wind,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">全部分类</h1>
        <p className="text-gray-500 text-lg">探索我们的智能家电系列，为您的家庭找到完美的解决方案。</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {categories.map((category, index) => {
          const Icon = categoryIcons[category.name] || Package;
          return (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link 
                to={`/products?category=${category.id}`}
                className="group block bg-white rounded-[40px] p-8 border border-gray-100 hover:border-indigo-200 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all h-full"
              >
                <div className="flex items-start justify-between mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all">
                    <Icon size={32} />
                  </div>
                  <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all">
                    <ChevronRight size={20} />
                  </div>
                </div>
                
                <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-indigo-600 transition-colors">
                  {category.name}
                </h3>
                <p className="text-gray-500 leading-relaxed">
                  {category.description || `探索高品质的${category.name}系列产品，享受智能化带来的便捷生活体验。`}
                </p>
                
                <div className="mt-8 flex items-center text-indigo-600 font-bold text-sm opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>浏览产品</span>
                  <ChevronRight size={16} className="ml-1" />
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Empty State */}
      {categories.length === 0 && (
        <div className="text-center py-20 bg-gray-50 rounded-[40px]">
          <Package size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">暂无分类数据</p>
        </div>
      )}
    </div>
  );
}
