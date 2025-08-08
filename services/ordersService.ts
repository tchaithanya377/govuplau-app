import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  query, 
  where, 
  orderBy,
  Timestamp,
  setDoc
} from 'firebase/firestore';
import { db } from '@/config/firebase';

export interface Order {
  id?: string;
  userId: string;
  items: OrderItem[];
  total: number;
  status: 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  orderType: 'one-time' | 'subscription';
  frequency?: 'daily' | 'weekly' | 'monthly';
  deliveryDate: string;
  deliveryTime: string;
  deliveryType: 'morning' | 'evening';
  address: string;
  paymentMethod: string;
  orderTime: Date;
  deliveredAt?: string;
  cancelReason?: string;
  trackingSteps: TrackingStep[];
  paymentId?: string;
  paymentStatus?: 'pending' | 'completed' | 'failed';
  paidAt?: string;
  cancelledAt?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  quantity: number;
  volume: string;
  price: number;
}

export interface TrackingStep {
  title: string;
  completed: boolean;
  time: string;
}

export const ordersService = {
  // Create new order
  async createOrder(orderData: Omit<Order, 'id'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'orders'), {
        ...orderData,
        orderTime: Timestamp.fromDate(orderData.orderTime)
      });
      return docRef.id;
    } catch (error) {
      throw error;
    }
  },

  // Create new order with custom ID (for online orders)
  async createOrderWithId(orderId: string, orderData: Omit<Order, 'id'>): Promise<string> {
    try {
      const orderRef = doc(db, 'orders', orderId);
      await setDoc(orderRef, {
        ...orderData,
        orderTime: Timestamp.fromDate(orderData.orderTime)
      });
      return orderId;
    } catch (error) {
      throw error;
    }
  },

  // Get user orders
  async getUserOrders(userId: string): Promise<Order[]> {
    try {
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', userId)
      );
      
      const querySnapshot = await getDocs(q);
      const orders: Order[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        orders.push({
          id: doc.id,
          ...data,
          orderTime: data.orderTime.toDate()
        } as Order);
      });
      
      // Sort in memory instead of using Firestore orderBy to avoid index requirement
      return orders.sort((a, b) => b.orderTime.getTime() - a.orderTime.getTime());
    } catch (error) {
      throw error;
    }
  },

  // Update order status
  async updateOrderStatus(orderId: string, status: Order['status'], additionalData?: any): Promise<void> {
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, {
        status,
        ...additionalData
      });
    } catch (error) {
      throw error;
    }
  },

  // Cancel order
  async cancelOrder(orderId: string, reason: string): Promise<void> {
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, {
        status: 'cancelled',
        cancelReason: reason
      });
    } catch (error) {
      throw error;
    }
  }
};