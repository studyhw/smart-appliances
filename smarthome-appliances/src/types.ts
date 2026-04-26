export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName?: string;
  role: UserRole;
  createdAt?: any;
  photoURL?: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  icon?: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  categoryId: string;
  images: string[];
  specs?: { [key: string]: string };
  createdAt?: any;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface Cart {
  userId: string;
  items: CartItem[];
}

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: string;
  quantity: number;
  priceAtPurchase: number;
  name: string;
}

export interface Order {
  /** 业务订单号，与后端 orderNo 一致；路由与接口均以该字段为主键 */
  id: string;
  orderNo: string;
  /** 数据库自增 ID，仅管理端或兼容旧链接时使用 */
  numericId?: number;
  /** 用户 Firebase uid（后端附加），便于管理端按账号检索 */
  userUid?: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  shippingAddress: string;
  recipientName: string;
  phoneNumber: string;
  paymentMethod?: 'wechat' | 'alipay' | 'bank_card';
  createdAt: any;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Address {
  id: string;
  userId: string;
  recipientName: string;
  phoneNumber: string;
  province: string;
  city: string;
  district: string;
  detailAddress: string;
  isDefault: boolean;
  createdAt: string;
}
