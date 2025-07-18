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
  Zap,
  ShoppingCart,
  TrendingUp,
  Heart,
  Award,
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { productsService, Product } from '@/services/productsService';
import { ordersService } from '@/services/ordersService';
import { useAuth } from '@/hooks/useAuth';
import { useApp } from '@/contexts/AppContext';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const { user, userProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const [selectedAddress, setSelectedAddress] = useState('Home');
  const [notifications, setNotifications] = useState(2);
  const [quickOrderItems, setQuickOrderItems] = useState<Product[]>([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [nextDelivery, setNextDelivery] = useState(null);

  // Get greeting based on time
  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = userProfile?.name?.split(' ')[0] || 'Friend';
    if (hour < 12) return `${t('goodMorning')} ${name}!`;
    if (hour < 17) return `${t('goodAfternoon')} ${name}!`;
    return `${t('goodEvening')} ${name}!`;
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
      
      setQuickOrderItems(products.slice(0, 4));
      setRecentOrders(orders.slice(0, 3));
      
      // Find next delivery
      const upcomingOrder = orders.find(order => 
        order.status === 'confirmed' || order.status === 'preparing'
      );
      setNextDelivery(upcomingOrder);
      
    } catch (error) {
      console.error('Error loading home data:', error);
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

  const handleViewAllProducts = () => {
    router.push('/(tabs)/catalog');
  };

  const handleViewOrders = () => {
    router.push('/(tabs)/orders');
  };

  const handleViewRewards = () => {
    router.push('/(tabs)/rewards');
  };

  const handleNotifications = () => {
    // Handle notifications
  };

  const handleAddressSelect = () => {
    router.push('/profile/addresses');
  };

  const dynamicStyles = createStyles(colors, isDarkMode);

  if (loading) {
    return (
      <View style={dynamicStyles.container}>
        <StatusBar style={isDarkMode ? "light" : "dark"} />
        <SafeAreaView style={dynamicStyles.safeArea}>
          <View style={dynamicStyles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={dynamicStyles.loadingText}>{t('loading')}</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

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
          {/* Header with Gradient */}
          <LinearGradient
            colors={isDarkMode ? [colors.surface, colors.background] : [colors.primary, colors.primary + '90']}
            style={dynamicStyles.headerGradient}
          >
            <View style={dynamicStyles.header}>
              <View style={dynamicStyles.headerLeft}>
                <Text style={dynamicStyles.greeting}>{getGreeting()}</Text>
                <TouchableOpacity style={dynamicStyles.addressContainer} onPress={handleAddressSelect}>
                  <MapPin size={16} color={isDarkMode ? colors.accent : '#FFFFFF'} />
                  <Text style={dynamicStyles.address}>{selectedAddress}</Text>
                  <ChevronRight size={14} color={isDarkMode ? colors.textSecondary : '#FFFFFF'} />
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={dynamicStyles.notificationButton} onPress={handleNotifications}>
                <Bell size={24} color={isDarkMode ? colors.text : '#FFFFFF'} />
                {notifications > 0 && (
                  <View style={dynamicStyles.notificationBadge}>
                    <Text style={dynamicStyles.notificationText}>{notifications}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {/* Stats Cards */}
          <View style={dynamicStyles.statsContainer}>
            <View style={dynamicStyles.statCard}>
              <View style={dynamicStyles.statIcon}>
                <Star size={20} color={colors.accent} fill={colors.accent} />
              </View>
              <Text style={dynamicStyles.statValue}>{userProfile?.points?.toLocaleString() || '0'}</Text>
              <Text style={dynamicStyles.statLabel}>{t('points')}</Text>
            </View>
            
            <View style={dynamicStyles.statCard}>
              <View style={dynamicStyles.statIcon}>
                <Gift size={20} color={colors.secondary} />
              </View>
              <Text style={dynamicStyles.statValue}>₹{userProfile?.walletBalance?.toFixed(0) || '0'}</Text>
              <Text style={dynamicStyles.statLabel}>{t('wallet')}</Text>
            </View>
            
            <View style={dynamicStyles.statCard}>
              <View style={dynamicStyles.statIcon}>
                <Award size={20} color={colors.primary} />
              </View>
              <Text style={dynamicStyles.statValue}>{userProfile?.tier || 'Bronze'}</Text>
              <Text style={dynamicStyles.statLabel}>{t('tier')}</Text>
            </View>
          </View>

          {/* Next Delivery Card */}
          {nextDelivery && (
            <View style={dynamicStyles.deliveryCard}>
              <LinearGradient
                colors={isDarkMode ? [colors.card, colors.border] : ['#EBF8FF', '#DBEAFE']}
                style={dynamicStyles.deliveryGradient}
              >
                <View style={dynamicStyles.deliveryHeader}>
                  <View style={dynamicStyles.deliveryIconContainer}>
                    <Truck size={24} color={colors.primary} />
                  </View>
                  <View style={dynamicStyles.deliveryInfo}>
                    <Text style={dynamicStyles.deliveryTitle}>{t('nextDelivery')}</Text>
                    <Text style={dynamicStyles.deliveryTime}>
                      {nextDelivery.deliveryDate} at {nextDelivery.deliveryTime}
                    </Text>
                    <Text style={dynamicStyles.deliveryItems}>
                      {nextDelivery.items.map(item => `${item.name} ${item.volume} × ${item.quantity}`).join(', ')}
                    </Text>
                  </View>
                  <TouchableOpacity style={dynamicStyles.trackButton} onPress={handleViewOrders}>
                    <Text style={dynamicStyles.trackButtonText}>{t('track')}</Text>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </View>
          )}

          {/* Quick Actions */}
          <View style={dynamicStyles.quickActionsContainer}>
            <Text style={dynamicStyles.sectionTitle}>{t('quickOrder')}</Text>
            <View style={dynamicStyles.quickActionsGrid}>
              <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleViewAllProducts}>
                <LinearGradient
                  colors={[colors.primary, colors.primary + '80']}
                  style={dynamicStyles.quickActionGradient}
                >
                  <Plus size={24} color="#FFFFFF" />
                  <Text style={dynamicStyles.quickActionText}>{t('newOrder')}</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleViewOrders}>
                <LinearGradient
                  colors={[colors.secondary, colors.secondary + '80']}
                  style={dynamicStyles.quickActionGradient}
                >
                  <ShoppingCart size={24} color="#FFFFFF" />
                  <Text style={dynamicStyles.quickActionText}>{t('myOrders')}</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleViewRewards}>
                <LinearGradient
                  colors={[colors.accent, colors.accent + '80']}
                  style={dynamicStyles.quickActionGradient}
                >
                  <Gift size={24} color="#FFFFFF" />
                  <Text style={dynamicStyles.quickActionText}>{t('rewards')}</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={() => router.push('/subscriptions')}>
                <LinearGradient
                  colors={[colors.warning, colors.warning + '80']}
                  style={dynamicStyles.quickActionGradient}
                >
                  <Calendar size={24} color="#FFFFFF" />
                  <Text style={dynamicStyles.quickActionText}>Subscribe</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>

          {/* Popular Products */}
          <View style={dynamicStyles.section}>
            <View style={dynamicStyles.sectionHeader}>
              <Text style={dynamicStyles.sectionTitle}>Popular Products</Text>
              <TouchableOpacity onPress={handleViewAllProducts}>
                <Text style={dynamicStyles.seeAllText}>{t('viewAll')}</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={dynamicStyles.productsScroll}
            >
              {quickOrderItems.map((item) => (
                <TouchableOpacity 
                  key={item.id} 
                  style={dynamicStyles.productCard}
                  onPress={() => handleQuickOrder(item)}
                >
                  <View style={dynamicStyles.productImageContainer}>
                    <Image source={{ uri: item.image }} style={dynamicStyles.productImage} />
                    {item.isPopular && (
                      <View style={dynamicStyles.popularBadge}>
                        <Zap size={12} color="#FFFFFF" />
                        <Text style={dynamicStyles.popularText}>{t('popular')}</Text>
                      </View>
                    )}
                  </View>
                  <View style={dynamicStyles.productInfo}>
                    <Text style={dynamicStyles.productName} numberOfLines={2}>{item.name}</Text>
                    <Text style={dynamicStyles.productVolume}>{item.volume}</Text>
                    <View style={dynamicStyles.productFooter}>
                      <Text style={dynamicStyles.productPrice}>₹{item.price}</Text>
                      <TouchableOpacity style={dynamicStyles.addButton}>
                        <Plus size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Rewards Preview */}
          <TouchableOpacity style={dynamicStyles.rewardsCard} onPress={handleViewRewards}>
            <LinearGradient
              colors={isDarkMode ? [colors.card, colors.border] : ['#FFFBEB', '#FEF3C7']}
              style={dynamicStyles.rewardsGradient}
            >
              <View style={dynamicStyles.rewardsContent}>
                <View style={dynamicStyles.rewardsLeft}>
                  <View style={dynamicStyles.rewardsIcon}>
                    <Star size={24} color={colors.accent} fill={colors.accent} />
                  </View>
                  <View style={dynamicStyles.rewardsInfo}>
                    <Text style={dynamicStyles.rewardsTitle}>{t('rewardPoints')}</Text>
                    <Text style={dynamicStyles.rewardsPoints}>
                      {userProfile?.points?.toLocaleString() || '0'} {t('pointsAvailable')}
                    </Text>
                    <Text style={dynamicStyles.rewardsValue}>
                      ≈ ₹{Math.floor((userProfile?.points || 0) / 10)} value
                    </Text>
                  </View>
                </View>
                <View style={dynamicStyles.rewardsRight}>
                  <TrendingUp size={24} color={colors.accent} />
                  <ChevronRight size={16} color={colors.accent} />
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Recent Activity */}
          {recentOrders.length > 0 && (
            <View style={dynamicStyles.section}>
              <View style={dynamicStyles.sectionHeader}>
                <Text style={dynamicStyles.sectionTitle}>{t('recentActivity')}</Text>
                <TouchableOpacity onPress={handleViewOrders}>
                  <Text style={dynamicStyles.seeAllText}>{t('viewAll')}</Text>
                </TouchableOpacity>
              </View>
              
              {recentOrders.slice(0, 2).map((order, index) => (
                <View key={order.id || index} style={dynamicStyles.activityCard}>
                  <View style={dynamicStyles.activityIcon}>
                    <Clock size={20} color={colors.primary} />
                  </View>
                  <View style={dynamicStyles.activityInfo}>
                    <Text style={dynamicStyles.activityTitle}>
                      Order #{order.id?.substring(0, 8)}
                    </Text>
                    <Text style={dynamicStyles.activityDescription}>
                      {order.items.map(item => item.name).join(', ')} • ₹{order.total}
                    </Text>
                    <Text style={dynamicStyles.activityTime}>
                      {new Date(order.orderTime).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={dynamicStyles.activityStatus}>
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

          {/* Health Benefits */}
          <View style={dynamicStyles.benefitsCard}>
            <View style={dynamicStyles.benefitsHeader}>
              <Heart size={24} color={colors.error} fill={colors.error} />
              <Text style={dynamicStyles.benefitsTitle}>Health Benefits</Text>
            </View>
            <Text style={dynamicStyles.benefitsText}>
              Fresh cow milk is rich in calcium, protein, and essential vitamins. 
              Start your day with pure nutrition delivered fresh to your doorstep.
            </Text>
            <View style={dynamicStyles.benefitsList}>
              <Text style={dynamicStyles.benefitItem}>• High in Calcium & Protein</Text>
              <Text style={dynamicStyles.benefitItem}>• Fresh Daily Delivery</Text>
              <Text style={dynamicStyles.benefitItem}>• No Preservatives</Text>
            </View>
          </View>

          {/* Bottom Spacing */}
          <View style={dynamicStyles.bottomSpacing} />
        </ScrollView>
      </SafeAreaView>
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
  headerGradient: {
    paddingTop: 40,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  headerLeft: {
    flex: 1,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: isDarkMode ? colors.text : '#FFFFFF',
    marginBottom: 8,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  address: {
    fontSize: 15,
    color: isDarkMode ? colors.secondary : '#FFFFFF',
    fontWeight: '600',
  },
  notificationButton: {
    position: 'relative',
    padding: 12,
    backgroundColor: isDarkMode ? colors.input : 'rgba(255, 255, 255, 0.2)',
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
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statIcon: {
    width: 40,
    height: 40,
    backgroundColor: isDarkMode ? colors.border : colors.input,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  deliveryCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  deliveryGradient: {
    padding: 20,
  },
  deliveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveryIconContainer: {
    width: 48,
    height: 48,
    backgroundColor: isDarkMode ? colors.border : '#FFFFFF',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deliveryInfo: {
    flex: 1,
    marginLeft: 16,
  },
  deliveryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  deliveryTime: {
    fontSize: 15,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  deliveryItems: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  trackButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
  },
  trackButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  quickActionsContainer: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionCard: {
    width: (width - 56) / 2,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  quickActionGradient: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 8,
  },
  section: {
    marginBottom: 32,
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
    fontSize: 15,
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
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  productImageContainer: {
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 120,
  },
  popularBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EA580C',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 2,
  },
  popularText: {
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '700',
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
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
  },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rewardsCard: {
    marginHorizontal: 20,
    marginBottom: 32,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  rewardsGradient: {
    padding: 20,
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
  rewardsIcon: {
    width: 48,
    height: 48,
    backgroundColor: isDarkMode ? colors.border : '#FFFFFF',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rewardsInfo: {
    marginLeft: 16,
    flex: 1,
  },
  rewardsTitle: {
    fontSize: 16,
    color: isDarkMode ? colors.accent : '#92400E',
    fontWeight: '600',
    marginBottom: 2,
  },
  rewardsPoints: {
    fontSize: 18,
    fontWeight: '700',
    color: isDarkMode ? colors.accent : '#B45309',
    marginBottom: 2,
  },
  rewardsValue: {
    fontSize: 12,
    color: isDarkMode ? colors.textSecondary : '#92400E',
  },
  rewardsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activityCard: {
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
  activityIcon: {
    width: 40,
    height: 40,
    backgroundColor: isDarkMode ? colors.border : colors.input,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityInfo: {
    flex: 1,
    marginLeft: 12,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  activityDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 4,
  },
  activityTime: {
    fontSize: 12,
    color: colors.textMuted,
  },
  activityStatus: {
    alignItems: 'flex-end',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  benefitsCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  benefitsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  benefitsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 12,
  },
  benefitsText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  benefitsList: {
    gap: 4,
  },
  benefitItem: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  bottomSpacing: {
    height: 20,
  },
});