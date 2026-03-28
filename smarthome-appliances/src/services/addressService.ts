import { Address } from '../types';

const ADDRESSES_KEY = 'smarthome_addresses';
const API_BASE_URL = 'http://localhost:8080/api';

// API 请求工具函数
const apiRequest = async (url: string, options: RequestInit = {}) => {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }
  
  return response.json();
};

// 从本地存储获取地址
const getLocalAddresses = (): Address[] => {
  const data = localStorage.getItem(ADDRESSES_KEY);
  return data ? JSON.parse(data) : [];
};

// 保存地址到本地存储
const saveLocalAddresses = (addresses: Address[]) => {
  localStorage.setItem(ADDRESSES_KEY, JSON.stringify(addresses));
};

export const addressService = {
  // 获取用户的所有地址
  async getAddresses(userId: string): Promise<Address[]> {
    try {
      // 尝试从后端获取地址数据
      const response = await apiRequest(`${API_BASE_URL}/addresses?userId=${userId}`);
      if (response.code === 200) {
        // 转换后端数据格式为前端格式
        const addresses: Address[] = response.data.map((item: any) => ({
          id: item.id.toString(),
          userId: item.userId.toString(),
          recipientName: item.recipientName,
          phoneNumber: item.phoneNumber,
          province: item.province,
          city: item.city,
          district: item.district,
          detailAddress: item.detailAddress,
          isDefault: item.isDefault,
          createdAt: item.createdAt
        }));
        
        // 缓存到本地存储
        saveLocalAddresses(addresses);
        return addresses;
      }
    } catch (error) {
      console.warn('无法从后端获取地址数据，使用本地缓存:', error);
    }
    
    // 后端不可用时回退到本地存储
    const addresses = getLocalAddresses();
    return addresses.filter(a => a.userId === userId);
  },

  // 添加新地址
  async addAddress(address: Omit<Address, 'id' | 'createdAt'>): Promise<Address> {
    try {
      // 将前端数据转换为后端格式
      const backendAddress = {
        ...address
      };
      
      const response = await apiRequest(`${API_BASE_URL}/addresses`, {
        method: 'POST',
        body: JSON.stringify(backendAddress)
      });
      
      if (response.code === 200) {
        // 转换后端响应为前端格式
        const item = response.data;
        const newAddress: Address = {
          id: item.id.toString(),
          userId: item.userId.toString(),
          recipientName: item.recipientName,
          phoneNumber: item.phoneNumber,
          province: item.province,
          city: item.city,
          district: item.district,
          detailAddress: item.detailAddress,
          isDefault: item.isDefault,
          createdAt: item.createdAt
        };
        
        // 更新本地缓存
        const addresses = await this.getAddresses(address.userId);
        addresses.push(newAddress);
        saveLocalAddresses(addresses);
        
        return newAddress;
      }
    } catch (error) {
      console.error('添加地址到后端失败:', error);
    }
    
    // 回退到本地存储
    const addresses = await this.getAddresses(address.userId);
    const newAddress: Address = {
      ...address,
      id: Math.random().toString(36).substring(2, 11),
      createdAt: new Date().toISOString()
    };
    addresses.push(newAddress);
    saveLocalAddresses(addresses);
    return newAddress;
  },

  // 更新地址
  async updateAddress(id: string, address: Partial<Address>): Promise<Address> {
    try {
      // 将前端数据转换为后端格式
      const backendAddress = {
        ...address
      };
      
      const response = await apiRequest(`${API_BASE_URL}/addresses/${id}`, {
        method: 'PUT',
        body: JSON.stringify(backendAddress)
      });
      
      if (response.code === 200) {
        // 转换后端响应为前端格式
        const item = response.data;
        const updatedAddress: Address = {
          id: item.id.toString(),
          userId: item.userId.toString(),
          recipientName: item.recipientName,
          phoneNumber: item.phoneNumber,
          province: item.province,
          city: item.city,
          district: item.district,
          detailAddress: item.detailAddress,
          isDefault: item.isDefault,
          createdAt: item.createdAt
        };
        
        // 更新本地缓存
        const addresses = await this.getAddresses(updatedAddress.userId);
        const index = addresses.findIndex(a => a.id === id);
        if (index !== -1) {
          addresses[index] = updatedAddress;
          saveLocalAddresses(addresses);
        }
        
        return updatedAddress;
      }
    } catch (error) {
      console.error('更新地址到后端失败:', error);
    }
    
    // 回退到本地存储
    const addresses = await this.getAddresses(address.userId || '');
    const index = addresses.findIndex(a => a.id === id);
    if (index !== -1) {
      addresses[index] = { ...addresses[index], ...address };
      saveLocalAddresses(addresses);
      return addresses[index];
    }
    throw new Error('地址不存在');
  },

  // 删除地址
  async deleteAddress(id: string, userId: string): Promise<void> {
    try {
      await apiRequest(`${API_BASE_URL}/addresses/${id}`, {
        method: 'DELETE'
      });
    } catch (error) {
      console.warn('从后端删除地址失败:', error);
    }
    
    // 更新本地存储
    const addresses = await this.getAddresses(userId);
    const filtered = addresses.filter(a => a.id !== id);
    saveLocalAddresses(filtered);
  },

  // 设置默认地址
  async setDefaultAddress(id: string, userId: string): Promise<void> {
    try {
      await apiRequest(`${API_BASE_URL}/addresses/${id}/default`, {
        method: 'PUT'
      });
    } catch (error) {
      console.warn('设置默认地址失败:', error);
    }
    
    // 更新本地存储
    const addresses = await this.getAddresses(userId);
    addresses.forEach(a => {
      a.isDefault = a.id === id;
    });
    saveLocalAddresses(addresses);
  }
};