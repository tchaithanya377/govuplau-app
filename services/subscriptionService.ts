import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc,
  query, 
  where, 
  orderBy,
  Timestamp 
} from 'firebase/firestore';
import { db } from '@/config/firebase';

export interface Subscription {
  id?: string;
  userId: string;
  productId: string;
  productName: string;
  productImage: string;
  frequency: 'daily' | 'weekly' | 'monthly' | '6-month';
  volume: string;
  quantity: number;
  price: number;
  status: 'active' | 'paused' | 'cancelled';
  startDate: string;
  endDate?: string;
  nextDelivery: string;
  deliveryTime: string;
  selectedDays?: string[]; // For weekly subscriptions
  monthlyDate?: number; // For monthly subscriptions (1-31)
  deliveriesCompleted: number;
  totalDeliveries?: number; // For 6-month plans
  createdAt: Date;
  updatedAt: Date;
}

export interface ScheduleData {
  type: 'one-time' | 'subscription';
  date: string;
  time: string;
  frequency?: 'daily' | 'weekly' | 'monthly' | '6-month';
  selectedDays?: string[];
  monthlyDate?: number;
}

class SubscriptionService {
  private collectionName = 'subscriptions';

  // Create a new subscription
  async createSubscription(subscription: Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, this.collectionName), {
        ...subscription,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return docRef.id;
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw error;
    }
  }

  // Get user's subscriptions
  async getUserSubscriptions(userId: string): Promise<Subscription[]> {
    try {
      const q = query(
        collection(db, this.collectionName),
        where('userId', '==', userId)
        // Removed orderBy to avoid index requirement
      );
      const querySnapshot = await getDocs(q);
      const subscriptions = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Subscription[];
      
      // Sort by createdAt in descending order in JavaScript
      return subscriptions.sort((a, b) => {
        const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
        const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
        return dateB.getTime() - dateA.getTime();
      });
    } catch (error) {
      console.error('Error getting user subscriptions:', error);
      throw error;
    }
  }

  // Get user's subscriptions (fallback method without complex queries)
  async getUserSubscriptionsSimple(userId: string): Promise<Subscription[]> {
    try {
      const querySnapshot = await getDocs(collection(db, this.collectionName));
      const allSubscriptions = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Subscription[];
      
      // Filter by userId and sort by createdAt
      const userSubscriptions = allSubscriptions
        .filter(sub => sub.userId === userId)
        .sort((a, b) => {
          const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
          const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
          return dateB.getTime() - dateA.getTime();
        });
      
      return userSubscriptions;
    } catch (error) {
      console.error('Error getting user subscriptions (simple):', error);
      throw error;
    }
  }

  // Update subscription
  async updateSubscription(subscriptionId: string, updates: Partial<Subscription>): Promise<void> {
    try {
      const docRef = doc(db, this.collectionName, subscriptionId);
      await updateDoc(docRef, {
        ...updates,
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error('Error updating subscription:', error);
      throw error;
    }
  }

  // Delete subscription
  async deleteSubscription(subscriptionId: string): Promise<void> {
    try {
      const docRef = doc(db, this.collectionName, subscriptionId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error deleting subscription:', error);
      throw error;
    }
  }

  // Toggle subscription status
  async toggleSubscriptionStatus(subscriptionId: string): Promise<void> {
    try {
      const docRef = doc(db, this.collectionName, subscriptionId);
      const docSnap = await getDocs(query(collection(db, this.collectionName), where('__name__', '==', subscriptionId)));
      
      if (!docSnap.empty) {
        const currentStatus = docSnap.docs[0].data().status;
        const newStatus = currentStatus === 'active' ? 'paused' : 'active';
        
        await updateDoc(docRef, {
          status: newStatus,
          updatedAt: new Date(),
        });
      }
    } catch (error) {
      console.error('Error toggling subscription status:', error);
      throw error;
    }
  }

  // Calculate next delivery date based on frequency
  calculateNextDeliveryDate(
    frequency: string,
    currentDate: string,
    selectedDays?: string[],
    monthlyDate?: number
  ): string {
    const current = new Date(currentDate);
    let nextDate = new Date(current);

    switch (frequency) {
      case 'daily':
        nextDate.setDate(current.getDate() + 1);
        break;
      
      case 'weekly':
        if (selectedDays && selectedDays.length > 0) {
          const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          const currentDayIndex = current.getDay();
          const currentDayName = dayNames[currentDayIndex];
          
          // Find next selected day
          const currentDayInSelected = selectedDays.includes(currentDayName);
          if (currentDayInSelected) {
            // If today is a delivery day, find the next delivery day
            const currentIndex = selectedDays.indexOf(currentDayName);
            const nextIndex = (currentIndex + 1) % selectedDays.length;
            const nextDayName = selectedDays[nextIndex];
            const nextDayIndex = dayNames.indexOf(nextDayName);
            
            const daysToAdd = nextDayIndex > currentDayIndex 
              ? nextDayIndex - currentDayIndex 
              : 7 - (currentDayIndex - nextDayIndex);
            
            nextDate.setDate(current.getDate() + daysToAdd);
          } else {
            // Find the next delivery day
            const sortedDays = selectedDays.sort((a, b) => 
              dayNames.indexOf(a) - dayNames.indexOf(b)
            );
            
            for (const day of sortedDays) {
              const dayIndex = dayNames.indexOf(day);
              if (dayIndex > currentDayIndex) {
                nextDate.setDate(current.getDate() + (dayIndex - currentDayIndex));
                break;
              }
            }
            
            // If no day found this week, go to next week
            if (nextDate.getTime() === current.getTime()) {
              const firstDayIndex = dayNames.indexOf(sortedDays[0]);
              nextDate.setDate(current.getDate() + (7 - currentDayIndex + firstDayIndex));
            }
          }
        } else {
          // Default to weekly on same day
          nextDate.setDate(current.getDate() + 7);
        }
        break;
      
      case 'monthly':
        if (monthlyDate) {
          nextDate.setDate(monthlyDate);
          nextDate.setMonth(current.getMonth() + 1);
          
          // Handle edge case where monthly date doesn't exist in next month
          while (nextDate.getDate() !== monthlyDate) {
            nextDate.setDate(nextDate.getDate() - 1);
          }
        } else {
          nextDate.setMonth(current.getMonth() + 1);
        }
        break;
      
      case '6-month':
        nextDate.setDate(current.getDate() + 1); // Daily for 6-month plans
        break;
      
      default:
        nextDate.setDate(current.getDate() + 1);
    }

    return nextDate.toISOString().split('T')[0];
  }

  // Get available delivery time slots
  getDeliveryTimeSlots(): string[] {
    return [
      '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM',
      '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM'
    ];
  }

  // Get available frequencies
  getFrequencies(): Array<{ value: string; label: string; description: string }> {
    return [
      { value: 'daily', label: 'Daily', description: 'Every day' },
      { value: 'weekly', label: 'Weekly', description: 'Select specific days' },
      { value: 'monthly', label: 'Monthly', description: 'Same date each month' },
      { value: '6-month', label: '6-Month Plan', description: 'Daily with 15% discount' },
    ];
  }

  // Get week days for selection
  getWeekDays(): Array<{ value: string; label: string }> {
    return [
      { value: 'Monday', label: 'Mon' },
      { value: 'Tuesday', label: 'Tue' },
      { value: 'Wednesday', label: 'Wed' },
      { value: 'Thursday', label: 'Thu' },
      { value: 'Friday', label: 'Fri' },
      { value: 'Saturday', label: 'Sat' },
      { value: 'Sunday', label: 'Sun' },
    ];
  }

  // Validate schedule data
  validateScheduleData(data: ScheduleData): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data.date) {
      errors.push('Please select a delivery date');
    }

    if (!data.time) {
      errors.push('Please select a delivery time');
    }

    if (data.type === 'subscription') {
      if (!data.frequency) {
        errors.push('Please select a frequency');
      }

      if (data.frequency === 'weekly' && (!data.selectedDays || data.selectedDays.length === 0)) {
        errors.push('Please select at least one day for weekly delivery');
      }

      if (data.frequency === 'monthly' && !data.monthlyDate) {
        errors.push('Please select a date for monthly delivery');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Get subscription discount percentage
  getSubscriptionDiscount(frequency: string): number {
    switch (frequency) {
      case 'weekly':
        return 0.05; // 5%
      case 'monthly':
        return 0.10; // 10%
      case '6-month':
        return 0.15; // 15%
      default:
        return 0;
    }
  }

  // Calculate total deliveries for a subscription period
  calculateTotalDeliveries(frequency: string, startDate: string, endDate?: string): number {
    if (!endDate) return 0; // Ongoing subscription

    const start = new Date(startDate);
    const end = new Date(endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

    switch (frequency) {
      case 'daily':
      case '6-month':
        return daysDiff;
      case 'weekly':
        return Math.ceil(daysDiff / 7);
      case 'monthly':
        return Math.ceil(daysDiff / 30);
      default:
        return 0;
    }
  }
}

export const subscriptionService = new SubscriptionService(); 