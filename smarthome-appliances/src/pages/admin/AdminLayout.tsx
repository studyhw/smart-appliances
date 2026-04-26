import React from 'react';
import { Link, useLocation, Outlet, Navigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  ListTree, 
  ShoppingBag, 
  BarChart3,
  MessageSquare,
  Users, 
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';

export function AdminLayout() {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!isAdmin) return <Navigate to="/" replace />;

  const menuItems = [
    { icon: LayoutDashboard, label: '概览', path: '/admin' },
    { icon: BarChart3, label: '数据分析', path: '/admin/analytics' },
    { icon: Package, label: '商品管理', path: '/admin/products' },
    { icon: ListTree, label: '分类管理', path: '/admin/categories' },
    { icon: ShoppingBag, label: '订单管理', path: '/admin/orders' },
    { icon: MessageSquare, label: '评论管理', path: '/admin/reviews' },
    { icon: Users, label: '用户管理', path: '/admin/users' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 hidden lg:flex flex-col sticky top-0 h-screen">
        <div className="p-6 border-b border-gray-100">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
              S
            </div>
            <span className="text-xl font-bold text-gray-900">管理后台</span>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center space-x-3 px-4 py-3 rounded-xl font-medium transition-all",
                location.pathname === item.path
                  ? "bg-indigo-50 text-indigo-600 shadow-sm"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <Link to="/" className="flex items-center space-x-3 px-4 py-3 text-gray-500 hover:text-indigo-600 transition-colors">
            <ArrowLeft size={20} />
            <span>返回商城</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-auto">
        <div className="max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
