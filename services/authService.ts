import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  User,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/config/firebase';


export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  phone?: string;
  profileCompleted: boolean;
  avatar?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  occupation?: string;
  preferredDeliveryTime?: 'morning' | 'evening';
  tier: 'Bronze' | 'Silver' | 'Gold';
  points: number;
  walletBalance: number;
  referralCode: string;
  totalReferrals: number;
  createdAt: string;
  updatedAt: string;
  addresses: Address[];
  preferences: UserPreferences;
}

export interface UserPreferences {
  notifications: {
    orderUpdates: boolean;
    promotions: boolean;
    reminders: boolean;
  };
  language: 'en' | 'te';
  theme: 'light' | 'dark' | 'system';
}

export interface Address {
  id: string;
  label: string;
  address: string;
  isDefault: boolean;
  street?: string;
  area?: string;
  city?: string;
  state?: string;
  pincode?: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
}

export const authService = {
  // Sign up with email and password
  async signUp(email: string, password: string, name: string, phone?: string): Promise<User> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Update user profile
      await updateProfile(user, { displayName: name });
      
      // Create user document in Firestore
      const userProfile: UserProfile = {
        uid: user.uid,
        email: user.email!,
        name,
        phone,
        profileCompleted: false,
        tier: 'Bronze',
        points: 200, // Signup bonus
        walletBalance: 0,
        referralCode: this.generateReferralCode(),
        totalReferrals: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        addresses: [],
        preferences: {
          notifications: {
            orderUpdates: true,
            promotions: true,
            reminders: true,
          },
          language: 'en',
          theme: 'system',
        }
      };
      
      await setDoc(doc(db, 'users', user.uid), userProfile);
      
      return user;
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    }
  },

  // Sign in with email and password
  async signIn(email: string, password: string): Promise<User> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  },

  // Sign out
  async signOut(): Promise<void> {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  },

  // Get user profile from Firestore
  async getUserProfile(uid: string): Promise<UserProfile | null> {
    try {
      const docRef = doc(db, 'users', uid);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          ...data,
          createdAt: typeof data.createdAt === 'string' ? data.createdAt : data.createdAt?.toDate?.() || new Date().toISOString()
        } as UserProfile;
      }
      return null;
    } catch (error) {
      console.error('Get user profile error:', error);
      throw error;
    }
  },

  // Generate unique referral code
  generateReferralCode(): string {
    return 'GOVUP' + Math.random().toString(36).substring(2, 8).toUpperCase();
  },

  // Create user profile (for Google sign-in)
  async createUserProfile(uid: string, userData: { email: string; name: string; phone?: string }): Promise<void> {
    try {
      const userProfile: UserProfile = {
        uid,
        email: userData.email,
        name: userData.name,
        phone: userData.phone,
        profileCompleted: false,
        tier: 'Bronze',
        points: 200, // Signup bonus
        walletBalance: 0,
        referralCode: this.generateReferralCode(),
        totalReferrals: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        addresses: [],
        preferences: {
          notifications: {
            orderUpdates: true,
            promotions: true,
            reminders: true,
          },
          language: 'en',
          theme: 'system',
        }
      };
      
      await setDoc(doc(db, 'users', uid), userProfile);
    } catch (error) {
      console.error('Create user profile error:', error);
      throw error;
    }
  },

  // Update user profile
  async updateUserProfile(uid: string, updates: Partial<UserProfile>): Promise<void> {
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, {
        ...updates,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Update user profile error:', error);
      throw error;
    }
  },

  // Add address
  async addAddress(uid: string, address: Omit<Address, 'id'>): Promise<void> {
    try {
      const userRef = doc(db, 'users', uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const addresses = userData.addresses || [];
        
        // If this is the first address or marked as default, make it default
        const newAddress: Address = {
          ...address,
          id: Date.now().toString(),
          isDefault: addresses.length === 0 || address.isDefault
        };
        
        // If new address is default, make others non-default
        if (newAddress.isDefault) {
          addresses.forEach(addr => addr.isDefault = false);
        }
        
        addresses.push(newAddress);
        
        await updateDoc(userRef, {
          addresses,
          updatedAt: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Add address error:', error);
      throw error;
    }
  },

  // Update address
  async updateAddress(uid: string, addressId: string, updates: Partial<Address>): Promise<void> {
    try {
      const userRef = doc(db, 'users', uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const addresses = userData.addresses || [];
        
        const addressIndex = addresses.findIndex(addr => addr.id === addressId);
        if (addressIndex !== -1) {
          addresses[addressIndex] = { ...addresses[addressIndex], ...updates };
          
          // If this address is being set as default, make others non-default
          if (updates.isDefault) {
            addresses.forEach((addr, index) => {
              if (index !== addressIndex) addr.isDefault = false;
            });
          }
          
          await updateDoc(userRef, {
            addresses,
            updatedAt: new Date().toISOString()
          });
        }
      }
    } catch (error) {
      console.error('Update address error:', error);
      throw error;
    }
  },

  // Delete address
  async deleteAddress(uid: string, addressId: string): Promise<void> {
    try {
      const userRef = doc(db, 'users', uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const userData = userDoc.data() as UserProfile;
        const addresses = userData.addresses.filter(addr => addr.id !== addressId);
        
        await updateDoc(userRef, {
          addresses,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('Error deleting address:', error);
      throw error;
    }
  },

  // Create sample data for testing (remove in production)
  async createSampleData(uid: string): Promise<void> {
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, {
        points: 1250,
        walletBalance: 450,
        totalReferrals: 3,
        tier: 'Silver',
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error creating sample data:', error);
    }
  },
};