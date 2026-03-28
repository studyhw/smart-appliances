import React, { useEffect, useState } from 'react';

import { useParams, useNavigate } from 'react-router-dom';
import { 
  ShoppingCart, 
  ChevronLeft, 
  ShieldCheck, 
  Truck, 
  RotateCcw,
  Plus,
  Minus,
  Star
} from 'lucide-react';
import { productService } from '../services/productService';
import { reviewService } from '../services/reviewService';
import { orderService } from '../services/orderService';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Product, Review } from '../types';
import { formatPrice } from '../lib/utils';
import { showToast } from '../lib/toast';
import { motion, AnimatePresence } from 'motion/react';

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);

  // Review state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (id) {
      productService.getProductById(id).then(p => {
        setProduct(p);
        setLoading(false);
      });
      fetchReviews();
    }
  }, [id]);

  useEffect(() => {
    if (user && id) {
      orderService.hasPurchasedProduct(user.uid, id).then(setHasPurchased);
    }
  }, [user, id]);

  const fetchReviews = async () => {
    if (!id) return;
    const [revs, avg] = await Promise.all([
      reviewService.getReviewsByProductId(id),
      reviewService.getAverageRating(id)
    ]);
    setReviews(revs);
    setAverageRating(avg);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id) return;
    if (!newReview.comment.trim()) return;

    setSubmittingReview(true);
    try {
      await reviewService.addReview({
        productId: id,
        userId: user.uid,
        userName: user.displayName || '匿名用户',
        userPhoto: user.photoURL,
        rating: newReview.rating,
        comment: newReview.comment
      });
      setNewReview({ rating: 5, comment: '' });
      setShowReviewForm(false);
      await fetchReviews();
      showToast('评价成功', 'success');
    } catch (error) {
      showToast('评价失败', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/product/${id}` } } });
      return;
    }
    if (!product) return;
    if (product.stock <= 0) {
      showToast('该商品已售罄，无法加入购物车', 'error');
      return;
    }
    if (quantity > product.stock) {
      showToast(`库存不足，最多只能购买 ${product.stock} 件`, 'error');
      return;
    }

    setAddingToCart(true);
    try {
      await addToCart(product.id, quantity);
      showToast('已成功加入购物车', 'success');
    } catch (error) {
      console.error('Failed to add to cart', error);
      showToast('添加失败，请稍后重试', 'error');
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!product) return <div className="min-h-screen flex items-center justify-center">商品未找到</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center space-x-2 text-gray-500 hover:text-indigo-600 mb-8 transition-colors"
      >
        <ChevronLeft size={20} />
        <span>返回</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Images */}
        <div className="space-y-4">
          <div className="aspect-square rounded-3xl overflow-hidden bg-gray-100 border border-gray-100">
            <img 
              src={product.images[activeImage] || 'https://picsum.photos/seed/appliance/800/800'} 
              alt={product.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex space-x-4 overflow-x-auto pb-2">
            {product.images.map((img, i) => (
              <button 
                key={i}
                onClick={() => setActiveImage(i)}
                className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${activeImage === i ? 'border-indigo-600' : 'border-transparent'}`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </button>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="space-y-8">
          <div>
            <div className="flex items-center space-x-2 text-amber-400 mb-4">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star 
                    key={i} 
                    size={18} 
                    fill={i < Math.round(averageRating) ? "currentColor" : "none"} 
                    className={i < Math.round(averageRating) ? "text-amber-400" : "text-gray-300"}
                  />
                ))}
              </div>
              <span className="text-sm text-gray-400 font-medium">{averageRating} ({reviews.length} 条评价)</span>
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">{product.name}</h1>
            <p className="text-gray-500 text-lg leading-relaxed">{product.description}</p>
          </div>

          <div className="flex items-baseline space-x-4">
            <span className="text-4xl font-bold text-indigo-600">{formatPrice(product.price)}</span>
            <span className="text-gray-400 line-through">{formatPrice(product.price * 1.2)}</span>
          </div>

          <div className="space-y-4 pt-6 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-900">选择数量</span>
              <div className="flex items-center space-x-4 bg-gray-100 rounded-xl p-1">
                <button 
                  title="减少数量"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={product.stock <= 0}
                  className="p-2 hover:bg-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Minus size={16} />
                </button>
                <span className="w-8 text-center font-bold">{quantity}</span>
                <button 
                  title="增加数量"
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  disabled={product.stock <= 0 || quantity >= product.stock}
                  className="p-2 hover:bg-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
            <p className={`text-sm ${product.stock <= 0 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
              {product.stock <= 0 ? '已售罄' : `库存剩余: ${product.stock} 件`}
            </p>
          </div>

          <div className="flex space-x-4">
            <button 
              onClick={handleAddToCart}
              disabled={addingToCart || product.stock <= 0}
              className={`flex-1 py-4 rounded-2xl font-bold text-lg transition-all shadow-xl flex items-center justify-center space-x-2 ${
                product.stock <= 0 
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed shadow-gray-200' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200 disabled:bg-gray-300 disabled:shadow-none'
              }`}
            >
              <ShoppingCart size={20} />
              <span>{addingToCart ? '添加中...' : (product.stock <= 0 ? '已售罄' : '加入购物车')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t border-gray-100">
            <div className="flex items-center space-x-3 text-gray-600">
              <Truck size={20} className="text-indigo-600" />
              <span className="text-sm">免费配送</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-600">
              <ShieldCheck size={20} className="text-indigo-600" />
              <span className="text-sm">2年质保</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-600">
              <RotateCcw size={20} className="text-indigo-600" />
              <span className="text-sm">7天无理由</span>
            </div>
          </div>

          {/* Specs */}
          {product.specs && Object.keys(product.specs).length > 0 && (
            <div className="pt-8 border-t border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6">产品规格</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(product.specs).map(([key, value]) => (
                  <div key={key} className="flex justify-between p-4 bg-gray-50 rounded-xl">
                    <span className="text-gray-500">{key}</span>
                    <span className="font-bold text-gray-900">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <div className="mt-24 pt-12 border-t border-gray-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">用户评价</h2>
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-1 text-amber-400">
                <Star size={24} fill="currentColor" />
                <span className="text-3xl font-black text-gray-900">{averageRating}</span>
              </div>
              <span className="text-gray-400">共 {reviews.length} 条真实评价</span>
            </div>
          </div>
          
          {hasPurchased && !showReviewForm && (
            <button 
              onClick={() => setShowReviewForm(true)}
              className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
            >
              发表评价
            </button>
          )}
        </div>

        <AnimatePresence>
          {showReviewForm && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-12"
            >
              <form onSubmit={handleSubmitReview} className="bg-gray-50 p-8 rounded-[40px] space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-gray-900">撰写评价</h3>
                  <button type="button" onClick={() => setShowReviewForm(false)} className="text-gray-400 hover:text-gray-600">
                    取消
                  </button>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-500 uppercase">评分</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        title={`${star} 星评分`}
                        key={star}
                        type="button"
                        onClick={() => setNewReview({ ...newReview, rating: star })}
                        className="transition-transform hover:scale-110"
                      >
                        <Star 
                          size={32} 
                          fill={star <= newReview.rating ? "#fbbf24" : "none"} 
                          className={star <= newReview.rating ? "text-amber-400" : "text-gray-300"}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-500 uppercase">评价内容</label>
                  <textarea
                    required
                    value={newReview.comment}
                    onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                    className="w-full bg-white border-none rounded-2xl p-4 focus:ring-2 focus:ring-indigo-500 min-h-[120px]"
                    placeholder="分享您的使用体验..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {submittingReview ? '提交中...' : '提交评价'}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {reviews.length === 0 ? (
            <div className="md:col-span-2 py-20 text-center bg-gray-50 rounded-[40px]">
              <p className="text-gray-400">暂无评价，快来抢沙发吧！</p>
            </div>
          ) : (
            reviews.map((review) => (
              <div key={review.id} className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img 
                      src={review.userPhoto || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${review.userId}`} 
                      alt={review.userName}
                      className="w-10 h-10 rounded-full bg-gray-100"
                    />
                    <div>
                      <div className="font-bold text-gray-900">{review.userName}</div>
                      <div className="text-xs text-gray-400">{new Date(review.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <div className="flex text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={14} fill={i < review.rating ? "currentColor" : "none"} />
                    ))}
                  </div>
                </div>
                <p className="text-gray-600 leading-relaxed">{review.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
