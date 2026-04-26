import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, 
  Clock, 
  Truck, 
  PackageCheck, 
  XCircle,
  CreditCard,
  MapPin,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Smartphone,
  Banknote,
  Loader2,
  Edit2,
  User,
  Phone,
  Save,
  X,
  Box,
  Navigation,
  Sparkles
} from 'lucide-react';
import { orderService } from '../services/orderService';
import { productService } from '../services/productService';
import { Order, Product } from '../types';
import { showToast } from '../lib/toast';
import { motion, AnimatePresence } from 'motion/react';

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'wechat' | 'alipay' | 'bank_card'>('wechat');
  const [isEditingShipping, setIsEditingShipping] = useState(false);
  const [editShippingData, setEditShippingData] = useState({
    recipientName: '',
    phoneNumber: '',
    shippingAddress: ''
  });
  const [recommendedProducts, setRecommendedProducts] = useState<Product[]>([]);

  const fetchOrder = async () => {
    if (!id) return;
    try {
      const data = await orderService.getOrderById(id);
      setOrder(data);
      if (data) {
        setEditShippingData({
          recipientName: data.recipientName || '',
          phoneNumber: data.phoneNumber || '',
          shippingAddress: data.shippingAddress || ''
        });
      }
    } catch (error) {
      console.error('Failed to fetch order', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch recommended products
  const fetchRecommendedProducts = async () => {
    try {
      const allProducts = await productService.getProducts();
      // Shuffle and get 3 random products
      const shuffled = [...allProducts].sort(() => 0.5 - Math.random());
      setRecommendedProducts(shuffled.slice(0, 3));
    } catch (error) {
      console.error('Failed to fetch recommended products', error);
    }
  };

  useEffect(() => {
    fetchOrder();
    fetchRecommendedProducts();
  }, [id]);

  const handlePay = async () => {
    if (!order) return;
    setPaying(true);
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    try {
      await orderService.payOrder(order.id, paymentMethod);
      await fetchOrder();
      showToast('支付成功', 'success');
    } catch (error) {
      showToast('支付失败，请重试', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleUpdateShipping = async () => {
    if (!order) return;
    try {
      await orderService.updateOrder(order.id, editShippingData);
      await fetchOrder();
      setIsEditingShipping(false);
      showToast('收货信息已更新', 'success');
    } catch (error) {
      showToast('更新失败', 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={40} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <XCircle className="text-red-500" size={64} />
        <h2 className="text-2xl font-bold text-gray-900">订单不存在</h2>
        <button 
          onClick={() => navigate('/')}
          className="text-indigo-600 font-bold hover:underline"
        >
          返回首页
        </button>
      </div>
    );
  }

  const getStatusInfo = (status: Order['status']) => {
    switch (status) {
      case 'pending': return { icon: Clock, text: '待支付', color: 'text-amber-500', bg: 'bg-amber-50' };
      case 'paid': return { icon: CheckCircle2, text: '已支付', color: 'text-indigo-500', bg: 'bg-indigo-50' };
      case 'shipped': return { icon: Truck, text: '已发货', color: 'text-blue-500', bg: 'bg-blue-50' };
      case 'delivered': return { icon: PackageCheck, text: '已送达', color: 'text-emerald-500', bg: 'bg-emerald-50' };
      case 'cancelled': return { icon: XCircle, text: '已取消', color: 'text-gray-400', bg: 'bg-gray-50' };
      default: return { icon: Clock, text: '未知状态', color: 'text-gray-400', bg: 'bg-gray-50' };
    }
  };

  const statusInfo = getStatusInfo(order.status);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-500 hover:text-indigo-600 transition-colors font-bold"
      >
        <ChevronLeft size={20} />
        返回
      </button>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">订单详情</h1>
          <p className="text-gray-400 mt-1 font-mono">订单号: {order.orderNo || order.id}</p>
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-2xl ${statusInfo.bg} ${statusInfo.color} font-bold`}>
          <statusInfo.icon size={20} />
          <span>{statusInfo.text}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-8">
          {/* Items */}
          <motion.div 
            whileHover={{ y: -4, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)' }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-[40px] border border-gray-100 shadow-sm overflow-hidden"
          >
            <div className="p-8 border-b border-gray-50 bg-gray-50/50">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <CreditCard size={20} />
                商品清单
              </h2>
            </div>
            <div className="p-8 space-y-6">
              {order.items.map((item, index) => (
                <div key={index} className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400">
                    <PackageCheck size={24} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-900">{item.name}</h3>
                    <p className="text-sm text-gray-400">数量: {item.quantity}</p>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gray-900">¥{(item.priceAtPurchase * item.quantity).toLocaleString()}</div>
                    <div className="text-xs text-gray-400">单价: ¥{item.priceAtPurchase}</div>
                  </div>
                </div>
              ))}
              <div className="pt-6 border-t border-gray-50 flex justify-between items-center">
                <span className="text-gray-500 font-bold">总计金额</span>
                <span className="text-2xl font-black text-indigo-600">¥{order.totalAmount.toLocaleString()}</span>
              </div>
            </div>
          </motion.div>

          {/* Shipping & Logistics & Time */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Shipping Info */}
            <motion.div 
              whileHover={{ y: -4, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)' }}
              transition={{ duration: 0.3 }}
              className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  <MapPin size={18} className="text-indigo-600" />
                  收货信息
                </h3>
                {order.status === 'pending' && !isEditingShipping && (
                  <button 
                    onClick={() => setIsEditingShipping(true)}
                    className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1 rounded-lg transition-all flex items-center gap-1"
                  >
                    <Edit2 size={12} />
                    修改
                  </button>
                )}
              </div>

              {isEditingShipping ? (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase">收货人</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                        <input 
                          type="text"
                          title="收货人"
                          value={editShippingData.recipientName}
                          onChange={(e) => setEditShippingData({...editShippingData, recipientName: e.target.value})}
                          className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase">联系电话</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                        <input 
                          type="text"
                          title="联系电话"
                          value={editShippingData.phoneNumber}
                          onChange={(e) => setEditShippingData({...editShippingData, phoneNumber: e.target.value})}
                          className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">详细地址</label>
                    <textarea 
                      title="详细地址"
                      value={editShippingData.shippingAddress}
                      onChange={(e) => setEditShippingData({...editShippingData, shippingAddress: e.target.value})}
                      rows={2}
                      className="w-full px-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button 
                      onClick={() => setIsEditingShipping(false)}
                      className="px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-xl transition-all flex items-center gap-1"
                    >
                      <X size={14} />
                      取消
                    </button>
                    <button 
                      onClick={handleUpdateShipping}
                      className="px-4 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all flex items-center gap-1 shadow-md shadow-indigo-100"
                    >
                      <Save size={14} />
                      保存修改
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-gray-400 uppercase">收货人</p>
                    <p className="font-bold text-gray-900">{order.recipientName || '未设置'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-gray-400 uppercase">联系电话</p>
                    <p className="font-bold text-gray-900">{order.phoneNumber || '未设置'}</p>
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <p className="text-xs font-bold text-gray-400 uppercase">详细地址</p>
                    <p className="text-gray-600 leading-relaxed">{order.shippingAddress}</p>
                  </div>
                </div>
              )}
            </motion.div>

            {/* Logistics Tracking - Show for paid, shipped or delivered orders */}
            {(order.status === 'paid' || order.status === 'shipped' || order.status === 'delivered') && (
              <motion.div
                whileHover={{ y: -4, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)' }}
                transition={{ duration: 0.3 }}
                className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-6"
              >
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  <Truck size={18} className="text-indigo-600" />
                  物流追踪
                </h3>
                <div className="space-y-4">
                  {order.status === 'delivered' ? (
                    <>
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                            <PackageCheck size={20} className="text-emerald-600" />
                          </div>
                          <div className="w-0.5 h-14 bg-emerald-200 mt-2"></div>
                        </div>
                        <div className="flex-1 pb-4">
                          <div className="font-bold text-gray-900 text-lg">已送达</div>
                          <div className="text-sm text-gray-500">您的订单已送达，请确认收货</div>
                          <div className="text-xs text-gray-400 mt-1">{new Date(order.createdAt).toLocaleString()}</div>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <Truck size={20} className="text-blue-600" />
                          </div>
                          <div className="w-0.5 h-14 bg-gray-200 mt-2"></div>
                        </div>
                        <div className="flex-1 pb-4">
                          <div className="font-bold text-gray-900">运输中</div>
                          <div className="text-sm text-gray-500">订单正在配送途中</div>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            <Box size={20} className="text-gray-500" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-gray-900">已发货</div>
                          <div className="text-sm text-gray-500">商家已发货，等待配送</div>
                        </div>
                      </div>
                    </>
                  ) : order.status === 'shipped' ? (
                    <>
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center animate-pulse">
                            <Truck size={20} className="text-blue-600" />
                          </div>
                          <div className="w-0.5 h-14 bg-blue-200 mt-2"></div>
                        </div>
                        <div className="flex-1 pb-4">
                          <div className="font-bold text-gray-900 text-lg">运输中</div>
                          <div className="text-sm text-gray-500">订单正在配送途中，请保持电话畅通</div>
                          <div className="text-xs text-gray-400 mt-1">{new Date(order.createdAt).toLocaleString()}</div>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            <Box size={20} className="text-gray-500" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-gray-900">已发货</div>
                          <div className="text-sm text-gray-500">商家已发货，等待配送</div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Paid status - waiting for shipment */}
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center animate-pulse">
                            <Clock size={20} className="text-amber-600" />
                          </div>
                          <div className="w-0.5 h-14 bg-amber-200 mt-2"></div>
                        </div>
                        <div className="flex-1 pb-4">
                          <div className="font-bold text-gray-900 text-lg">待发货</div>
                          <div className="text-sm text-gray-500">订单已支付，等待商家发货</div>
                          <div className="text-xs text-gray-400 mt-1">{new Date(order.createdAt).toLocaleString()}</div>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            <Box size={20} className="text-gray-400" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-gray-400">未发货</div>
                          <div className="text-sm text-gray-400">商家准备中</div>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Courier Info - Only show for shipped or delivered */}
                {(order.status === 'shipped' || order.status === 'delivered') && (
                  <div className="bg-gray-50 p-4 rounded-2xl space-y-3">
                    <h4 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                      <Navigation size={14} className="text-indigo-600" />
                      配送信息
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">快递公司</span>
                        <p className="font-medium text-gray-900">顺丰速运</p>
                      </div>
                      <div>
                        <span className="text-gray-400">运单号</span>
                        <p className="font-medium text-gray-900">SF{order.id.slice(-10).toUpperCase()}</p>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Order Time - Show when no logistics or take full width */}
            <motion.div 
              whileHover={{ y: -4, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)' }}
              transition={{ duration: 0.3 }}
              className={`bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-4 ${(order.status === 'shipped' || order.status === 'delivered') ? 'lg:col-span-2' : 'lg:col-span-2'}`}
            >
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <Calendar size={18} className="text-indigo-600" />
                下单时间
              </h3>
              <p className="text-gray-600">{new Date(order.createdAt).toLocaleString()}</p>
            </motion.div>
          </div>
        </div>

        {/* Sidebar / Payment */}
        <div className="space-y-8">
          {order.status === 'pending' ? (
            <motion.div 
              whileHover={{ y: -4, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15)' }}
              transition={{ duration: 0.3 }}
              className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-lg space-y-6 sticky top-24"
            >
              <h2 className="text-xl font-bold text-gray-900">选择支付方式</h2>
              
              <div className="space-y-3">
                <button 
                  onClick={() => setPaymentMethod('wechat')}
                  className={`w-full flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                    paymentMethod === 'wechat' ? 'border-indigo-600 bg-indigo-50/50' : 'border-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white">
                    <Smartphone size={20} />
                  </div>
                  <span className="font-bold text-gray-700">微信支付</span>
                </button>

                <button 
                  onClick={() => setPaymentMethod('alipay')}
                  className={`w-full flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                    paymentMethod === 'alipay' ? 'border-indigo-600 bg-indigo-50/50' : 'border-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center text-white">
                    <Wallet size={20} />
                  </div>
                  <span className="font-bold text-gray-700">支付宝</span>
                </button>

                <button 
                  onClick={() => setPaymentMethod('bank_card')}
                  className={`w-full flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                    paymentMethod === 'bank_card' ? 'border-indigo-600 bg-indigo-50/50' : 'border-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="w-10 h-10 bg-gray-800 rounded-xl flex items-center justify-center text-white">
                    <Banknote size={20} />
                  </div>
                  <span className="font-bold text-gray-700">银行卡</span>
                </button>
              </div>

              <button 
                onClick={handlePay}
                disabled={paying}
                className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {paying ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    正在支付...
                  </>
                ) : (
                  '确认支付'
                )}
              </button>
              <p className="text-center text-xs text-gray-400">支付即代表您同意《商城服务协议》</p>
            </motion.div>
          ) : (
            <motion.div 
              whileHover={{ y: -4, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)' }}
              transition={{ duration: 0.3 }}
              className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-6"
            >
              <h2 className="text-xl font-bold text-gray-900">支付信息</h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">支付状态</span>
                  <span className="text-indigo-600 font-bold">已支付</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">支付方式</span>
                  <span className="text-gray-900 font-bold">
                    {order.paymentMethod === 'wechat' ? '微信支付' : 
                     order.paymentMethod === 'alipay' ? '支付宝' : 
                     order.paymentMethod === 'bank_card' ? '银行卡' : 
                     order.paymentMethod ? order.paymentMethod : '未知'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">支付金额</span>
                  <span className="text-gray-900 font-bold">¥{order.totalAmount.toLocaleString()}</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Recommended Products */}
          {recommendedProducts.length > 0 && (
            <motion.div 
              whileHover={{ y: -4, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)' }}
              transition={{ duration: 0.3 }}
              className="bg-white p-6 rounded-[40px] border border-gray-100 shadow-sm space-y-4"
            >
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <Sparkles size={18} className="text-amber-500" />
                推荐商品
              </h3>
              <div className="space-y-3">
                {recommendedProducts.map((product) => (
                  <motion.div
                    key={product.id}
                    whileHover={{ scale: 1.02 }}
                    onClick={() => navigate(`/product/${product.id}`)}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 cursor-pointer hover:bg-indigo-50 transition-colors group"
                  >
                    <div className="w-16 h-16 rounded-xl bg-white overflow-hidden flex-shrink-0">
                      <img 
                        src={product.images?.[0] || 'https://picsum.photos/seed/product/200/200'} 
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-gray-900 text-sm truncate group-hover:text-indigo-600 transition-colors">
                        {product.name}
                      </h4>
                      <p className="text-xs text-gray-400 line-clamp-1">{product.description}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-indigo-600 font-bold text-sm">¥{product.price}</span>
                        <span className="text-xs text-gray-400">库存: {product.stock}</span>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-gray-300 group-hover:text-indigo-600 transition-colors" />
                  </motion.div>
                ))}
              </div>
              <button 
                onClick={() => navigate('/products')}
                className="w-full py-3 bg-gray-50 text-gray-600 rounded-2xl font-bold text-sm hover:bg-indigo-50 hover:text-indigo-600 transition-all"
              >
                查看更多商品
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
