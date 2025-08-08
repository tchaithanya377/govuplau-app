import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  Dimensions,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import {
  MapPin,
  Bell,
  Plus,
  Truck,
  Clock,
  Star,
  ChevronRight,
  Calendar,
  Gift,
  ShoppingCart,
  TrendingUp,
  Heart,
  Award,
  Play,
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { productsService, Product } from '@/services/productsService';
import { ordersService } from '@/services/ordersService';
import { subscriptionService, Subscription, ScheduleData } from '@/services/subscriptionService';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { useCart } from '@/contexts/CartContext';
import ScheduleModal from '@/components/ScheduleModal';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const { user, userProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const { getCartCount, getCartTotal, addToCart } = useCart();
  const [selectedAddress, setSelectedAddress] = useState('Home');
  const [notifications, setNotifications] = useState(2);
  const [quickOrderItems, setQuickOrderItems] = useState<Product[]>([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [nextDelivery, setNextDelivery] = useState(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Get greeting based on time
  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = userProfile?.name?.split(' ')[0] || 'Friend';
    if (hour < 12) return `Good morning, ${name}!`;
    if (hour < 17) return `Good afternoon, ${name}!`;
    return `Good evening, ${name}!`;
  };

  useEffect(() => {
    loadHomeData();
  }, [user]);

  const loadHomeData = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const [products, orders] = await Promise.all([
        productsService.getPopularProducts(),
        ordersService.getUserOrders(user.uid)
      ]);
      
      // Try to get subscriptions with fallback
      let userSubscriptions: Subscription[] = [];
      try {
        userSubscriptions = await subscriptionService.getUserSubscriptions(user.uid);
      } catch (error) {
        console.log('Trying fallback method for subscriptions...');
        try {
          userSubscriptions = await subscriptionService.getUserSubscriptionsSimple(user.uid);
        } catch (fallbackError) {
          console.error('Both subscription methods failed:', fallbackError);
          userSubscriptions = [];
        }
      }
      
      setQuickOrderItems(products.slice(0, 4));
      setRecentOrders(orders.slice(0, 3));
      setSubscriptions(userSubscriptions);
      
      // Find next delivery from both orders and subscriptions
      const upcomingOrder = orders.find(order => 
        order.status === 'confirmed' || order.status === 'preparing'
      );
      
      const upcomingSubscription = userSubscriptions
        .filter(sub => sub.status === 'active')
        .sort((a, b) => new Date(a.nextDelivery).getTime() - new Date(b.nextDelivery).getTime())[0];
      
      setNextDelivery(upcomingOrder || upcomingSubscription);
      
    } catch (error) {
      console.error('Error loading home data:', error);
      // Handle Firebase index errors gracefully
      if (error.message && error.message.includes('requires an index')) {
        console.log('Firebase index not ready yet, continuing with available data');
        // Continue with whatever data we have
        setQuickOrderItems(quickOrderItems);
        setRecentOrders(recentOrders);
        setSubscriptions([]);
      } else {
        Alert.alert('Error', 'Failed to load some data. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHomeData();
    setRefreshing(false);
  };

  const handleQuickOrder = (item: Product) => {
    router.push(`/product/${item.id}`);
  };

  const handleQuickAddToCart = (item: Product) => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to add items to cart');
      return;
    }

    // Create a cart item for one-time order
    const cartItem = {
      id: `${item.id}-${Date.now()}`, // Unique ID
      product: item,
      orderType: 'one-time' as const,
      volume: item.volume,
      quantity: 1,
      pricing: {
        pricePerUnit: item.price,
        totalPrice: item.price,
        discount: 0,
        finalPrice: item.price,
        deliveries: 1,
      },
    };

    addToCart(cartItem);
    Alert.alert(
      'Added to Cart!', 
      `${item.name} has been added to your cart.`,
      [
        { text: 'Continue Shopping', style: 'cancel' },
        { text: 'Go to Checkout', onPress: () => router.push('/checkout') }
      ]
    );
  };

  const handleScheduleDelivery = (product: Product) => {
    setSelectedProduct(product);
    setShowScheduleModal(true);
  };

  const handleScheduleSubmit = async (scheduleData: ScheduleData) => {
    if (!user || !selectedProduct) return;

    try {
      // Calculate pricing based on schedule data
      let finalPrice = selectedProduct.price;
      let discount = 0;
      
      if (scheduleData.type === 'subscription' && scheduleData.frequency) {
        discount = subscriptionService.getSubscriptionDiscount(scheduleData.frequency);
        finalPrice = selectedProduct.price * (1 - discount);
      }

      // Create cart item
      const cartItem = {
        id: `${selectedProduct.id}-${Date.now()}`, // Unique ID
        product: selectedProduct,
        orderType: scheduleData.type,
        frequency: scheduleData.frequency,
        volume: selectedProduct.volume,
        quantity: 1,
        selectedDays: scheduleData.selectedDays,
        pricing: {
          pricePerUnit: selectedProduct.price,
          totalPrice: selectedProduct.price,
          discount: discount,
          finalPrice: finalPrice,
          deliveries: scheduleData.type === 'subscription' ? 1 : 1, // For now, set to 1
        },
      };

      addToCart(cartItem);
      
      Alert.alert(
        'Added to Cart!', 
        `${selectedProduct.name} has been added to your cart with ${scheduleData.type === 'subscription' ? 'subscription' : 'scheduled'} delivery.`,
        [
          { text: 'Continue Shopping', style: 'cancel' },
          { text: 'Go to Checkout', onPress: () => router.push('/checkout') }
        ]
      );
      
    } catch (error) {
      console.error('Error adding to cart:', error);
      Alert.alert('Error', 'Failed to add item to cart. Please try again.');
    }
  };

  const handleViewAllProducts = () => {
    router.push('/(tabs)/catalog');
  };

  const handleViewOrders = () => {
    router.push('/(tabs)/orders');
  };

  const handleViewRewards = () => {
    router.push('/(tabs)/rewards');
  };

  const handleViewSubscriptions = () => {
    router.push('/subscriptions');
  };

  const handleNotifications = () => {
    // Handle notifications
  };

  const handleAddressSelect = () => {
    router.push('/profile/addresses');
  };

  const getNextDeliveryInfo = () => {
    if (!nextDelivery) return null;

    if ('items' in nextDelivery) {
      // It's an order
      return {
        type: 'order',
        date: nextDelivery.deliveryDate,
        time: nextDelivery.deliveryTime,
        items: nextDelivery.items.map(item => `${item.name} ${item.volume} × ${item.quantity}`).join(', '),
        status: nextDelivery.status,
      };
    } else {
      // It's a subscription
      return {
        type: 'subscription',
        date: nextDelivery.nextDelivery,
        time: nextDelivery.deliveryTime,
        items: `${nextDelivery.productName} ${nextDelivery.volume} × ${nextDelivery.quantity}`,
        status: nextDelivery.status,
      };
    }
  };

  const dynamicStyles = createStyles(colors, isDarkMode);

  if (loading) {
    return (
      <View style={dynamicStyles.container}>
        <StatusBar style={isDarkMode ? "light" : "dark"} />
        <SafeAreaView style={dynamicStyles.safeArea}>
          <View style={dynamicStyles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={dynamicStyles.loadingText}>Loading...</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const nextDeliveryInfo = getNextDeliveryInfo();

  return (
    <View style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <SafeAreaView style={dynamicStyles.safeArea}>
        <ScrollView 
          showsVerticalScrollIndicator={false} 
          contentContainerStyle={dynamicStyles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* Simple Header */}
          <View style={dynamicStyles.header}>
            <View style={dynamicStyles.headerLeft}>
              <Text style={dynamicStyles.greeting}>{getGreeting()}</Text>
              <TouchableOpacity style={dynamicStyles.addressContainer} onPress={handleAddressSelect}>
                <MapPin size={16} color={colors.textSecondary} />
                <Text style={dynamicStyles.address}>{selectedAddress}</Text>
                <ChevronRight size={14} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={dynamicStyles.headerRight}>
              <TouchableOpacity 
                style={dynamicStyles.cartButton}
                onPress={() => router.push('/cart')}
              >
                <ShoppingCart size={24} color={colors.text} />
                {getCartCount() > 0 && (
                  <View style={dynamicStyles.cartBadge}>
                    <Text style={dynamicStyles.cartBadgeText}>{getCartCount()}</Text>
                  </View>
                )}
              </TouchableOpacity>
              <TouchableOpacity style={dynamicStyles.notificationButton} onPress={handleNotifications}>
                <Bell size={24} color={colors.text} />
                {notifications > 0 && (
                  <View style={dynamicStyles.notificationBadge}>
                    <Text style={dynamicStyles.notificationText}>{notifications}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Quick Actions */}
          <View style={dynamicStyles.quickActionsContainer}>
            <Text style={dynamicStyles.sectionTitle}>What would you like to do?</Text>
            <View style={dynamicStyles.quickActionsGrid}>
              <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleViewAllProducts}>
                <View style={dynamicStyles.quickActionIcon}>
                  <Plus size={24} color={colors.primary} />
                </View>
                <Text style={dynamicStyles.quickActionText}>Order Milk</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleViewOrders}>
                <View style={dynamicStyles.quickActionIcon}>
                  <ShoppingCart size={24} color={colors.secondary} />
                </View>
                <Text style={dynamicStyles.quickActionText}>My Orders</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleViewRewards}>
                <View style={dynamicStyles.quickActionIcon}>
                  <Gift size={24} color={colors.accent} />
                </View>
                <Text style={dynamicStyles.quickActionText}>Rewards</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleViewSubscriptions}>
                <View style={dynamicStyles.quickActionIcon}>
                  <Calendar size={24} color={colors.warning} />
                </View>
                <Text style={dynamicStyles.quickActionText}>Subscriptions</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Next Delivery (if any) */}
          {nextDeliveryInfo && (
            <View style={dynamicStyles.deliveryCard}>
              <View style={dynamicStyles.deliveryHeader}>
                <Truck size={24} color={colors.primary} />
                <View style={dynamicStyles.deliveryInfo}>
                  <Text style={dynamicStyles.deliveryTitle}>
                    {nextDeliveryInfo.type === 'subscription' ? 'Next Subscription Delivery' : 'Next Delivery'}
                  </Text>
                  <Text style={dynamicStyles.deliveryTime}>
                    {nextDeliveryInfo.date} at {nextDeliveryInfo.time}
                  </Text>
                  <Text style={dynamicStyles.deliveryItems}>
                    {nextDeliveryInfo.items}
                  </Text>
                </View>
                <TouchableOpacity style={dynamicStyles.trackButton} onPress={handleViewOrders}>
                  <Text style={dynamicStyles.trackButtonText}>Track</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Popular Products */}
          <View style={dynamicStyles.section}>
            <View style={dynamicStyles.sectionHeader}>
              <Text style={dynamicStyles.sectionTitle}>Popular Milk Products</Text>
              <TouchableOpacity onPress={handleViewAllProducts}>
                <Text style={dynamicStyles.seeAllText}>See All</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={dynamicStyles.productsScroll}
            >
              {quickOrderItems.map((item) => (
                <View key={item.id} style={dynamicStyles.productCard}>
                  <Image source={{ uri: item.image }} style={dynamicStyles.productImage} />
                  <View style={dynamicStyles.productInfo}>
                    <Text style={dynamicStyles.productName} numberOfLines={2}>{item.name}</Text>
                    <Text style={dynamicStyles.productVolume}>{item.volume}</Text>
                    <Text style={dynamicStyles.productPrice}>₹{item.price}</Text>
                    <View style={dynamicStyles.productActions}>
                      <TouchableOpacity 
                        style={dynamicStyles.quickOrderButton}
                        onPress={() => handleQuickAddToCart(item)}
                      >
                        <Text style={dynamicStyles.quickOrderText}>Quick Order</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={dynamicStyles.scheduleButton}
                        onPress={() => handleScheduleDelivery(item)}
                      >
                        <Calendar size={14} color={colors.primary} />
                        <Text style={dynamicStyles.scheduleButtonText}>Schedule</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>

          {/* Rewards Summary */}
          <View style={dynamicStyles.rewardsCard} onPress={handleViewRewards}>
            <View style={dynamicStyles.rewardsContent}>
              <View style={dynamicStyles.rewardsLeft}>
                <Gift size={24} color={colors.accent} />
                <View style={dynamicStyles.rewardsInfo}>
                  <Text style={dynamicStyles.rewardsTitle}>Your Rewards</Text>
                  <Text style={dynamicStyles.rewardsPoints}>
                    {userProfile?.points?.toLocaleString() || '0'} points available
                  </Text>
                </View>
              </View>
              <ChevronRight size={16} color={colors.accent} />
            </View>
          </View>

          {/* Recent Orders */}
          {recentOrders.length > 0 && (
            <View style={dynamicStyles.section}>
              <View style={dynamicStyles.sectionHeader}>
                <Text style={dynamicStyles.sectionTitle}>Your Recent Orders</Text>
                <TouchableOpacity onPress={handleViewOrders}>
                  <Text style={dynamicStyles.seeAllText}>See All</Text>
                </TouchableOpacity>
              </View>
              
              {recentOrders.slice(0, 2).map((order, index) => (
                <View key={order.id || index} style={dynamicStyles.orderCard}>
                  <Clock size={20} color={colors.primary} />
                  <View style={dynamicStyles.orderInfo}>
                    <Text style={dynamicStyles.orderTitle}>
                      Order #{order.id?.substring(0, 6)}...
                    </Text>
                    <Text style={dynamicStyles.orderDescription}>
                      {order.items.map(item => item.name).join(', ')} • ₹{order.total}
                    </Text>
                    <Text style={dynamicStyles.orderTime}>
                      {new Date(order.orderTime).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={dynamicStyles.orderStatus}>
                    <Text style={[
                      dynamicStyles.statusText,
                      { color: order.status === 'delivered' ? colors.success : colors.primary }
                    ]}>
                      {order.status}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Bottom Spacing */}
          <View style={dynamicStyles.bottomSpacing} />
        </ScrollView>
      </SafeAreaView>

      {/* Floating Checkout Button */}
      {getCartCount() > 0 && (
        <View style={dynamicStyles.floatingCheckoutContainer}>
          <TouchableOpacity
            style={dynamicStyles.floatingCheckoutButton}
            onPress={() => router.push('/checkout')}
          >
            <Text style={dynamicStyles.floatingCheckoutText}>
              Checkout ({getCartCount()} items) - ₹{getCartTotal().toFixed(0)}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Schedule Modal */}
      <ScheduleModal
        visible={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        onSchedule={handleScheduleSubmit}
        productId={selectedProduct?.id}
        productName={selectedProduct?.name}
        productPrice={selectedProduct?.price}
      />
    </View>
  );
}

const createStyles = (colors: any, isDarkMode: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safeArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textSecondary,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    backgroundColor: colors.surface,
  },
  headerLeft: {
    flex: 1,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  address: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cartButton: {
    position: 'relative',
    padding: 12,
    backgroundColor: colors.input,
    borderRadius: 12,
  },
  cartBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: colors.error,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  notificationButton: {
    position: 'relative',
    padding: 12,
    backgroundColor: colors.input,
    borderRadius: 12,
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: colors.error,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  quickActionsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 16,
  },
  quickActionCard: {
    width: (width - 72) / 2,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    backgroundColor: colors.input,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  deliveryCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  deliveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveryInfo: {
    flex: 1,
    marginLeft: 16,
  },
  deliveryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  deliveryTime: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
    marginBottom: 2,
  },
  deliveryItems: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  trackButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  trackButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  seeAllText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  productsScroll: {
    paddingHorizontal: 20,
  },
  productCard: {
    width: 160,
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 120,
  },
  productInfo: {
    padding: 12,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
    lineHeight: 18,
  },
  productVolume: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
    marginBottom: 8,
  },
  productActions: {
    flexDirection: 'row',
    gap: 8,
  },
  quickOrderButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 16,
    flex: 1,
    alignItems: 'center',
  },
  quickOrderText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  scheduleButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: colors.input,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scheduleButtonText: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '600',
  },
  rewardsCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  rewardsContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rewardsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rewardsInfo: {
    marginLeft: 16,
    flex: 1,
  },
  rewardsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  rewardsPoints: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  orderCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  orderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  orderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  orderDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 4,
  },
  orderTime: {
    fontSize: 12,
    color: colors.textMuted,
  },
  orderStatus: {
    alignItems: 'flex-end',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  bottomSpacing: {
    height: 20,
  },
  floatingCheckoutContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    zIndex: 1000,
  },
  floatingCheckoutButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  floatingCheckoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
});