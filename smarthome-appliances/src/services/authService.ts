import { UserProfile } from '../types';

const USERS_KEY = 'smarthome_users';
const CURRENT_USER_KEY = 'smarthome_current_user';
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

// Initial admin user
const INITIAL_ADMIN: UserProfile = {
  id: 1,
  uid: 'admin-123',
  email: 'admin@smarthome.com',
  displayName: '系统管理员',
  role: 'admin',
  photoURL: `https://api.dicebear.com/7.x/pixel-art/svg?seed=admin-123`
};

const getLocalUsers = (): (UserProfile & { password?: string })[] => {
  const users = localStorage.getItem(USERS_KEY);
  return users ? JSON.parse(users) : [{ ...INITIAL_ADMIN, password: 'admin' }];
};

const saveLocalUsers = (users: (UserProfile & { password?: string })[]) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const authService = {
  async signUp(email: string, password: string, displayName: string) {
    try {
      // 尝试调用后端注册接口
      const response = await apiRequest(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        body: JSON.stringify({ email, password, displayName })
      });
      
      if (response.code === 200) {
        // 后端注册成功，获取用户信息
        const userData = response.data.user;
        const profile: UserProfile = {
          id: userData.id,
          uid: userData.uid.toString(),
          email: userData.email,
          displayName: userData.displayName || displayName || email.split('@')[0],
          role: userData.role || 'user',
          photoURL: userData.photoUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${email}`,
          createdAt: userData.createdAt || new Date().toISOString()
        };
        
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
        return profile;
      }
    } catch (error) {
      console.warn('后端注册失败，检查邮箱是否已存在:', error);
      // 检查是否是邮箱已存在的错误
      if ((error as Error).message.includes('已存在')) {
        throw new Error('邮箱已被注册');
      }
    }
    
    // 回退到本地存储
    const users = getLocalUsers();
    if (users.find(u => u.email === email)) throw new Error('邮箱已被注册');

    const newUser: UserProfile & { password?: string } = {
      id: Math.floor(Math.random() * 100000),
      uid: Math.random().toString(36).substring(2, 11),
      email,
      displayName: displayName || email.split('@')[0],
      role: email === 'admin@smarthome.com' ? 'admin' : 'user',
      photoURL: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${email}`,
      createdAt: new Date().toISOString(),
      password
    };

    users.push(newUser);
    saveLocalUsers(users);
    const { password: _, ...profile } = newUser;
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
    return profile;
  },

  async signIn(email: string, password: string) {
    try {
      // 尝试调用后端登录接口
      const response = await apiRequest(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      
      if (response.code === 200) {
        // 后端登录成功，获取用户信息
        const userData = response.data.userInfo;
        const profile: UserProfile = {
          id: userData.id,
          uid: userData.uid || userData.id.toString(),
          email: userData.email,
          displayName: userData.displayName,
          role: userData.role,
          photoURL: userData.photoUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${email}`,
          createdAt: userData.createdAt || new Date().toISOString()
        };
        
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
        return profile;
      }
    } catch (error) {
      console.warn('后端登录失败:', error);
      // 如果是认证错误，直接抛出
      if ((error as Error).message.includes('密码错误') || (error as Error).message.includes('不存在')) {
        throw error;
      }
    }
    
    // 回退到本地存储
    const users = getLocalUsers();
    const user = users.find(u => u.email === email);
    
    if (!user) throw new Error('用户不存在');
    if (user.password && user.password !== password) throw new Error('密码错误');
    
    const { password: _, ...profile } = user;
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
    return profile;
  },

  async updateProfile(uid: string, displayName: string) {
    try {
      const response = await apiRequest(`${API_BASE_URL}/auth/profile/${uid}`, {
        method: 'PUT',
        body: JSON.stringify({ displayName })
      });
      
      if (response.code === 200) {
        const userData = response.data;
        const profile: UserProfile = {
          id: userData.id,
          uid: userData.uid.toString(),
          email: userData.email,
          displayName: userData.displayName,
          role: userData.role,
          photoURL: userData.photoUrl
        };
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
        return profile;
      }
    } catch (error) {
      console.warn('后端更新资料失败:', error);
    }

    // 回退到本地存储
    const users = getLocalUsers();
    const index = users.findIndex(u => u.uid === uid);
    if (index !== -1) {
      users[index].displayName = displayName;
      saveLocalUsers(users);
      
      const currentUser = localStorage.getItem(CURRENT_USER_KEY);
      if (currentUser) {
        const profile = JSON.parse(currentUser);
        if (profile.uid === uid) {
          profile.displayName = displayName;
          localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
        }
      }
      const { password: _, ...profile } = users[index];
      return profile;
    }
    throw new Error('用户不存在');
  },

  async updateAvatar(uid: string, photoURL: string) {
    try {
      // 检查photoURL大小，避免过大的DataURL
      if (photoURL.length > 1024 * 1024) { // 1MB
        console.warn('头像DataURL过大，可能会导致存储问题');
      }
      
      const response = await apiRequest(`${API_BASE_URL}/auth/profile/${uid}`, {
        method: 'PUT',
        body: JSON.stringify({ photoUrl: photoURL })
      });
      
      if (response.code === 200) {
        const userData = response.data;
        const profile: UserProfile = {
          id: userData.id,
          uid: userData.uid.toString(),
          email: userData.email,
          displayName: userData.displayName,
          role: userData.role,
          photoURL: userData.photoUrl
        };
        
        // 安全地更新localStorage
        try {
          localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
        } catch (error) {
          console.warn('localStorage更新失败，可能存储空间不足:', error);
          // 尝试清理旧数据
          try {
            localStorage.removeItem('smarthome/products');
            localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
          } catch (e) {
            console.error('清理后仍无法更新localStorage:', e);
          }
        }
        
        return profile;
      }
    } catch (error) {
      console.warn('后端更新头像失败:', error);
    }

    // 回退到本地存储
    try {
      const users = getLocalUsers();
      const index = users.findIndex(u => u.uid === uid);
      if (index !== -1) {
        users[index].photoURL = photoURL;
        
        // 安全地更新localStorage
        try {
          saveLocalUsers(users);
          
          const currentUser = localStorage.getItem(CURRENT_USER_KEY);
          if (currentUser) {
            const profile = JSON.parse(currentUser);
            if (profile.uid === uid) {
              profile.photoURL = photoURL;
              localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
            }
          }
        } catch (error) {
          console.warn('本地存储更新失败，可能存储空间不足:', error);
          // 尝试清理旧数据
          try {
            localStorage.removeItem('smarthome/products');
            saveLocalUsers(users);
            
            const currentUser = localStorage.getItem(CURRENT_USER_KEY);
            if (currentUser) {
              const profile = JSON.parse(currentUser);
              if (profile.uid === uid) {
                profile.photoURL = photoURL;
                localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
              }
            }
          } catch (e) {
            console.error('清理后仍无法更新本地存储:', e);
            // 即使存储失败，也返回更新后的用户信息
          }
        }
        
        const { password: _, ...profile } = users[index];
        return profile;
      }
    } catch (error) {
      console.error('本地存储操作失败:', error);
      throw new Error('本地存储操作失败');
    }
    throw new Error('用户不存在');
  },

  async updatePassword(uid: string, oldPassword: string, newPassword: string) {
    try {
      const response = await apiRequest(`${API_BASE_URL}/auth/password/${uid}`, {
        method: 'PUT',
        body: JSON.stringify({ oldPassword, newPassword })
      });
      
      if (response.code === 200) {
        return;
      }
    } catch (error) {
      console.warn('后端更新密码失败:', error);
      throw error;
    }

    // 回退到本地存储
    const users = getLocalUsers();
    const index = users.findIndex(u => u.uid === uid);
    if (index !== -1) {
      if (users[index].password && users[index].password !== oldPassword) {
        throw new Error('当前密码不正确，请输入正确的密码');
      }
      users[index].password = newPassword;
      saveLocalUsers(users);
      return;
    }
    throw new Error('用户不存在');
  },

  async logout() {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  onAuthChange(callback: (user: UserProfile | null) => void) {
    const user = localStorage.getItem(CURRENT_USER_KEY);
    const currentUser = user ? JSON.parse(user) : null;
    setTimeout(() => callback(currentUser), 100);
    return () => {};
  },

  async getUsers(): Promise<UserProfile[]> {
    try {
      const response = await apiRequest(`${API_BASE_URL}/auth/users`);
      if (response.code === 200) {
        return response.data.map((u: any) => ({
          id: u.id,
          uid: u.uid.toString(),
          email: u.email,
          displayName: u.displayName,
          role: u.role,
          photoURL: u.photoUrl,
          createdAt: u.createdAt
        }));
      }
    } catch (error) {
      console.warn('后端获取用户列表失败，回退到本地存储:', error);
    }
    return getLocalUsers();
  },

  async updateUser(uid: string, data: Partial<UserProfile>) {
    if (data.role) {
      await apiRequest(`${API_BASE_URL}/auth/users/${uid}/role?role=${data.role}`, {
        method: 'PUT'
      });
    }

    const users = getLocalUsers();
    const index = users.findIndex(u => u.uid === uid);
    if (index !== -1) {
      users[index] = { ...users[index], ...data };
      saveLocalUsers(users);
    }
  },

  async deleteUser(uid: string) {
    await apiRequest(`${API_BASE_URL}/auth/users/${uid}`, {
      method: 'DELETE'
    });
    
    const users = getLocalUsers();
    const filtered = users.filter(u => u.uid !== uid);
    saveLocalUsers(filtered);
  }
};
