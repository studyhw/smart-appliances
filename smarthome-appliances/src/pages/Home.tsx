import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Tv, 
  Refrigerator, 
  WashingMachine, 
  Microwave, 
  Wind, 
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Package,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { productService } from '../services/productService';
import { Product, Category } from '../types';
import { ProductCard } from '../components/ProductCard';
import { PartnerLogos } from '../components/PartnerLogos';
import { motion, AnimatePresence } from 'motion/react';

import { useProducts } from '../context/ProductContext';

// 轮播图数据
const heroSlides = [
  {
    id: 1,
    image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&q=80&w=2000',
    tag: '2026 春季新品上市',
    title: '智享生活',
    subtitle: '从 SmartHome 开始',
    description: '探索最前沿的智能家电，为您的家庭带来前所未有的便捷与舒适。高品质保障，极速送达。',
    primaryBtn: '立即选购',
    secondaryBtn: '查看分类'
  },
  {
    id: 2,
    image: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=2000',
    tag: '限时特惠',
    title: '智能卫浴',
    subtitle: '享受科技带来的舒适',
    description: '智能马桶、恒温花洒、智能浴室镜，打造您的私人SPA空间。限时8折优惠。',
    primaryBtn: '立即选购',
    secondaryBtn: '了解更多'
  },
  {
    id: 3,
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=2000',
    tag: '品质生活',
    title: '智能厨房',
    subtitle: '烹饪从未如此简单',
    description: '智能冰箱、洗碗机、蒸烤箱，让烹饪变成一种享受。全国联保，售后无忧。',
    primaryBtn: '探索厨房',
    secondaryBtn: '查看全部'
  }
];

export function Home() {
  const navigate = useNavigate();
  const { products: allProducts, categories, loading } = useProducts();
  const products = allProducts.slice(0, 8);

  // 轮播图状态
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const categoryIcons: { [key: string]: any } = {
    '电视': Tv,
    '冰箱': Refrigerator,
    '洗衣机': WashingMachine,
    '厨房': Microwave,
    '空调': Wind,
  };

  // 切换到下一张
  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
  }, []);

  // 切换到上一张
  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  }, []);

  // 自动轮播
  useEffect(() => {
    if (!isAutoPlaying) return;
    
    const interval = setInterval(() => {
      nextSlide();
    }, 5000); // 5秒自动切换

    return () => clearInterval(interval);
  }, [isAutoPlaying, nextSlide]);

  // 暂停自动轮播当用户交互时
  const handleManualChange = (callback: () => void) => {
    setIsAutoPlaying(false);
    callback();
    // 3秒后恢复自动轮播
    setTimeout(() => setIsAutoPlaying(true), 3000);
  };

  const currentHero = heroSlides[currentSlide];

  return (
    <div className="space-y-16 pb-20">
      {/* Hero Section - 轮播图 */}
      <section 
        className="relative h-[600px] flex items-center overflow-hidden rounded-3xl mx-4 sm:mx-8 mt-4 bg-gray-900"
        onMouseEnter={() => setIsAutoPlaying(false)}
        onMouseLeave={() => setIsAutoPlaying(true)}
      >
        {/* 轮播图片 */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0 z-0"
          >
            <img 
              src={currentHero.image}
              alt={currentHero.title}
              className="w-full h-full object-cover opacity-60"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
          </motion.div>
        </AnimatePresence>

        {/* 左侧切换按钮 */}
        <button
          onClick={() => handleManualChange(prevSlide)}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 text-white flex items-center justify-center hover:bg-white/40 hover:scale-110 transition-all"
        >
          <ChevronLeft size={24} />
        </button>

        {/* 右侧切换按钮 */}
        <button
          onClick={() => handleManualChange(nextSlide)}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 text-white flex items-center justify-center hover:bg-white/40 hover:scale-110 transition-all"
        >
          <ChevronRight size={24} />
        </button>

        {/* 轮播指示器 */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex space-x-2">
          {heroSlides.map((_, index) => (
            <button
              key={index}
              onClick={() => handleManualChange(() => setCurrentSlide(index))}
              className={`h-2 rounded-full transition-all ${
                index === currentSlide 
                  ? 'w-8 bg-indigo-500' 
                  : 'w-2 bg-white/50 hover:bg-white/70'
              }`}
            />
          ))}
        </div>

        {/* 内容区域 */}
        <div className="relative z-10 max-w-7xl mx-auto px-8 w-full">
          <AnimatePresence mode="wait">
            <motion.div 
              key={currentSlide}
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              transition={{ duration: 0.5 }}
              className="max-w-2xl"
            >
              <span className="inline-block px-4 py-1 rounded-full bg-indigo-600 text-white text-sm font-bold mb-6">
                {currentHero.tag}
              </span>
              <h1 className="text-5xl md:text-7xl font-bold text-white leading-tight mb-6">
                {currentHero.title} <br />
                <span className="text-indigo-400">{currentHero.subtitle}</span>
              </h1>
              <p className="text-xl text-gray-300 mb-10 leading-relaxed">
                {currentHero.description}
              </p>
              <div className="flex flex-wrap gap-4">
                <Link 
                  to="/products" 
                  className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-900/40 flex items-center space-x-2"
                >
                  <span>{currentHero.primaryBtn}</span>
                  <ArrowRight size={20} />
                </Link>
                <Link 
                  to="/categories" 
                  className="bg-white/10 backdrop-blur-md text-white border border-white/20 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-white/20 transition-all"
                >
                  {currentHero.secondaryBtn}
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: Truck, title: '极速物流', desc: '全国主要城市次日达，专业配送团队。' },
            { icon: ShieldCheck, title: '品质保障', desc: '官方正品授权，全国联保，售后无忧。' },
            { icon: RotateCcw, title: '七天退换', desc: '不满意即刻退换，让您的购物零风险。' },
          ].map((feature, i) => (
            <div key={i} className="flex items-start space-x-4 p-6 rounded-2xl bg-white border border-gray-100 shadow-sm">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <feature.icon size={24} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 mb-1">{feature.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">热门分类</h2>
            <p className="text-gray-500">根据您的需求快速查找</p>
          </div>
          <Link to="/categories" className="text-indigo-600 font-bold flex items-center space-x-1 hover:underline">
            <span>全部分类</span>
            <ArrowRight size={16} />
          </Link>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          {categories.slice(0, 5).map((cat) => {
            const Icon = categoryIcons[cat.name] || Package;
            return (
              <Link 
                key={cat.id} 
                to={`/products?category=${cat.id}`}
                className="group flex flex-col items-center p-8 rounded-3xl bg-white border border-gray-100 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-500/5 transition-all"
              >
                <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400 group-hover:bg-indigo-600 group-hover:text-white transition-all mb-4">
                  <Icon size={32} />
                </div>
                <span className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{cat.name}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">精选推荐</h2>
            <p className="text-gray-500">为您挑选的高性价比家电</p>
          </div>
          <Link to="/products" className="text-indigo-600 font-bold flex items-center space-x-1 hover:underline">
            <span>查看更多</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse space-y-4">
                <div className="aspect-square bg-gray-200 rounded-2xl" />
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-4 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {products.map(product => (
              <ProductCard 
                key={product.id} 
                product={product} 
                onClick={(p) => navigate(`/product/${p.id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 合作伙伴Logo滚动 */}
      <PartnerLogos />
    </div>
  );
}
