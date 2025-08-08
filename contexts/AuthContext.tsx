import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/config/firebase';
import { authService, UserProfile } from '@/services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, AppStateStatus } from 'react-native';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string, phone?: string) => Promise<User>;
  signIn: (email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
  refreshUserProfile: () => Promise<UserProfile | null>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Initialize authentication state
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        // Check for stored authentication state
        const storedAuth = await AsyncStorage.getItem('auth_user');
        if (storedAuth && !auth.currentUser) {
          try {
            const parsedAuth = JSON.parse(storedAuth);
            // Verify the stored user is still valid
            if (parsedAuth.uid) {
              console.log('Found stored authentication state');
            }
          } catch (error) {
            console.log('Invalid stored authentication state');
            await AsyncStorage.removeItem('auth_user');
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      }
    };

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!isMounted) return;
      
      console.log('Auth state changed:', user ? `User: ${user.email}` : 'No user');
      setUser(user);
      setIsAuthenticated(!!user);
      
      if (user) {
        try {
          // Store authentication state
          await AsyncStorage.setItem('auth_user', JSON.stringify({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            lastSignInTime: user.metadata.lastSignInTime,
          }));
          console.log('Authentication state stored');

          const profile = await authService.getUserProfile(user.uid);
          if (isMounted) {
            setUserProfile(profile);
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
        }
      } else {
        if (isMounted) {
          setUserProfile(null);
        }
        // Clear stored authentication state
        await AsyncStorage.removeItem('auth_user');
        console.log('Authentication state cleared');
      }
      
      if (isMounted) {
        setLoading(false);
      }
    });

    // Handle app state changes
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      // No special handling needed for email-only auth
    };

    // Initialize auth state
    initializeAuth();

    // Subscribe to app state changes
    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      isMounted = false;
      unsubscribe();
      appStateSubscription?.remove();
    };
  }, []);

  const signUp = async (email: string, password: string, name: string, phone?: string) => {
    try {
      const user = await authService.signUp(email, password, name, phone);
      return user;
    } catch (error) {
      throw error;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const user = await authService.signIn(email, password);
      return user;
    } catch (error) {
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await authService.signOut();
      // Clear stored authentication state
      await AsyncStorage.removeItem('auth_user');
    } catch (error) {
      throw error;
    }
  };

  const refreshUserProfile = async () => {
    if (user) {
      try {
        const profile = await authService.getUserProfile(user.uid);
        setUserProfile(profile);
        return profile;
      } catch (error) {
        console.error('Error refreshing user profile:', error);
        return null;
      }
    }
    return null;
  };

  const value: AuthContextType = {
    user,
    userProfile,
    loading,
    signUp,
    signIn,
    signOut,
    refreshUserProfile,
    isAuthenticated,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 