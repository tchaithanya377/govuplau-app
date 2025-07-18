import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc 
} from 'firebase/firestore';
import { db } from '@/config/firebase';

export interface PointsRules {
  id?: string;
  earningRate: number; // Points earned per ₹1 spent
  redemptionRate: number; // Points needed for ₹1
  minRedemption: number; // Minimum points to redeem
  maxRedemption: number; // Maximum points to redeem at once
  updatedAt: string;
}

export const pointsRulesService = {
  // Get current points rules
  async getPointsRules(): Promise<PointsRules | null> {
    try {
      const docRef = doc(db, 'pointsRules', 'k1FTscyNcQ24nhZFBxdU');
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          earningRate: data.earningRate || 1,
          redemptionRate: data.redemptionRate || 10,
          minRedemption: data.minRedemption || 100,
          maxRedemption: data.maxRedemption || 1000,
          updatedAt: data.updatedAt || new Date().toISOString()
        } as PointsRules;
      }
      
      // Return default rules if document doesn't exist
      return {
        earningRate: 1,
        redemptionRate: 10,
        minRedemption: 100,
        maxRedemption: 1000,
        updatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching points rules:', error);
      // Return default rules on error
      return {
        earningRate: 1,
        redemptionRate: 10,
        minRedemption: 100,
        maxRedemption: 1000,
        updatedAt: new Date().toISOString()
      };
    }
  },

  // Update points rules (admin function)
  async updatePointsRules(rules: Partial<PointsRules>): Promise<void> {
    try {
      const docRef = doc(db, 'pointsRules', 'k1FTscyNcQ24nhZFBxdU');
      await updateDoc(docRef, {
        ...rules,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error updating points rules:', error);
      throw error;
    }
  },

  // Create default points rules (admin function)
  async createDefaultPointsRules(): Promise<void> {
    try {
      const defaultRules: PointsRules = {
        earningRate: 1,
        redemptionRate: 10,
        minRedemption: 100,
        maxRedemption: 1000,
        updatedAt: new Date().toISOString()
      };
      
      const docRef = doc(db, 'pointsRules', 'k1FTscyNcQ24nhZFBxdU');
      await setDoc(docRef, defaultRules);
    } catch (error) {
      console.error('Error creating default points rules:', error);
      throw error;
    }
  }
};