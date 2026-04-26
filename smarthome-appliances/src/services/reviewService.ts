import { Review } from '../types';

const REVIEWS_KEY = 'smarthome_reviews';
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

const getLocalReviews = (): Review[] => {
  const reviews = localStorage.getItem(REVIEWS_KEY);
  return reviews ? JSON.parse(reviews) : [];
};

const saveLocalReviews = (reviews: Review[]) => {
  localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
};

export const reviewService = {
  async getReviewsByProductId(productId: string): Promise<Review[]> {
    try {
      const response = await apiRequest(`${API_BASE_URL}/reviews/${productId}`);
      if (response.code === 200) {
        return response.data.map((r: any) => ({
          id: r.id.toString(),
          productId: r.productId.toString(),
          userId: r.userId.toString(),
          userName: r.userName || '用户' + r.userId,
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt
        }));
      }
    } catch (error) {
      console.warn('无法从后端获取评价，使用本地缓存:', error);
    }

    const reviews = getLocalReviews();
    return reviews.filter(r => r.productId === productId).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async addReview(review: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
    try {
      const backendReview = {
        productId: review.productId,
        userId: review.userId,
        rating: review.rating,
        comment: review.comment
      };
      
      const response = await apiRequest(`${API_BASE_URL}/reviews`, {
        method: 'POST',
        body: JSON.stringify(backendReview)
      });
      
      if (response.code === 200) {
        const r = response.data;
        return {
          id: r.id.toString(),
          productId: r.productId.toString(),
          userId: r.userId.toString(),
          userName: r.userName || review.userName,
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt
        };
      }
    } catch (error) {
      console.warn('评价写入后端失败，尝试本地存储:', error);
    }

    const reviews = getLocalReviews();
    const newReview: Review = {
      ...review,
      id: Math.random().toString(36).substring(2, 11),
      createdAt: new Date().toISOString()
    };
    reviews.push(newReview);
    saveLocalReviews(reviews);
    return newReview;
  },

  async getAverageRating(productId: string): Promise<number> {
    const reviews = await this.getReviewsByProductId(productId);
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return parseFloat((sum / reviews.length).toFixed(1));
  },

  /** 管理后台：全部评论 */
  async getAllReviewsForAdmin(page: number = 1, pageSize: number = 10): Promise<{list: Review[], total: number, page: number, pageSize: number, totalPages: number}> {
    const response = await apiRequest(`${API_BASE_URL}/reviews/admin/list?page=${page}&pageSize=${pageSize}`);
    if (response.code === 200 && response.data) {
      return {
        list: response.data.list.map((r: any) => ({
          id: r.id.toString(),
          productId: r.productId.toString(),
          userId: r.userId.toString(),
          userName: r.userName || `用户${r.userId}`,
          rating: r.rating,
          comment: r.comment || '',
          createdAt: r.createdAt
        })),
        total: response.data.total,
        page: response.data.page,
        pageSize: response.data.pageSize,
        totalPages: response.data.totalPages
      };
    }
    throw new Error(response.message || '获取评论列表失败');
  },

  async deleteReview(reviewId: string): Promise<void> {
    const response = await apiRequest(`${API_BASE_URL}/reviews/admin/${reviewId}`, {
      method: 'DELETE'
    });
    if (response.code !== 200) {
      throw new Error(response.message || '删除失败');
    }
  }
};
