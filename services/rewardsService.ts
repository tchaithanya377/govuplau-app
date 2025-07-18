import { 
  doc, 
  updateDoc, 
  increment, 
  addDoc, 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy 
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { pointsRulesService, PointsRules } from './pointsRulesService';

export interface PointsTransaction {
  id?: string;
  userId: string;
  type: 'earned' | 'redeemed' | 'converted';
  amount: number;
  description: string;
  orderId?: string;
  timestamp: Date;
}

export interface WalletTransaction {
  id?: string;
  userId: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  timestamp: Date;
}

export const rewardsService = {
  // Get current points rules
  async getPointsRules(): Promise<PointsRules | null> {
    return await pointsRulesService.getPointsRules();
  },

  // Add points to user account
  async addPoints(userId: string, points: number, description: string, orderId?: string): Promise<void> {
    try {
      // Update user points
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        points: increment(points)
      });

      // Record transaction
      await addDoc(collection(db, 'pointsTransactions'), {
        userId,
        type: 'earned',
        amount: points,
        description,
        orderId,
        timestamp: new Date()
      });
    } catch (error) {
      throw error;
    }
  },

  // Redeem points
  async redeemPoints(userId: string, points: number, description: string): Promise<void> {
    try {
      // Update user points
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        points: increment(-points)
      });

      // Record transaction
      await addDoc(collection(db, 'pointsTransactions'), {
        userId,
        type: 'redeemed',
        amount: points,
        description,
        timestamp: new Date()
      });
    } catch (error) {
      throw error;
    }
  },

  // Convert points to wallet money
  async convertPointsToWallet(userId: string, points: number): Promise<void> {
    try {
      // Get current points rules
      const pointsRules = await this.getPointsRules();
      if (!pointsRules) {
        throw new Error('Points rules not available');
      }

      // Validate minimum redemption
      if (points < pointsRules.minRedemption) {
        throw new Error(`Minimum redemption is ${pointsRules.minRedemption} points`);
      }

      // Validate maximum redemption
      if (points > pointsRules.maxRedemption) {
        throw new Error(`Maximum redemption is ${pointsRules.maxRedemption} points`);
      }

      // Calculate money based on redemption rate
      const money = points / pointsRules.redemptionRate;

      const userRef = doc(db, 'users', userId);
      
      // Update user points and wallet balance
      await updateDoc(userRef, {
        points: increment(-points),
        walletBalance: increment(money)
      });

      // Record points transaction
      await addDoc(collection(db, 'pointsTransactions'), {
        userId,
        type: 'converted',
        amount: points,
        description: `Converted ${points} points to ₹${money}`,
        timestamp: new Date()
      });

      // Record wallet transaction
      await addDoc(collection(db, 'walletTransactions'), {
        userId,
        type: 'credit',
        amount: money,
        description: `Points converted to wallet`,
        timestamp: new Date()
      });
    } catch (error) {
      throw error;
    }
  },

  // Add money to wallet
  async addToWallet(userId: string, amount: number, description: string): Promise<void> {
    try {
      // Update wallet balance
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        walletBalance: increment(amount)
      });

      // Record transaction
      await addDoc(collection(db, 'walletTransactions'), {
        userId,
        type: 'credit',
        amount,
        description,
        timestamp: new Date()
      });
    } catch (error) {
      throw error;
    }
  },

  // Deduct from wallet
  async deductFromWallet(userId: string, amount: number, description: string): Promise<void> {
    try {
      // Update wallet balance
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        walletBalance: increment(-amount)
      });

      // Record transaction
      await addDoc(collection(db, 'walletTransactions'), {
        userId,
        type: 'debit',
        amount,
        description,
        timestamp: new Date()
      });
    } catch (error) {
      throw error;
    }
  },

  // Get points transactions
  async getPointsTransactions(userId: string): Promise<PointsTransaction[]> {
    try {
      // Simple query without orderBy to avoid index requirement
      const q = query(
        collection(db, 'pointsTransactions'),
        where('userId', '==', userId)
      );
      
      const querySnapshot = await getDocs(q);
      const transactions: PointsTransaction[] = [];
      
      querySnapshot.forEach((doc) => {
        transactions.push({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp.toDate()
        } as PointsTransaction);
      });
      
      // Sort in memory instead of using Firestore orderBy
      return transactions.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    } catch (error) {
      throw error;
    }
  },

  // Get wallet transactions
  async getWalletTransactions(userId: string): Promise<WalletTransaction[]> {
    try {
      // Simple query without orderBy to avoid index requirement
      const q = query(
        collection(db, 'walletTransactions'),
        where('userId', '==', userId)
      );
      
      const querySnapshot = await getDocs(q);
      const transactions: WalletTransaction[] = [];
      
      querySnapshot.forEach((doc) => {
        transactions.push({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp.toDate()
        } as WalletTransaction);
      });
      
      // Sort in memory instead of using Firestore orderBy
      return transactions.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    } catch (error) {
      throw error;
    }
  },

  // Update user tier
  async updateUserTier(userId: string, tier: 'Bronze' | 'Silver' | 'Gold'): Promise<void> {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { tier });
    } catch (error) {
      throw error;
    }
  },

  // Process referral
  async processReferral(referrerUserId: string, refereeUserId: string, referralPoints: number = 500): Promise<void> {
    try {
      // Add points to both users
      await this.addPoints(referrerUserId, referralPoints, 'Referral bonus - friend joined');
      await this.addPoints(refereeUserId, referralPoints, 'Referral bonus - welcome gift');
      
      // Update referrer's total referrals
      const referrerRef = doc(db, 'users', referrerUserId);
      await updateDoc(referrerRef, {
        totalReferrals: increment(1)
      });
    } catch (error) {
      throw error;
    }
  },

  // Calculate points for purchase amount
  async calculatePointsForPurchase(amount: number): Promise<number> {
    try {
      const pointsRules = await this.getPointsRules();
      if (!pointsRules) return 0;
      
      return Math.floor(amount * pointsRules.earningRate);
    } catch (error) {
      console.error('Error calculating points:', error);
      return 0;
    }
  }
};