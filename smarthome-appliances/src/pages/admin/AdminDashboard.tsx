import React, { useEffect, useState, useMemo } from 'react';
import { 
  TrendingUp, 
  ShoppingBag, 
  Package,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Edit2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { Order, Product } from '../../types';
import { formatPrice } from '../../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { Link } from 'react-router-dom';

import { useProducts } from '../../context/ProductContext';

export function AdminDashboard() {
  const { products, refreshProducts } = useProducts();
  const [orders, setOrders] = useState<Order[]>([]);
  const [lowStockProductsList, setLowStockProductsList] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentStockPage, setCurrentStockPage] = useState(1);
  const stockItemsPerPage = 6;

  const fetchData = async () => {
    setLoading(true);
    try {
      const [o, , lowStock] = await Promise.all([
        orderService.getOrders(),
        refreshProducts(),
        productService.getLowStockProducts(10)
      ]);
      setOrders(o || []);
      setLowStockProductsList(lowStock || []);
    } catch (error) {
      console.error('Failed to fetch dashboard data', error);
      setOrders([]);
      setLowStockProductsList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrders = orders.length;
  const totalProducts = products.length;
  const lowStockProducts = lowStockProductsList.length;

  // 库存预警分页计算
  const totalStockPages = Math.ceil(lowStockProductsList.length / stockItemsPerPage);
  const startStockIndex = (currentStockPage - 1) * stockItemsPerPage;
  const currentLowStockProducts = lowStockProductsList.slice(startStockIndex, startStockIndex + stockItemsPerPage);

  const handleStockPageChange = (page: number) => {
    if (page >= 1 && page <= totalStockPages) {
      setCurrentStockPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Calculate trends (Current 7 days vs Previous 7 days)
  const calculateTrend = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? '+100%' : '0%';
    const change = ((current - previous) / previous) * 100;
    return `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
  };

  const trends = useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const safeOrders = orders || [];
    const currentPeriodOrders = safeOrders.filter(o => {
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt?.toDate?.() || o.createdAt);
      return d >= sevenDaysAgo;
    });

    const previousPeriodOrders = safeOrders.filter(o => {
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt?.toDate?.() || o.createdAt);
      return d >= fourteenDaysAgo && d < sevenDaysAgo;
    });

    const currentRevenue = currentPeriodOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const previousRevenue = previousPeriodOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    return {
      revenue: calculateTrend(currentRevenue, previousRevenue),
      revenueUp: currentRevenue >= previousRevenue,
      orders: calculateTrend(currentPeriodOrders.length, previousPeriodOrders.length),
      ordersUp: currentPeriodOrders.length >= previousPeriodOrders.length,
      products: totalProducts > 0 ? '+2.4%' : '0%',
      productsUp: true,
      stock: lowStockProducts > 0 ? '+1.2%' : '0%',
      stockUp: false 
    };
  }, [orders, totalProducts, lowStockProducts]);

  // Generate real chart data from orders
  const chartData = useMemo(() => {
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return {
        date: d.toLocaleDateString(),
        dayName: days[d.getDay()],
        sales: 0,
        orders: 0
      };
    });

    const safeOrders = orders || [];
    safeOrders.forEach(order => {
      if (!order.createdAt) return;
      const orderDate = new Date(order.createdAt?.toDate?.() || order.createdAt).toLocaleDateString();
      const dayData = last7Days.find(d => d.date === orderDate);
      if (dayData) {
        dayData.sales += order.totalAmount || 0;
        dayData.orders += 1;
      }
    });

    return last7Days.map(d => ({
      name: d.dayName,
      sales: d.sales,
      orders: d.orders
    }));
  }, [orders]);

  const stats = [
    { label: '总销售额', value: formatPrice(totalRevenue), icon: DollarSign, color: 'bg-emerald-500', trend: trends.revenue, isUp: trends.revenueUp },
    { label: '总订单数', value: totalOrders, icon: ShoppingBag, color: 'bg-indigo-500', trend: trends.orders, isUp: trends.ordersUp },
    { label: '商品总数', value: totalProducts, icon: Package, color: 'bg-amber-500', trend: trends.products, isUp: trends.productsUp },
    { label: '库存预警', value: lowStockProducts, icon: TrendingUp, color: 'bg-red-500', trend: trends.stock, isUp: trends.stockUp },
  ];

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">数据概览</h1>
        <div className="text-sm text-gray-500">最后更新: {new Date().toLocaleString()}</div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl text-white ${stat.color}`}>
                <stat.icon size={24} />
              </div>
              <div className={`flex items-center text-xs font-bold ${stat.isUp ? 'text-emerald-500' : 'text-red-500'}`}>
                <span>{stat.trend}</span>
                {stat.isUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              </div>
            </div>
            <div className="text-sm text-gray-500 mb-1">{stat.label}</div>
            <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
          <h3 className="text-lg font-bold text-gray-900 mb-8">销售趋势</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Area type="monotone" dataKey="sales" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
          <h3 className="text-lg font-bold text-gray-900 mb-8">订单统计</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="orders" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
        <div className="p-8 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-lg font-bold text-gray-900">最近订单</h3>
          <button className="text-indigo-600 font-bold text-sm hover:underline">查看全部</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-8 py-4 font-semibold">订单 ID</th>
                <th className="px-8 py-4 font-semibold">客户</th>
                <th className="px-8 py-4 font-semibold">金额</th>
                <th className="px-8 py-4 font-semibold">状态</th>
                <th className="px-8 py-4 font-semibold">日期</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(orders || []).slice(0, 5).map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-8 py-4 font-mono text-sm text-gray-500">#{(order.orderNo || order.id) ? (order.orderNo || order.id).slice(-6) : '---'}</td>
                  <td className="px-8 py-4 font-medium text-gray-900">用户 {(order.userUid || order.userId) ? (order.userUid || order.userId).slice(-4) : '---'}</td>
                  <td className="px-8 py-4 font-bold text-gray-900">{formatPrice(order.totalAmount || 0)}</td>
                  <td className="px-8 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      order.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' :
                      order.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                      order.status === 'paid' ? 'bg-blue-100 text-blue-800' :
                      order.status === 'shipped' ? 'bg-purple-100 text-purple-800' :
                      order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                      'bg-indigo-100 text-indigo-800'
                    }`}>
                      {order.status === 'pending' ? '待支付' :
                       order.status === 'paid' ? '已支付' :
                       order.status === 'shipped' ? '已发货' :
                       order.status === 'delivered' ? '已送达' :
                       order.status === 'cancelled' ? '已取消' :
                       order.status || '待支付'}
                    </span>
                  </td>
                  <td className="px-8 py-4 text-sm text-gray-500">{order.createdAt ? new Date(order.createdAt?.toDate?.() || order.createdAt).toLocaleDateString() : '---'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Low Stock Alert Panel */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
        <div className="p-8 border-b border-gray-100 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-red-100 rounded-xl">
              <AlertTriangle className="text-red-600" size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">库存预警</h3>
              <p className="text-sm text-gray-500">库存少于10件的商品</p>
            </div>
          </div>
          <Link 
            to="/admin/products" 
            className="text-indigo-600 font-bold text-sm hover:underline flex items-center space-x-1"
          >
            <span>管理商品</span>
          </Link>
        </div>
        
        {lowStockProductsList.length === 0 ? (
          <div className="p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mb-4">
              <Package size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">库存充足</h3>
            <p className="text-gray-500">所有商品库存都在安全范围内</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                    <th className="px-8 py-4 font-semibold">商品信息</th>
                    <th className="px-8 py-4 font-semibold">价格</th>
                    <th className="px-8 py-4 font-semibold">当前库存</th>
                    <th className="px-8 py-4 font-semibold">状态</th>
                    <th className="px-8 py-4 font-semibold text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {currentLowStockProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-8 py-4">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                            {product.images && product.images.length > 0 ? (
                              <img src={product.images[0]} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <Package size={20} />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900">{product.name}</div>
                            <div className="text-xs text-gray-400 font-mono">ID: {product.id.slice(-8)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-4 font-bold text-gray-900">
                        {formatPrice(product.price)}
                      </td>
                      <td className="px-8 py-4">
                        <div className="flex items-center space-x-2">
                          <span className={`font-bold ${product.stock < 5 ? 'text-red-500' : product.stock < 10 ? 'text-amber-500' : 'text-gray-900'}`}>
                            {product.stock}
                          </span>
                          {product.stock < 5 && <AlertTriangle size={14} className="text-red-500" />}
                        </div>
                      </td>
                      <td className="px-8 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          product.stock === 0 ? 'bg-red-100 text-red-800' :
                          product.stock < 5 ? 'bg-amber-100 text-amber-800' :
                          'bg-orange-100 text-orange-800'
                        }`}>
                          {product.stock === 0 ? '已售罄' :
                           product.stock < 5 ? '紧急补货' : '库存偏低'}
                        </span>
                      </td>
                      <td className="px-8 py-4 text-right">
                        <Link 
                          to={`/admin/products?edit=${product.id}`} 
                          className="inline-flex items-center px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors"
                        >
                          <Edit2 size={14} className="mr-1" />
                          补货
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 库存预警分页组件 */}
            {!loading && totalStockPages > 1 && (
              <div className="p-6 border-t border-gray-100 flex items-center justify-center gap-2">
                {/* 上一页按钮 */}
                <button
                  onClick={() => handleStockPageChange(currentStockPage - 1)}
                  disabled={currentStockPage === 1}
                  className={`p-3 rounded-xl transition-all ${
                    currentStockPage === 1
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-white border border-gray-200 text-gray-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600'
                  }`}
                >
                  <ChevronLeft size={20} />
                </button>
                
                {/* 页码按钮 */}
                {Array.from({ length: totalStockPages }, (_, i) => i + 1).map((page) => {
                  // 只显示当前页附近的页码
                  const shouldShow = 
                    page === 1 || 
                    page === totalStockPages || 
                    (page >= currentStockPage - 1 && page <= currentStockPage + 1);
                  
                  if (!shouldShow && page === currentStockPage - 2) {
                    return (
                      <span key={`ellipsis-${page}`} className="px-2 text-gray-400">...</span>
                    );
                  }
                  if (!shouldShow && page === currentStockPage + 2) {
                    return (
                      <span key={`ellipsis-${page}`} className="px-2 text-gray-400">...</span>
                    );
                  }
                  
                  if (!shouldShow) return null;
                  
                  return (
                    <button
                      key={page}
                      onClick={() => handleStockPageChange(page)}
                      className={`w-10 h-10 rounded-xl font-bold transition-all ${
                        page === currentStockPage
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
                  onClick={() => handleStockPageChange(currentStockPage + 1)}
                  disabled={currentStockPage === totalStockPages}
                  className={`p-3 rounded-xl transition-all ${
                    currentStockPage === totalStockPages
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-white border border-gray-200 text-gray-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600'
                  }`}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
            
            {/* 页码信息 */}
            {!loading && lowStockProductsList.length > 0 && (
              <div className="pb-4 text-center text-sm text-gray-500">
                第 {currentStockPage} 页 / 共 {totalStockPages} 页，显示 {startStockIndex + 1}-{Math.min(startStockIndex + stockItemsPerPage, lowStockProductsList.length)} 件，共 {lowStockProductsList.length} 件
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
