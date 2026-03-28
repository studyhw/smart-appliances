import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  ShoppingCart, 
  User, 
  Search, 
  Menu, 
  X, 
  LogOut, 
  LayoutDashboard,
  Home,
  Package
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { orderService } from '../services/orderService';
import { cn } from '../lib/utils';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { cartCount } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [unpaidOrderCount, setUnpaidOrderCount] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      setIsMenuOpen(false);
    }
  };

  // 获取未支付订单数量
  useEffect(() => {
    const fetchUnpaidOrders = async () => {
      if (user) {
        try {
          // 传递userId参数，只获取当前用户的订单
          const orders = await orderService.getOrders(user.uid);
          const unpaid = orders.filter(order => order.status === 'pending');
          setUnpaidOrderCount(unpaid.length);
          console.log('未支付订单数量:', unpaid.length);
          console.log('所有订单:', orders);
        } catch (error) {
          console.error('Failed to fetch unpaid orders', error);
        }
      } else {
        setUnpaidOrderCount(0);
      }
    };

    fetchUnpaidOrders();
  }, [user, location.pathname]);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
              S
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
              SmartHome
            </span>
          </Link>

          {/* Desktop Search */}
          <div className="hidden md:flex flex-1 max-w-md mx-8">
            <form onSubmit={handleSearch} className="relative w-full">
              <input
                type="text"
                placeholder="搜索家电..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-100 border-none rounded-full py-2 pl-10 pr-4 focus:ring-2 focus:ring-indigo-500 transition-all"
              />
              <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            </form>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-6">
            <Link to="/products" className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">
              所有商品
            </Link>
            
            {isAdmin && (
              <Link to="/admin" className="flex items-center space-x-1 text-indigo-600 font-semibold">
                <LayoutDashboard size={18} />
                <span>管理后台</span>
              </Link>
            )}

            <Link to="/cart" className="relative text-gray-600 hover:text-indigo-600 transition-colors">
              <ShoppingCart size={24} />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center space-x-4">
                <Link to="/profile" className="flex items-center space-x-2 relative">
                  <img src={user.photoURL} alt={user.displayName} className="w-8 h-8 rounded-full border border-gray-200" />
                  {unpaidOrderCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-amber-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                      {unpaidOrderCount}
                    </span>
                  )}
                </Link>
                <button onClick={logout} className="text-gray-400 hover:text-red-500 transition-colors">
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="bg-indigo-600 text-white px-6 py-2 rounded-full font-semibold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200"
              >
                登录
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden flex items-center space-x-4">
            <Link to="/cart" className="relative text-gray-600">
              <ShoppingCart size={24} />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-gray-600">
              {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div className={cn(
        "md:hidden fixed inset-0 top-16 bg-white z-40 transition-transform duration-300 ease-in-out",
        isMenuOpen ? "translate-x-0" : "translate-x-full"
      )}>
        <div className="p-6 space-y-6">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              placeholder="搜索家电..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-100 border-none rounded-xl py-3 pl-12 pr-4"
            />
            <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
          </form>

          <div className="space-y-4">
            <Link to="/" onClick={() => setIsMenuOpen(false)} className="flex items-center space-x-3 text-lg font-medium text-gray-700">
              <Home size={20} />
              <span>首页</span>
            </Link>
            <Link to="/products" onClick={() => setIsMenuOpen(false)} className="flex items-center space-x-3 text-lg font-medium text-gray-700">
              <Package size={20} />
              <span>所有商品</span>
            </Link>
            {isAdmin && (
              <Link to="/admin" onClick={() => setIsMenuOpen(false)} className="flex items-center space-x-3 text-lg font-bold text-indigo-600">
                <LayoutDashboard size={20} />
                <span>管理后台</span>
              </Link>
            )}
            {user && (
              <Link to="/profile" onClick={() => setIsMenuOpen(false)} className="flex items-center space-x-3 text-lg font-medium text-gray-700">
                <User size={20} />
                <span>个人中心</span>
              </Link>
            )}
          </div>

          <div className="pt-6 border-t border-gray-100">
            {user ? (
              <button
                onClick={() => { logout(); setIsMenuOpen(false); }}
                className="w-full flex items-center justify-center space-x-2 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold"
              >
                <LogOut size={20} />
                <span>退出登录</span>
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setIsMenuOpen(false)}
                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold flex items-center justify-center"
              >
                登录
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
