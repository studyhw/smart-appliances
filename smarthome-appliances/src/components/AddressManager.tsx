import React, { useState, useEffect } from 'react';
import { Plus, MapPin, Phone, User, Edit2, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { addressService } from '../services/addressService';
import { Address } from '../types';
import { showToast } from '../lib/toast';

interface AddressManagerProps {
  userId: string;
  onAddressSelect?: (address: Address) => void;
  showSelectMode?: boolean;
}

export function AddressManager({ userId, onAddressSelect, showSelectMode = false }: AddressManagerProps) {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [formData, setFormData] = useState({
    recipientName: '',
    phoneNumber: '',
    province: '',
    city: '',
    district: '',
    detailAddress: '',
    isDefault: false
  });

  // 加载地址列表
  useEffect(() => {
    loadAddresses();
  }, [userId]);

  const loadAddresses = async () => {
    setLoading(true);
    try {
      const data = await addressService.getAddresses(userId);
      setAddresses(data);
    } catch (error) {
      console.error('加载地址失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 处理表单输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // 处理添加地址
  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addressService.addAddress({
        ...formData,
        userId
      });
      await loadAddresses();
      setShowAddForm(false);
      resetForm();
    } catch (error) {
      console.error('添加地址失败:', error);
      showToast('添加地址失败', 'error');
    }
  };

  // 处理编辑地址
  const handleEditAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAddress) return;
    try {
      await addressService.updateAddress(editingAddress.id, {
        ...formData,
        userId
      });
      await loadAddresses();
      setEditingAddress(null);
      resetForm();
    } catch (error) {
      console.error('更新地址失败:', error);
      showToast('更新地址失败', 'error');
    }
  };

  // 处理删除地址
  const handleDeleteAddress = async (id: string) => {
    if (window.confirm('确定要删除这个地址吗？')) {
      try {
        await addressService.deleteAddress(id, userId);
        await loadAddresses();
      } catch (error) {
        console.error('删除地址失败:', error);
        showToast('删除地址失败', 'error');
      }
    }
  };

  // 处理设置默认地址
  const handleSetDefault = async (id: string) => {
    try {
      await addressService.setDefaultAddress(id, userId);
      await loadAddresses();
    } catch (error) {
      console.error('设置默认地址失败:', error);
      showToast('设置默认地址失败', 'error');
    }
  };

  // 处理地址选择
  const handleSelectAddress = (address: Address) => {
    if (onAddressSelect) {
      onAddressSelect(address);
    }
  };

  // 重置表单
  const resetForm = () => {
    setFormData({
      recipientName: '',
      phoneNumber: '',
      province: '',
      city: '',
      district: '',
      detailAddress: '',
      isDefault: false
    });
  };

  // 开始编辑地址
  const startEdit = (address: Address) => {
    setEditingAddress(address);
    setFormData({
      recipientName: address.recipientName,
      phoneNumber: address.phoneNumber,
      province: address.province,
      city: address.city,
      district: address.district,
      detailAddress: address.detailAddress,
      isDefault: address.isDefault
    });
  };

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      {/* 地址列表 */}
      <div className="space-y-4">
        {addresses.map((address) => (
          <div 
            key={address.id}
            className={`bg-white rounded-2xl border border-gray-100 p-6 transition-all hover:shadow-lg ${showSelectMode ? 'cursor-pointer hover:border-indigo-300' : ''}`}
            onClick={() => showSelectMode && handleSelectAddress(address)}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-2">
                <User size={18} className="text-gray-400" />
                <span className="font-bold text-gray-900">{address.recipientName}</span>
                <Phone size={18} className="text-gray-400 ml-4" />
                <span className="text-gray-600">{address.phoneNumber}</span>
                {address.isDefault && (
                  <span className="ml-2 px-2 py-0.5 bg-indigo-100 text-indigo-600 text-xs rounded-full">
                    默认
                  </span>
                )}
              </div>
              {!showSelectMode && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetDefault(address.id);
                    }}
                    className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                    title={address.isDefault ? '已设为默认' : '设为默认'}
                  >
                    {address.isDefault ? <CheckCircle2 size={18} className="text-indigo-600" /> : <Circle size={18} />}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startEdit(address);
                    }}
                    className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                    title="编辑"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteAddress(address.id);
                    }}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    title="删除"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              )}
            </div>
            <div className="mt-4 flex items-start">
              <MapPin size={18} className="text-gray-400 mt-0.5 mr-2 flex-shrink-0" />
              <span className="text-gray-600 leading-relaxed">
                {address.province}{address.city}{address.district}{address.detailAddress}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* 添加/编辑地址表单 */}
      {(showAddForm || editingAddress) && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">
            {editingAddress ? '编辑地址' : '添加新地址'}
          </h3>
          <form onSubmit={editingAddress ? handleEditAddress : handleAddAddress} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">收件人</label>
                <input
                  type="text"
                  name="recipientName"
                  value={formData.recipientName}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
                  placeholder="请输入收件人姓名"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">联系电话</label>
                <input
                  type="tel"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
                  placeholder="请输入联系电话"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">省份</label>
                <input
                  type="text"
                  name="province"
                  value={formData.province}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
                  placeholder="请输入省份"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">城市</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
                  placeholder="请输入城市"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">区县</label>
                <input
                  type="text"
                  name="district"
                  value={formData.district}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
                  placeholder="请输入区县"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">详细地址</label>
              <textarea
                name="detailAddress"
                value={formData.detailAddress}
                onChange={handleInputChange}
                required
                rows={3}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-indigo-500"
                placeholder="请输入详细地址"
              />
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="isDefault"
                name="isDefault"
                checked={formData.isDefault}
                onChange={handleInputChange}
                className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="isDefault" className="ml-2 text-sm text-gray-700">
                设为默认地址
              </label>
            </div>
            
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingAddress(null);
                  resetForm();
                }}
                className="flex-1 py-3 px-6 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                className="flex-1 py-3 px-6 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors"
              >
                {editingAddress ? '保存修改' : '添加地址'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 添加地址按钮 */}
      {!showAddForm && !editingAddress && !showSelectMode && (
        <button
          onClick={() => setShowAddForm(true)}
          className="w-full flex items-center justify-center space-x-2 py-4 border-2 border-dashed border-gray-200 rounded-2xl text-gray-600 hover:border-indigo-300 hover:text-indigo-600 transition-colors"
        >
          <Plus size={20} />
          <span className="font-bold">添加新地址</span>
        </button>
      )}
    </div>
  );
}