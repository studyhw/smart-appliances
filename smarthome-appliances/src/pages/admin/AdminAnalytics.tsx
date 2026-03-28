import React, { useEffect, useMemo, useState } from 'react';
import { orderService } from '../../services/orderService';
import { authService } from '../../services/authService';
import { useProducts } from '../../context/ProductContext';
import { Order, UserProfile } from '../../types';
import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export function AdminAnalytics() {
  const { products, categories, refreshProducts } = useProducts();
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [allOrders, allUsers] = await Promise.all([
        orderService.getOrders(),
        authService.getUsers(),
        refreshProducts()
      ]);
      setOrders(allOrders || []);
      setUsers(allUsers || []);
    } catch (error) {
      console.error('Failed to fetch analytics data', error);
      setOrders([]);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const analysisData = useMemo(() => {
    const safeOrders = orders || [];
    const safeProducts = products || [];
    const safeCategories = categories || [];
    const safeUsers = users || [];

    const productMap = new Map(safeProducts.map(p => [p.id, p]));
    const categoryNameMap = new Map(safeCategories.map(c => [c.id, c.name]));

    const salesByDayMap: Record<string, number> = {};
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      salesByDayMap[key] = 0;
    }
    safeOrders.forEach(order => {
      if (!order.createdAt) return;
      const d = new Date(order.createdAt?.toDate?.() || order.createdAt);
      const key = d.toISOString().slice(0, 10);
      if (key in salesByDayMap) {
        salesByDayMap[key] += order.totalAmount || 0;
      }
    });
    const salesByTime = Object.entries(salesByDayMap).map(([date, amount]) => ({
      date: date.slice(5),
      amount: Number(amount.toFixed(2))
    }));

    const salesByProductMap: Record<string, { name: string; sales: number }> = {};
    safeOrders.forEach(order => {
      (order.items || []).forEach(item => {
        const pid = item.productId;
        const p = productMap.get(pid);
        const name = p?.name || item.name || `商品${pid}`;
        const sale = (item.priceAtPurchase || 0) * (item.quantity || 0);
        if (!salesByProductMap[pid]) {
          salesByProductMap[pid] = { name, sales: 0 };
        }
        salesByProductMap[pid].sales += sale;
      });
    });
    const salesByProduct = Object.values(salesByProductMap)
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5)
      .map(item => ({ ...item, sales: Number(item.sales.toFixed(2)) }));

    const salesByCategoryMap: Record<string, number> = {};
    const stockByCategoryMap: Record<string, number> = {};
    safeCategories.forEach(c => {
      salesByCategoryMap[c.id] = 0;
      stockByCategoryMap[c.id] = 0;
    });
    safeProducts.forEach(p => {
      const cid = p.categoryId || 'unknown';
      if (!(cid in stockByCategoryMap)) stockByCategoryMap[cid] = 0;
      stockByCategoryMap[cid] += p.stock || 0;
    });
    safeOrders.forEach(order => {
      (order.items || []).forEach(item => {
        const p = productMap.get(item.productId);
        const cid = p?.categoryId || 'unknown';
        if (!(cid in salesByCategoryMap)) salesByCategoryMap[cid] = 0;
        salesByCategoryMap[cid] += (item.priceAtPurchase || 0) * (item.quantity || 0);
      });
    });
    const salesByCategory = Object.entries(salesByCategoryMap)
      .map(([cid, sales]) => ({
        name: categoryNameMap.get(cid) || '未分类',
        value: Number(sales.toFixed(2))
      }))
      .filter(i => i.value > 0);

    const stockByCategory = Object.entries(stockByCategoryMap).map(([cid, stock]) => ({
      name: categoryNameMap.get(cid) || '未分类',
      stock
    }));

    const usersByDayMap: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      usersByDayMap[key] = 0;
    }
    safeUsers.forEach(user => {
      if (!user.createdAt) return;
      const d = new Date(user.createdAt?.toDate?.() || user.createdAt);
      const key = d.toISOString().slice(0, 10);
      if (key in usersByDayMap) usersByDayMap[key] += 1;
    });
    let cumulativeUsers = 0;
    const userGrowth = Object.entries(usersByDayMap).map(([date, count]) => {
      cumulativeUsers += count;
      return { date: date.slice(5), 新增: count, 累计: cumulativeUsers };
    });

    const orderStatusCounter: Record<string, number> = {
      pending: 0,
      paid: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0
    };
    safeOrders.forEach(order => {
      const status = order.status || 'pending';
      if (!(status in orderStatusCounter)) orderStatusCounter[status] = 0;
      orderStatusCounter[status] += 1;
    });
    const orderStatusData = [
      { name: '待支付', value: orderStatusCounter.pending || 0 },
      { name: '已支付', value: orderStatusCounter.paid || 0 },
      { name: '已发货', value: orderStatusCounter.shipped || 0 },
      { name: '已送达', value: orderStatusCounter.delivered || 0 },
      { name: '已取消', value: orderStatusCounter.cancelled || 0 }
    ];

    return {
      salesByTime,
      salesByProduct,
      salesByCategory,
      stockByCategory,
      userGrowth,
      orderStatusData
    };
  }, [orders, products, categories, users]);

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">数据分析</h1>
        <span className="text-sm text-gray-500">销售 / 库存 / 用户 / 订单</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
          <h3 className="text-base font-bold text-gray-900 mb-4">销售统计（近30天）</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analysisData.salesByTime}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="amount" stroke="#6366f1" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
          <h3 className="text-base font-bold text-gray-900 mb-4">商品销售 Top5</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysisData.salesByProduct}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="sales" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
          <h3 className="text-base font-bold text-gray-900 mb-4">分类销售占比</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analysisData.salesByCategory} dataKey="value" nameKey="name" outerRadius={95} label>
                  {analysisData.salesByCategory.map((_, index) => (
                    <Cell key={`sales-cat-${index}`} fill={['#6366f1', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444'][index % 5]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
          <h3 className="text-base font-bold text-gray-900 mb-4">商品库存统计（按分类）</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysisData.stockByCategory}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="stock" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
          <h3 className="text-base font-bold text-gray-900 mb-4">用户增长统计（近30天）</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analysisData.userGrowth}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="新增" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="累计" stroke="#ef4444" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer">
          <h3 className="text-base font-bold text-gray-900 mb-4">订单数据分析（状态分布）</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analysisData.orderStatusData} dataKey="value" nameKey="name" outerRadius={95} label>
                  {analysisData.orderStatusData.map((_, index) => (
                    <Cell key={`order-status-${index}`} fill={['#f59e0b', '#3b82f6', '#8b5cf6', '#10b981', '#ef4444'][index % 5]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
