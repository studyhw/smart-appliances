import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star, Trash2, Package, MessageSquare, ExternalLink } from 'lucide-react';
import { reviewService } from '../../services/reviewService';
import { productService } from '../../services/productService';
import { Review, Product } from '../../types';
import { formatDate } from '../../lib/utils';
import { showToast } from '../../lib/toast';

function parseCreatedAt(createdAt: any): Date {
  if (!createdAt) return new Date();
  if (typeof createdAt === 'string') return new Date(createdAt);
  if (Array.isArray(createdAt) && createdAt.length >= 3) {
    const [y, m, d, h = 0, min = 0, s = 0] = createdAt;
    return new Date(y, m - 1, d, h, min, s);
  }
  return new Date(createdAt);
}

export function AdminReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const productNameById = useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => m.set(p.id, p.name));
    return m;
  }, [products]);

  const load = async (page: number = 1, size: number = pageSize) => {
    setLoading(true);
    try {
      const [revResult, prodList] = await Promise.all([
        reviewService.getAllReviewsForAdmin(page, size),
        productService.getProducts()
      ]);
      setReviews(revResult.list);
      setTotal(revResult.total);
      setCurrentPage(revResult.page);
      setPageSize(revResult.pageSize);
      setTotalPages(revResult.totalPages);
      setProducts(prodList);
    } catch (e) {
      console.error(e);
      showToast('加载评论失败，请确认后端已启动', 'error');
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('确定删除这条评论吗？删除后不可恢复。')) return;
    try {
      await reviewService.deleteReview(id);
      showToast('已删除', 'success');
      await load(currentPage, pageSize);
    } catch (err: any) {
      showToast(err?.message || '删除失败', 'error');
    }
  };

  const handlePageChange = (page: number) => {
    load(page, pageSize);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    load(1, size);
  };

  const filtered = reviews.filter((r) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    const pname = productNameById.get(r.productId) || '';
    return (
      r.comment.toLowerCase().includes(q) ||
      (r.userName || '').toLowerCase().includes(q) ||
      pname.toLowerCase().includes(q) ||
      r.productId.includes(q)
    );
  });

  if (loading) {
    return <div className="text-gray-500">加载中...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">评论管理</h1>
        <p className="text-sm text-gray-500 mt-1">查看用户对商品的评价，必要时可删除不当内容</p>
      </div>

      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="搜索评论内容、商品名、用户昵称或商品 ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold">商品</th>
                <th className="px-6 py-4 font-semibold">用户</th>
                <th className="px-6 py-4 font-semibold">评分</th>
                <th className="px-6 py-4 font-semibold">评论</th>
                <th className="px-6 py-4 font-semibold">时间</th>
                <th className="px-6 py-4 font-semibold text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50/80 transition-colors">
                  <td className="px-6 py-4 align-top">
                    <div className="flex items-start gap-2">
                      <Package size={16} className="text-indigo-500 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-medium text-gray-900 text-sm">
                          {productNameById.get(r.productId) || `商品 #${r.productId}`}
                        </div>
                        <div className="text-xs text-gray-400 font-mono mt-0.5">ID {r.productId}</div>
                        <Link
                          to={`/product/${r.productId}`}
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline mt-1"
                        >
                          查看商品 <ExternalLink size={12} />
                        </Link>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top text-sm text-gray-800">
                    {r.userName || `用户 ${r.userId}`}
                  </td>
                  <td className="px-6 py-4 align-top">
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          fill={i < r.rating ? 'currentColor' : 'none'}
                          className={i < r.rating ? 'text-amber-400' : 'text-gray-200'}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top text-sm text-gray-600 max-w-md">
                    <p className="line-clamp-3 whitespace-pre-wrap">{r.comment || '（无文字）'}</p>
                  </td>
                  <td className="px-6 py-4 align-top text-sm text-gray-500 whitespace-nowrap">
                    {formatDate(parseCreatedAt(r.createdAt))}
                  </td>
                  <td className="px-6 py-4 align-top text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 transition-colors text-sm font-medium"
                      title="删除评论"
                    >
                      <Trash2 size={16} />
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="p-16 text-center text-gray-500">
            <MessageSquare className="mx-auto mb-3 text-gray-300" size={40} />
            <p className="font-medium">暂无评论</p>
            <p className="text-sm mt-1">用户在前台商品页发表的评价会显示在这里</p>
          </div>
        )}
      </div>

      {reviews.length > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-100">
          <div className="text-sm text-gray-500 mb-4 sm:mb-0">
            共 {total} 条记录，当前第 {currentPage}/{totalPages} 页
          </div>
          <div className="flex items-center space-x-2">
            <select
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value={5}>5条/页</option>
              <option value={10}>10条/页</option>
              <option value={20}>20条/页</option>
              <option value={50}>50条/页</option>
            </select>
            <div className="flex items-center space-x-1">
              <button
                onClick={() => handlePageChange(1)}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-gray-200 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                首页
              </button>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-gray-200 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                上一页
              </button>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-gray-200 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                下一页
              </button>
              <button
                onClick={() => handlePageChange(totalPages)}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-gray-200 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                末页
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
