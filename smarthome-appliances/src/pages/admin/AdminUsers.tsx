import React, { useState, useEffect } from 'react';
import { 
  Search, 
  User, 
  Shield, 
  ShieldCheck, 
  Trash2, 
  Mail, 
  Calendar,
  MoreVertical,
  UserCheck,
  UserX
} from 'lucide-react';
import { authService } from '../../services/authService';
import { UserProfile } from '../../types';
import { showToast } from '../../lib/toast';
import { motion, AnimatePresence } from 'motion/react';

export function AdminUsers() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'user'>('all');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await authService.getUsers();
      setUsers(data);
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleUpdateRole = async (uid: string, newRole: 'admin' | 'user') => {
    if (window.confirm(`确定要将该用户设置为 ${newRole === 'admin' ? '管理员' : '普通用户'} 吗？`)) {
      try {
        await authService.updateUser(uid, { role: newRole });
        await fetchUsers();
      } catch (error) {
        showToast('更新失败', 'error');
      }
    }
  };

  const handleDeleteUser = async (uid: string) => {
    if (window.confirm('确定要删除该用户吗？此操作不可撤销。')) {
      try {
        await authService.deleteUser(uid);
        await fetchUsers();
        showToast('删除成功', 'success');
      } catch (error: any) {
        console.error('删除用户失败:', error);
        const message = error.message || '删除失败';
        if (message.includes('不能删除管理员账号')) {
          showToast('不能删除管理员账号', 'error');
        } else if (message.includes('用户不存在')) {
          showToast('用户不存在', 'error');
        } else {
          showToast(message, 'error');
        }
      }
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      (user.displayName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">用户管理</h1>
          <p className="text-sm text-gray-500 mt-1">查看和管理商城注册用户信息</p>
        </div>
        <div className="flex items-center gap-2 bg-white p-1 rounded-2xl border border-gray-100 shadow-sm">
          <button 
            onClick={() => setFilterRole('all')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${filterRole === 'all' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            全部
          </button>
          <button 
            onClick={() => setFilterRole('admin')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${filterRole === 'admin' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            管理员
          </button>
          <button 
            onClick={() => setFilterRole('user')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${filterRole === 'user' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            普通用户
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text"
            placeholder="搜索用户名或邮箱..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-[40px] border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">用户信息</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">角色</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">注册时间</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              <AnimatePresence mode="popLayout">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-400">加载中...</td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-400">未找到匹配的用户</td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <motion.tr 
                      key={user.uid}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="hover:bg-gray-50/50 transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img 
                            src={user.photoURL || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${user.email}`} 
                            alt={user.displayName}
                            className="w-10 h-10 rounded-xl object-cover bg-gray-100"
                          />
                          <div>
                            <div className="font-bold text-gray-900">{user.displayName}</div>
                            <div className="text-xs text-gray-400 flex items-center gap-1">
                              <Mail size={12} />
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                          user.role === 'admin' 
                            ? 'bg-indigo-50 text-indigo-600' 
                            : 'bg-emerald-50 text-emerald-600'
                        }`}>
                          {user.role === 'admin' ? <ShieldCheck size={14} /> : <User size={14} />}
                          {user.role === 'admin' ? '管理员' : '普通用户'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-500 flex items-center gap-1.5">
                          <Calendar size={14} />
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '未知'}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          {user.role === 'user' ? (
                            <button 
                              onClick={() => handleUpdateRole(user.uid, 'admin')}
                              title="设为管理员"
                              className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                            >
                              <Shield size={18} />
                            </button>
                          ) : (
                            <button 
                              onClick={() => handleUpdateRole(user.uid, 'user')}
                              title="取消管理员"
                              className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-all"
                            >
                              <UserX size={18} />
                            </button>
                          )}
                          <button 
                            onClick={() => handleDeleteUser(user.uid)}
                            title="删除用户"
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
