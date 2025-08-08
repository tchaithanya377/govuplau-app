import { Tabs } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Chrome as Home, Package, ShoppingCart, Gift, User } from 'lucide-react-native';
import { useApp } from '@/contexts/AppContext';
import { useCart } from '@/contexts/CartContext';

export default function TabLayout() {
  const { user, userProfile, loading } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const { getCartCount } = useCart();

  useEffect(() => {
    if (!loading && !user) {
      // User is not logged in, redirect to welcome screen
      router.replace('/');
    } else if (!loading && user && userProfile && !userProfile.profileCompleted) {
      // User is logged in but profile is not completed
      router.replace('/profile/complete');
    }
  }, [user, userProfile, loading]);

  if (loading) {
    return null; // Show loading or splash screen
  }

  if (!user) {
    return null; // Will redirect to welcome screen
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingTop: 12,
          paddingBottom: 24, // Extra bottom padding for home indicator
          height: 88, // Increased height for better spacing
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('home'),
          tabBarIcon: ({ size, color }) => (
            <Home size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="catalog"
        options={{
          title: t('products'),
          tabBarIcon: ({ size, color }) => (
            <Package size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="orders"
        options={{
          title: t('myOrders'),
          tabBarIcon: ({ size, color }) => (
            <ShoppingCart size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="rewards"
        options={{
          title: t('rewards'),
          tabBarIcon: ({ size, color }) => (
            <Gift size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ size, color }) => (
            <User size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}