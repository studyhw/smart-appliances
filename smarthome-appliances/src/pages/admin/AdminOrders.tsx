import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  Eye, 
  Truck, 
  CheckCircle, 
  XCircle,
  Filter,
  ShoppingBag,
  Calendar,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { orderService } from '../../services/orderService';
import { Order, OrderStatus } from '../../types';
import { formatPrice, formatDate } from '../../lib/utils';
import { showToast } from '../../lib/toast';

export function AdminOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc'); // 'desc' 表示最新的在前
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const o = await orderService.getOrders();
      setOrders(o);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: OrderStatus) => {
    try {
      await orderService.updateOrderStatus(id, newStatus);
      setOrders(orders.map(o => o.id === id ? { ...o, status: newStatus } : o));
    } catch (error) {
      console.error('更新状态失败:', error);
      showToast('更新状态失败: ' + (error instanceof Error ? error.message : '未知错误'), 'error');
    }
  };

  const filteredOrders = orders
    .filter(o => {
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
      // 处理搜索词：去掉#号，转小写
      const normalizedSearch = searchTerm.toLowerCase().replace(/^#/, '');
      const orderNo = (o.orderNo || o.id).toLowerCase();
      const orderIdMatch =
        orderNo.includes(normalizedSearch) ||
        orderNo.slice(-8).includes(normalizedSearch);
      const numericMatch =
        o.numericId != null && String(o.numericId).includes(normalizedSearch);
      const userIdMatch = o.userId.toLowerCase().includes(normalizedSearch);
      const userUidMatch = (o.userUid && o.userUid.toLowerCase().includes(normalizedSearch)) || false;
      const matchesSearch = orderIdMatch || numericMatch || userIdMatch || userUidMatch;
      return matchesStatus && matchesSearch;
    })
    .sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
    });

  // 当筛选条件改变时，重置到第一页
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, sortOrder]);

  // 分页计算
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentOrders = filteredOrders.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const statusColors: { [key in OrderStatus]: string } = {
    pending: 'bg-amber-100 text-amber-800',
    paid: 'bg-blue-100 text-blue-800',
    shipped: 'bg-indigo-100 text-indigo-800',
    delivered: 'bg-emerald-100 text-emerald-800',
    cancelled: 'bg-gray-100 text-gray-800',
  };

  const statusLabels: { [key in OrderStatus]: string } = {
    pending: '待付款',
    paid: '已付款',
    shipped: '已发货',
    delivered: '已送达',
    cancelled: '已取消',
  };

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">订单管理</h1>
        <p className="text-sm text-gray-500">处理客户订单与物流状态</p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-3 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="搜索订单号、数据库订单 ID 或用户 UID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 border-none rounded-xl py-2.5 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Filter className="absolute left-4 top-3 text-gray-400" size={18} />
            <select
              title="订单状态筛选"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-gray-50 border-none rounded-xl py-2.5 pl-12 pr-10 focus:ring-2 focus:ring-indigo-500 transition-all appearance-none"
            >
              <option value="all">所有状态</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-8 py-4 font-semibold">订单信息</th>
                <th className="px-8 py-4 font-semibold">客户</th>
                <th className="px-8 py-4 font-semibold">金额</th>
                <th className="px-8 py-4 font-semibold">状态</th>
                <th className="px-8 py-4 font-semibold">
                  <button
                    onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                    className="flex items-center space-x-2 hover:text-indigo-600 transition-colors"
                    title={sortOrder === 'desc' ? '按时间正序排序' : '按时间倒序排序'}
                  >
                    <span>下单时间</span>
                    <span className="flex flex-col items-center">
                      <span className={`w-3 h-3 ${sortOrder === 'desc' ? 'text-indigo-600' : 'text-gray-300'}`}>↑</span>
                      <span className={`w-3 h-3 ${sortOrder === 'asc' ? 'text-indigo-600' : 'text-gray-300'}`}>↓</span>
                    </span>
                  </button>
                </th>
                <th className="px-8 py-4 font-semibold text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {currentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-8 py-4">
                    <div className="font-mono text-sm font-bold text-gray-900">#{(order.orderNo || order.id).slice(-8).toUpperCase()}</div>
                    <div className="text-xs text-gray-400">{order.items.length} 件商品</div>
                  </td>
                  <td className="px-8 py-4">
                    <div className="text-sm text-gray-900 font-medium" title={order.userUid || order.userId}>
                      用户 {(order.userUid || order.userId).slice(-6)}
                    </div>
                  </td>
                  <td className="px-8 py-4 font-bold text-gray-900">
                    {formatPrice(order.totalAmount)}
                  </td>
                  <td className="px-8 py-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${statusColors[order.status]}`}>
                      {statusLabels[order.status]}
                    </span>
                  </td>
                  <td className="px-8 py-4">
                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <Calendar size={14} />
                      <span>{formatDate(order.createdAt)}</span>
                    </div>
                  </td>
                  <td className="px-8 py-4 text-right">
                    <div className="flex justify-end space-x-2">
                      {order.status === 'paid' && (
                        <button 
                          onClick={() => handleStatusUpdate(order.id, 'shipped')}
                          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          title="发货"
                        >
                          <Truck size={18} />
                        </button>
                      )}
                      {order.status === 'shipped' && (
                        <button 
                          onClick={() => handleStatusUpdate(order.id, 'delivered')}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                          title="确认送达"
                        >
                          <CheckCircle size={18} />
                        </button>
                      )}
                      <button 
                        onClick={() => navigate(`/order/${order.id}`)}
                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      >
                        <Eye size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {currentOrders.length === 0 && filteredOrders.length === 0 && (
          <div className="p-20 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 text-gray-400 mb-4">
              <ShoppingBag size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">未找到订单</h3>
            <p className="text-gray-500">尝试更改搜索词或状态过滤</p>
          </div>
        )}

        {/* 分页组件 */}
        {!loading && totalPages > 1 && (
          <div className="p-6 border-t border-gray-100 flex items-center justify-center gap-2">
            {/* 上一页按钮 */}
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className={`p-3 rounded-xl transition-all ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600'
              }`}
            >
              <ChevronLeft size={20} />
            </button>
            
            {/* 页码按钮 */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
              // 只显示当前页附近的页码
              const shouldShow = 
                page === 1 || 
                page === totalPages || 
                (page >= currentPage - 1 && page <= currentPage + 1);
              
              if (!shouldShow && page === currentPage - 2) {
                return (
                  <span key={`ellipsis-${page}`} className="px-2 text-gray-400">...</span>
                );
              }
              if (!shouldShow && page === currentPage + 2) {
                return (
                  <span key={`ellipsis-${page}`} className="px-2 text-gray-400">...</span>
                );
              }
              
              if (!shouldShow) return null;
              
              return (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`w-10 h-10 rounded-xl font-bold transition-all ${
                    page === currentPage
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
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className={`p-3 rounded-xl transition-all ${
                currentPage === totalPages
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600'
              }`}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
        
        {/* 页码信息 */}
        {!loading && filteredOrders.length > 0 && (
          <div className="pb-4 text-center text-sm text-gray-500">
            第 {currentPage} 页 / 共 {totalPages} 页，显示 {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredOrders.length)} 件，共 {filteredOrders.length} 件
          </div>
        )}
      </div>
    </div>
  );
}
