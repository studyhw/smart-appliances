import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import { orderService } from '../services/orderService';
import { productService } from '../services/productService';
import { addressService } from '../services/addressService';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductContext';
import { Product, CartItem, Address } from '../types';
import { formatPrice } from '../lib/utils';
import { showToast } from '../lib/toast';
import { motion, AnimatePresence } from 'motion/react';
import { AddressManager } from '../components/AddressManager';

interface CartItemWithProduct extends CartItem {
  product: Product;
}

export function Cart() {
  const { user } = useAuth();
  const { cartItems: rawCartItems, updateQuantity: updateCartQty, removeFromCart: removeCartItem, clearCart } = useCart();
  const { refreshProducts } = useProducts();
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState<CartItemWithProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [shippingInfo, setShippingInfo] = useState({
    recipientName: '',
    phoneNumber: '',
    address: '默认收货地址'
  });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddressSelector, setShowAddressSelector] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);

  useEffect(() => {
    if (user && rawCartItems) {
      fetchProductsForCart();
      fetchUserAddresses();
      // Initialize with user display name if available
      setShippingInfo(prev => ({
        ...prev,
        recipientName: user.displayName || ''
      }));
    } else {
      setLoading(false);
    }
  }, [user, rawCartItems]);

  const fetchUserAddresses = async () => {
    if (!user) return;
    try {
      const userAddresses = await addressService.getAddresses(user.uid);
      setAddresses(userAddresses);
      // 自动选择默认地址
      const defaultAddress = userAddresses.find(addr => addr.isDefault);
      if (defaultAddress) {
        selectAddress(defaultAddress);
      } else if (userAddresses.length > 0) {
        // 没有默认地址时，默认选中第一条，避免每次下单都要重新填写
        selectAddress(userAddresses[0]);
      }
    } catch (error) {
      console.error('加载地址失败:', error);
    }
  };

  const selectAddress = (address: Address) => {
    setSelectedAddress(address);
    setShippingInfo({
      recipientName: address.recipientName,
      phoneNumber: address.phoneNumber,
      address: `${address.province}${address.city}${address.district}${address.detailAddress}`
    });
    setShowAddressSelector(false);
  };

  const fetchProductsForCart = async () => {
    try {
      const itemsWithProducts = await Promise.all(
        rawCartItems.map(async (item) => {
          const product = await productService.getProductById(item.productId);
          return { ...item, product: product! };
        })
      );
      setCartItems(itemsWithProducts.filter(item => item.product));
    } catch (error) {
      console.error('Failed to fetch products for cart', error);
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (productId: string, delta: number) => {
    const item = cartItems.find(i => i.productId === productId);
    if (!item) return;
    
    const newQty = Math.max(1, Math.min(item.product.stock, item.quantity + delta));
    await updateCartQty(productId, newQty);
  };

  const removeItem = async (productId: string) => {
    await removeCartItem(productId);
  };

  const totalAmount = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleCheckout = async () => {
    if (!user) return;
    
    // 检查购物车中是否有已售罄的商品
    const outOfStockItems = cartItems.filter(item => item.product.stock <= 0);
    if (outOfStockItems.length > 0) {
      showToast('购物车中有已售罄的商品，请先移除后再下单', 'error');
      return;
    }
    
    // 检查所有商品库存是否足够
    for (const item of cartItems) {
      if (item.quantity > item.product.stock) {
        showToast(`商品 "${item.product.name}" 库存不足，当前库存: ${item.product.stock} 件`, 'error');
        return;
      }
    }
        userId: user.id.toString(), // 使用数据库自增 ID (user.id) 而非 uid
    setCheckingOut(true);
    try {
      const orderData = {
        userId: user.uid, // 使用uid作为userId，后端会处理类型转换
        items: cartItems.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          priceAtPurchase: item.product.price,
          name: item.product.name
        })),
        totalAmount,
        status: 'pending' as const,
        shippingAddress: shippingInfo.address,
        recipientName: shippingInfo.recipientName || user.displayName || '未命名',
        phoneNumber: shippingInfo.phoneNumber || '未提供'
      };
      
      const orderId = await orderService.createOrder(orderData);
      await clearCart();
      await refreshProducts(); // 刷新商品数据，更新库存显示
      navigate(`/order/${orderId}`);
    } catch (error: any) {
      showToast(error.message || '下单失败', 'error');
    } finally {
      setCheckingOut(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-6">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-gray-400">
          <ShoppingBag size={40} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">请先登录</h2>
        <p className="text-gray-500">登录后即可查看您的购物车</p>
        <button 
          onClick={() => navigate('/login')}
          className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all"
        >
          立即登录
        </button>
      </div>
    );
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;

  if (cartItems.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-6">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-gray-400">
          <ShoppingBag size={40} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">购物车是空的</h2>
        <p className="text-gray-500">快去选购心仪的家电吧</p>
        <Link 
          to="/products"
          className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all"
        >
          去逛逛
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-10">购物车</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* List */}
        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence>
            {cartItems.map((item) => (
              <motion.div 
                key={item.productId}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`flex items-center space-x-6 p-6 rounded-3xl border shadow-sm ${
                  item.product.stock <= 0 
                    ? 'bg-red-50 border-red-200' 
                    : 'bg-white border-gray-100'
                }`}
              >
                <Link to={`/product/${item.productId}`} className="w-24 h-24 flex-shrink-0 rounded-2xl overflow-hidden bg-gray-50">
                  <img src={item.product.images[0]} alt={item.product.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </Link>
                
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${item.productId}`}>
                    <h3 className="text-lg font-bold text-gray-900 mb-1 truncate hover:text-indigo-600 transition-colors">
                      {item.product.name}
                    </h3>
                  </Link>
                  <p className="text-indigo-600 font-bold mb-2">{formatPrice(item.product.price)}</p>
                  
                  {item.product.stock <= 0 ? (
                    <p className="text-red-600 font-bold text-sm mb-4">该商品已售罄，请从购物车移除</p>
                  ) : (
                    <p className="text-sm text-gray-500 mb-4">库存剩余: {item.product.stock} 件</p>
                  )}
                  
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-3 bg-gray-50 rounded-lg p-1">
                      <button 
                        title="减少数量"
                        onClick={() => updateQuantity(item.productId, -1)}
                        disabled={item.product.stock <= 0}
                        className={`p-1 rounded transition-colors ${
                          item.product.stock <= 0 
                            ? 'opacity-50 cursor-not-allowed' 
                            : 'hover:bg-white'
                        }`}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                      <button 
                        title="增加数量"
                        onClick={() => updateQuantity(item.productId, 1)}
                        disabled={item.product.stock <= 0 || item.quantity >= item.product.stock}
                        className={`p-1 rounded transition-colors ${
                          item.product.stock <= 0 || item.quantity >= item.product.stock
                            ? 'opacity-50 cursor-not-allowed' 
                            : 'hover:bg-white'
                        }`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button 
                      title="删除商品"
                      onClick={() => removeItem(item.productId)}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="text-right hidden sm:block">
                  <p className={`text-lg font-bold ${item.product.stock <= 0 ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                    {formatPrice(item.product.price * item.quantity)}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 sticky top-24 space-y-6">
            <h2 className="text-xl font-bold text-gray-900">订单摘要</h2>
            
            <div className="space-y-4">
              {/* 地址选择器 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-400 uppercase">收货地址</label>
                  <button
                    onClick={() => setShowAddressSelector(!showAddressSelector)}
                    className="flex items-center space-x-1 text-indigo-600 text-sm font-bold hover:underline"
                  >
                    {showAddressSelector ? '收起' : '选择地址'}
                    {showAddressSelector ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
                
                <AnimatePresence>
                  {showAddressSelector && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border border-gray-100 rounded-xl bg-white p-4 max-h-96 overflow-y-auto"
                    >
                      <AddressManager 
                        userId={user.uid} 
                        onAddressSelect={selectAddress} 
                        showSelectMode
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase">收货人</label>
                <input 
                  type="text"
                  value={shippingInfo.recipientName}
                  onChange={(e) => setShippingInfo({...shippingInfo, recipientName: e.target.value})}
                  placeholder="姓名"
                  className="w-full bg-gray-50 border-none rounded-xl py-2 px-4 focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase">联系电话</label>
                <input 
                  type="text"
                  value={shippingInfo.phoneNumber}
                  onChange={(e) => setShippingInfo({...shippingInfo, phoneNumber: e.target.value})}
                  placeholder="电话号码"
                  className="w-full bg-gray-50 border-none rounded-xl py-2 px-4 focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase">详细地址</label>
                <textarea 
                  value={shippingInfo.address}
                  onChange={(e) => setShippingInfo({...shippingInfo, address: e.target.value})}
                  placeholder="收货地址"
                  rows={2}
                  className="w-full bg-gray-50 border-none rounded-xl py-2 px-4 focus:ring-2 focus:ring-indigo-500 transition-all text-sm resize-none"
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-gray-100">
              <div className="flex justify-between text-gray-500">
                <span>商品总额</span>
                <span>{formatPrice(totalAmount)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>运费</span>
                <span className="text-emerald-500">免费</span>
              </div>
              <div className="pt-4 border-t border-gray-100 flex justify-between items-end">
                <span className="font-bold text-gray-900 text-lg">总计</span>
                <span className="font-bold text-indigo-600 text-3xl">{formatPrice(totalAmount)}</span>
              </div>
            </div>

            <button 
              onClick={handleCheckout}
              disabled={checkingOut}
              className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 disabled:bg-gray-300 disabled:shadow-none flex items-center justify-center space-x-2"
            >
              <span>{checkingOut ? '正在下单...' : '立即结算'}</span>
              {!checkingOut && <ArrowRight size={20} />}
            </button>

            <p className="mt-6 text-center text-xs text-gray-400">
              点击结算即表示您同意我们的服务条款和隐私政策
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
