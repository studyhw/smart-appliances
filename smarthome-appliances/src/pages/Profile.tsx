import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  User, 
  Mail, 
  Calendar, 
  ShoppingBag, 
  ChevronRight, 
  Clock, 
  CheckCircle2, 
  Truck, 
  PackageCheck, 
  XCircle,
  LogOut,
  Settings,
  ShieldCheck,
  Edit3,
  Save,
  X,
  Key,
  Loader2,
  Camera,
  Image as ImageIcon,
  RefreshCw,
  MapPin,
  Phone,
  Navigation,
  Box
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { orderService } from '../services/orderService';
import { Order } from '../types';
import { showToast } from '../lib/toast';
import { motion, AnimatePresence } from 'motion/react';
import { AddressManager } from '../components/AddressManager';

export function Profile() {
  const { user, logout, updateProfile, updateAvatar, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Settings state
  const [showSettings, setShowSettings] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(user?.displayName || '');
  const [isUpdatingName, setIsUpdatingName] = useState(false);

  // Avatar state
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);
  const [customSeed, setCustomSeed] = useState('');

  // Password state
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwords, setPasswords] = useState({ old: '', new: '', confirm: '' });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordFormError, setPasswordFormError] = useState<string | null>(null);

  // Logistics tracking state
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchOrders();
      setNewName(user.displayName || '');
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const data = await orderService.getOrders(user?.uid);
      setOrders(data);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateName = async () => {
    if (!newName.trim()) return;
    setIsUpdatingName(true);
    try {
      await updateProfile(newName);
      setIsEditingName(false);
      showToast('用户名已更新', 'success');
    } catch (error: any) {
      showToast(error.message || '更新失败', 'error');
    } finally {
      setIsUpdatingName(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFormError(null);

    if (passwords.new !== passwords.confirm) {
      setPasswordFormError('两次输入的新密码不一致');
      return;
    }
    if (passwords.new.length < 6) {
      setPasswordFormError('新密码长度至少为 6 位');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await updatePassword(passwords.old, passwords.new);
      setPasswords({ old: '', new: '', confirm: '' });
      setShowPasswordForm(false);
      showToast('密码已成功修改', 'success');
    } catch (error: any) {
      setPasswordFormError(error.message || '修改失败');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleAvatarChange = async (url: string) => {
    setIsUpdatingAvatar(true);
    try {
      await updateAvatar(url);
      setShowAvatarPicker(false);
    } catch (error: any) {
      showToast(error.message || '头像更新失败', 'error');
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('图片大小不能超过 2MB', 'error');
      return;
    }

    // 使用canvas压缩图片，减少DataURL大小
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      // 计算压缩后的尺寸，保持宽高比
      const maxWidth = 800;
      const maxHeight = 800;
      let width = img.width;
      let height = img.height;
      
      if (width > height) {
        if (width > maxWidth) {
          height = height * (maxWidth / width);
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = width * (maxHeight / height);
          height = maxHeight;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      
      // 绘制压缩后的图片
      ctx?.drawImage(img, 0, 0, width, height);
      
      // 转换为DataURL，质量设置为0.7
      const compressedDataURL = canvas.toDataURL('image/jpeg', 0.7);
      handleAvatarChange(compressedDataURL);
    };
    
    img.onerror = () => {
      // 如果图片加载失败，使用原始方式读取
      const reader = new FileReader();
      reader.onloadend = () => {
        handleAvatarChange(reader.result as string);
      };
      reader.onerror = () => {
        showToast('图片读取失败，请重试', 'error');
      };
      reader.readAsDataURL(file);
    };
    
    img.src = URL.createObjectURL(file);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (!user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <User size={64} className="text-gray-200" />
        <h2 className="text-2xl font-bold text-gray-900">请先登录</h2>
        <button 
          onClick={() => navigate('/login')}
          className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-indigo-700 transition-all"
        >
          立即登录
        </button>
      </div>
    );
  }

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'pending': return <span className="px-3 py-1 bg-amber-50 text-amber-500 rounded-full text-xs font-bold">待支付</span>;
      case 'paid': return <span className="px-3 py-1 bg-indigo-50 text-indigo-500 rounded-full text-xs font-bold">已支付</span>;
      case 'shipped': return <span className="px-3 py-1 bg-blue-50 text-blue-500 rounded-full text-xs font-bold">已发货</span>;
      case 'delivered': return <span className="px-3 py-1 bg-emerald-50 text-emerald-500 rounded-full text-xs font-bold">已送达</span>;
      case 'cancelled': return <span className="px-3 py-1 bg-gray-50 text-gray-400 rounded-full text-xs font-bold">已取消</span>;
      default: return null;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-12">
      {/* User Header */}
      <div className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm flex flex-col md:flex-row items-center gap-8">
        <div className="relative group">
          <img 
            src={user.photoURL || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${user.email}`} 
            alt={user.displayName}
            className="w-32 h-32 rounded-[40px] object-cover bg-gray-50 border-4 border-white shadow-xl transition-transform group-hover:scale-105"
          />
          <button 
            onClick={() => setShowAvatarPicker(!showAvatarPicker)}
            className="absolute -bottom-2 -right-2 bg-indigo-600 text-white p-2.5 rounded-2xl shadow-lg hover:bg-indigo-700 transition-all hover:scale-110 active:scale-95"
            title="更换头像"
          >
            {isUpdatingAvatar ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
          </button>

          <AnimatePresence>
            {showAvatarPicker && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                className="absolute top-full left-0 mt-4 w-72 bg-white rounded-3xl shadow-2xl border border-gray-100 p-4 z-50"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-900">选择头像</h3>
                  <button onClick={() => setShowAvatarPicker(false)} className="text-gray-400 hover:text-gray-600">
                    <X size={18} />
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2 mb-4">
                  {['Felix', 'Aneka', 'Milo', 'Luna', 'Oliver', 'Leo', 'Mia', 'Max'].map(seed => (
                    <button 
                      key={seed}
                      onClick={() => handleAvatarChange(`https://api.dicebear.com/7.x/pixel-art/svg?seed=${seed}`)}
                      className="w-full aspect-square rounded-xl bg-gray-50 hover:bg-indigo-50 border-2 border-transparent hover:border-indigo-200 transition-all overflow-hidden"
                    >
                      <img src={`https://api.dicebear.com/7.x/pixel-art/svg?seed=${seed}`} alt={seed} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      placeholder="自定义种子..."
                      value={customSeed}
                      onChange={(e) => setCustomSeed(e.target.value)}
                      className="flex-1 bg-gray-50 border-none rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                    />
                    <button 
                      onClick={() => customSeed && handleAvatarChange(`https://api.dicebear.com/7.x/pixel-art/svg?seed=${customSeed}`)}
                      className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                    >
                      <RefreshCw size={16} />
                    </button>
                  </div>

                  <label className="flex items-center justify-center gap-2 w-full py-2.5 bg-gray-50 text-gray-600 rounded-xl font-bold text-sm cursor-pointer hover:bg-gray-100 transition-all">
                    <ImageIcon size={16} />
                    上传图片
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="flex-1 text-center md:text-left space-y-2">
          <div className="flex items-center justify-center md:justify-start gap-3">
            {isEditingName ? (
              <div className="flex items-center gap-2">
                <input 
                  type="text"
                  title="用户名"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="text-2xl font-black text-gray-900 bg-gray-50 border-none rounded-xl px-3 py-1 focus:ring-2 focus:ring-indigo-500 w-48"
                  autoFocus
                />
                <button 
                  onClick={handleUpdateName}
                  disabled={isUpdatingName}
                  className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isUpdatingName ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                </button>
                <button 
                  onClick={() => { setIsEditingName(false); setNewName(user.displayName || ''); }}
                  className="p-2 bg-gray-100 text-gray-500 rounded-xl hover:bg-gray-200"
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <>
                <h1 className="text-3xl font-black text-gray-900">{user.displayName}</h1>
                <button 
                  onClick={() => setIsEditingName(true)}
                  className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                  title="修改用户名"
                >
                  <Edit3 size={18} />
                </button>
              </>
            )}
          </div>
          <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-gray-400">
            <div className="flex items-center gap-1.5">
              <Mail size={16} />
              {user.email}
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={16} />
              注册于 {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '未知'}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className={`flex items-center gap-2 px-6 py-3 font-bold rounded-2xl transition-all ${
              showSettings ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <Settings size={20} className={showSettings ? 'animate-spin-slow' : ''} />
            账号设置
          </button>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-6 py-3 text-red-500 font-bold hover:bg-red-50 rounded-2xl transition-all"
          >
            <LogOut size={20} />
            退出登录
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-8"
          >
            <div className="flex items-center gap-3 border-b border-gray-50 pb-4">
              <ShieldCheck className="text-indigo-600" size={24} />
              <h2 className="text-xl font-bold text-gray-900">安全设置</h2>
            </div>

            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2">
                    <Key size={18} className="text-gray-400" />
                    登录密码
                  </h3>
                  <p className="text-sm text-gray-400">定期更换密码可以提高账号安全性</p>
                </div>
                {!showPasswordForm ? (
                  <button 
                    onClick={() => setShowPasswordForm(true)}
                    className="px-6 py-2 border-2 border-gray-100 text-gray-600 font-bold rounded-xl hover:border-indigo-600 hover:text-indigo-600 transition-all"
                  >
                    修改密码
                  </button>
                ) : (
                  <button 
                    onClick={() => setShowPasswordForm(false)}
                    className="px-6 py-2 text-gray-400 font-bold hover:text-gray-600"
                  >
                    取消
                  </button>
                )}
              </div>

              {showPasswordForm && (
                <form onSubmit={handleUpdatePassword} className="bg-gray-50 p-6 rounded-3xl space-y-4 max-w-md animate-in fade-in slide-in-from-top-4 duration-300">
                  {passwordFormError && (
                    <motion.div 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-3 bg-red-50 text-red-500 text-sm font-bold rounded-xl flex items-center gap-2"
                    >
                      <XCircle size={16} />
                      {passwordFormError}
                    </motion.div>
                  )}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">当前密码</label>
                    <input 
                      type="password"
                      title="当前密码"
                      required
                      value={passwords.old}
                      onChange={(e) => {
                        setPasswords({...passwords, old: e.target.value});
                        setPasswordFormError(null);
                      }}
                      className="w-full bg-white border-none rounded-xl py-2 px-4 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">新密码</label>
                    <input 
                      type="password"
                      title="新密码"
                      required
                      value={passwords.new}
                      onChange={(e) => {
                        setPasswords({...passwords, new: e.target.value});
                        setPasswordFormError(null);
                      }}
                      className="w-full bg-white border-none rounded-xl py-2 px-4 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">确认新密码</label>
                    <input 
                      type="password"
                      title="确认新密码"
                      required
                      value={passwords.confirm}
                      onChange={(e) => {
                        setPasswords({...passwords, confirm: e.target.value});
                        setPasswordFormError(null);
                      }}
                      className="w-full bg-white border-none rounded-xl py-2 px-4 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <button 
                    type="submit"
                    disabled={isUpdatingPassword}
                    className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isUpdatingPassword ? <Loader2 className="animate-spin" size={20} /> : '确认修改'}
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Address Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <MapPin size={24} className="text-indigo-600" />
            我的地址
          </h2>
        </div>
        <AddressManager userId={user.uid} />
      </div>

      {/* Orders Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingBag size={24} className="text-indigo-600" />
            我的订单
          </h2>
          <span className="text-sm text-gray-400 font-bold">{orders.length} 个订单</span>
        </div>

        {loading ? (
          <div className="py-20 text-center text-gray-400">加载中...</div>
        ) : orders.length === 0 ? (
          <div className="bg-white p-20 rounded-[40px] border border-gray-100 shadow-sm text-center space-y-4">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-300 mx-auto">
              <ShoppingBag size={32} />
            </div>
            <p className="text-gray-500 font-medium">您还没有任何订单</p>
            <Link to="/products" className="inline-block text-indigo-600 font-bold hover:underline">
              去商城逛逛
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {orders.map((order) => (
              <div 
                key={order.id}
                className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all group overflow-hidden"
              >
                {/* Order Header */}
                <div 
                  className="p-6 cursor-pointer"
                  onClick={() => setExpandedOrderId(expandedOrderId === order.id ? null : order.id)}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        <ShoppingBag size={20} />
                      </div>
                      <div>
                        <div className="font-bold text-gray-900">订单 #{order.id.slice(-8).toUpperCase()}</div>
                        <div className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleString()}</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between md:justify-end gap-8">
                      <div className="text-right">
                        <div className="text-lg font-black text-gray-900">¥{order.totalAmount.toLocaleString()}</div>
                        <div className="text-xs text-gray-400">{order.items.length} 件商品</div>
                      </div>
                      <div className="flex items-center gap-4">
                        {getStatusBadge(order.status)}
                        <ChevronRight 
                          size={20} 
                          className={`text-gray-300 group-hover:text-indigo-600 transition-all duration-300 ${expandedOrderId === order.id ? 'rotate-90' : ''}`} 
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Logistics Tracking Detail */}
                <AnimatePresence>
                  {expandedOrderId === order.id && (order.status === 'shipped' || order.status === 'delivered') && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="border-t border-gray-100 bg-gray-50/50"
                    >
                      <div className="p-6 space-y-6">
                        {/* Shipping Info */}
                        <div className="bg-white p-4 rounded-2xl border border-gray-100">
                          <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <MapPin size={16} className="text-indigo-600" />
                            收货信息
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <User size={14} className="text-gray-400" />
                              <span className="text-gray-600">收货人：</span>
                              <span className="font-medium text-gray-900">{order.recipientName || '未填写'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Phone size={14} className="text-gray-400" />
                              <span className="text-gray-600">联系电话：</span>
                              <span className="font-medium text-gray-900">{order.phoneNumber || '未填写'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Navigation size={14} className="text-gray-400" />
                              <span className="text-gray-600">收货地址：</span>
                              <span className="font-medium text-gray-900">{order.shippingAddress || '未填写'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Logistics Timeline */}
                        <div className="bg-white p-4 rounded-2xl border border-gray-100">
                          <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <Truck size={16} className="text-indigo-600" />
                            物流追踪
                          </h4>
                          <div className="space-y-4">
                            {order.status === 'delivered' ? (
                              <>
                                <div className="flex gap-4">
                                  <div className="flex flex-col items-center">
                                    <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                                      <PackageCheck size={16} className="text-emerald-600" />
                                    </div>
                                    <div className="w-0.5 h-12 bg-emerald-200 mt-2"></div>
                                  </div>
                                  <div className="flex-1 pb-4">
                                    <div className="font-bold text-gray-900">已送达</div>
                                    <div className="text-sm text-gray-500">您的订单已送达，请确认收货</div>
                                    <div className="text-xs text-gray-400 mt-1">{new Date(order.createdAt).toLocaleString()}</div>
                                  </div>
                                </div>
                                <div className="flex gap-4">
                                  <div className="flex flex-col items-center">
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                      <Truck size={16} className="text-blue-600" />
                                    </div>
                                    <div className="w-0.5 h-12 bg-gray-200 mt-2"></div>
                                  </div>
                                  <div className="flex-1 pb-4">
                                    <div className="font-bold text-gray-900">运输中</div>
                                    <div className="text-sm text-gray-500">订单正在配送途中</div>
                                  </div>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="flex gap-4">
                                  <div className="flex flex-col items-center">
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center animate-pulse">
                                      <Truck size={16} className="text-blue-600" />
                                    </div>
                                    <div className="w-0.5 h-12 bg-blue-200 mt-2"></div>
                                  </div>
                                  <div className="flex-1 pb-4">
                                    <div className="font-bold text-gray-900">运输中</div>
                                    <div className="text-sm text-gray-500">订单正在配送途中，请保持电话畅通</div>
                                    <div className="text-xs text-gray-400 mt-1">{new Date(order.createdAt).toLocaleString()}</div>
                                  </div>
                                </div>
                              </>
                            )}
                            <div className="flex gap-4">
                              <div className="flex flex-col items-center">
                                <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                                  <Box size={16} className="text-gray-500" />
                                </div>
                              </div>
                              <div className="flex-1">
                                <div className="font-bold text-gray-900">已发货</div>
                                <div className="text-sm text-gray-500">商家已发货，等待配送</div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* View Detail Button */}
                        <Link 
                          to={`/order/${order.id}`}
                          className="block w-full py-3 bg-indigo-600 text-white text-center rounded-2xl font-bold hover:bg-indigo-700 transition-all"
                        >
                          查看订单详情
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Simple View for non-shipped orders */}
                {expandedOrderId === order.id && order.status !== 'shipped' && order.status !== 'delivered' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="border-t border-gray-100 bg-gray-50/50 p-6"
                  >
                    <Link 
                      to={`/order/${order.id}`}
                      className="block w-full py-3 bg-indigo-600 text-white text-center rounded-2xl font-bold hover:bg-indigo-700 transition-all"
                    >
                      查看订单详情
                    </Link>
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
