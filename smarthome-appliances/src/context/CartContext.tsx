import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { orderService } from '../services/orderService';
import { productService } from '../services/productService';
import { CartItem } from '../types';

interface CartContextType {
  cartItems: CartItem[];
  cartCount: number;
  addToCart: (productId: string, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const refreshCart = async () => {
    if (user) {
      const cart = await orderService.getCart(user.uid);
      setCartItems(cart?.items || []);
    } else {
      setCartItems([]);
    }
  };

  useEffect(() => {
    refreshCart();
  }, [user]);

  const addToCart = async (productId: string, quantity: number = 1) => {
    if (!user) throw new Error('请先登录');
    
    // 检查商品库存
    const product = await productService.getProductById(productId);
    if (!product) {
      throw new Error('商品不存在');
    }
    if (product.stock <= 0) {
      throw new Error('该商品已售罄，无法加入购物车');
    }
    
    // 计算购物车中已有数量 + 新数量
    const existingItem = cartItems.find(item => item.productId === productId);
    const totalQuantity = (existingItem?.quantity || 0) + quantity;
    
    if (totalQuantity > product.stock) {
      throw new Error(`库存不足，最多只能购买 ${product.stock} 件（购物车中已有 ${existingItem?.quantity || 0} 件）`);
    }
    
    const items = [...cartItems];
    const existingItemIndex = items.findIndex(item => item.productId === productId);

    if (existingItemIndex > -1) {
      items[existingItemIndex].quantity += quantity;
    } else {
      items.push({ productId, quantity });
    }

    await orderService.updateCart(user.uid, items);
    setCartItems(items);
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    if (!user) return;
    
    // 如果数量为0，直接移除
    if (quantity <= 0) {
      await removeFromCart(productId);
      return;
    }
    
    // 检查商品库存
    const product = await productService.getProductById(productId);
    if (!product) {
      throw new Error('商品不存在');
    }
    if (quantity > product.stock) {
      throw new Error(`库存不足，最多只能购买 ${product.stock} 件`);
    }
    
    const items = cartItems.map(item => 
      item.productId === productId ? { ...item, quantity } : item
    ).filter(item => item.quantity > 0);
    
    await orderService.updateCart(user.uid, items);
    setCartItems(items);
  };

  const removeFromCart = async (productId: string) => {
    if (!user) return;
    const items = cartItems.filter(item => item.productId !== productId);
    await orderService.updateCart(user.uid, items);
    setCartItems(items);
  };

  const clearCart = async () => {
    if (!user) return;
    await orderService.updateCart(user.uid, []);
    setCartItems([]);
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ 
      cartItems, 
      cartCount, 
      addToCart, 
      updateQuantity, 
      removeFromCart, 
      clearCart,
      refreshCart
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
