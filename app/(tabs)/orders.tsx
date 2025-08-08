import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Calendar, Clock, MapPin, Truck, CircleCheck as CheckCircle, Circle as XCircle, Phone, RotateCcw, Package, CircleAlert as AlertCircle, ChevronRight, CreditCard as Edit, X, Timer } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { ordersService, Order } from '@/services/ordersService';
import { useApp } from '@/contexts/AppContext';

export default function OrdersScreen() {
  const { user } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const [activeTab, setActiveTab] = useState<'ongoing' | 'completed'>('ongoing');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every second for countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user) {
      loadOrders();
    }
  }, [user]);

  const loadOrders = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const userOrders = await ordersService.getUserOrders(user.uid);
      setOrders(userOrders);
    } catch (error) {
      console.error('Error loading orders:', error);
      Alert.alert('Error', 'Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'confirmed':
        return { 
          color: colors.warning, 
          bgColor: isDarkMode ? colors.border : '#FEF3C7', 
          icon: Clock, 
          text: t('confirmed'),
          description: t('orderConfirmed')
        };
      case 'preparing':
        return { 
          color: colors.primary, 
          bgColor: isDarkMode ? colors.border : '#DBEAFE', 
          icon: Package, 
          text: t('preparing'),
          description: t('orderPreparing')
        };
      case 'out_for_delivery':
        return { 
          color: colors.primary, 
          bgColor: isDarkMode ? colors.border : '#DBEAFE', 
          icon: Truck, 
          text: t('outForDelivery'),
          description: t('orderOnWay')
        };
      case 'delivered':
        return { 
          color: colors.success, 
          bgColor: isDarkMode ? colors.border : '#D1FAE5', 
          icon: CheckCircle, 
          text: t('delivered'),
          description: t('orderDeliveredSuccess')
        };
      case 'cancelled':
        return { 
          color: colors.error, 
          bgColor: isDarkMode ? colors.border : '#FEE2E2', 
          icon: XCircle, 
          text: t('cancelled'),
          description: t('orderCancelled')
        };
      default:
        return { 
          color: colors.textSecondary, 
          bgColor: colors.input, 
          icon: Package, 
          text: 'Unknown',
          description: ''
        };
    }
  };

  const canEditOrCancel = (orderTime: Date) => {
    const timeDiff = currentTime.getTime() - orderTime.getTime();
    return timeDiff < 300000; // 5 minutes = 300000 milliseconds
  };

  const getRemainingTime = (orderTime: Date) => {
    const timeDiff = currentTime.getTime() - orderTime.getTime();
    const remainingMs = 300000 - timeDiff; // 5 minutes
    if (remainingMs <= 0) return 0;
    return Math.ceil(remainingMs / 1000);
  };

  const formatRemainingTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleCancelOrder = async (orderId: string, canCancel: boolean) => {
    if (!canCancel) {
      Alert.alert(
        'Cannot Cancel',
        'Orders can only be cancelled within 5 minutes of placing them.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order? This action cannot be undone.',
      [
        { text: 'Keep Order', style: 'cancel' },
        { 
          text: 'Cancel Order', 
          style: 'destructive', 
          onPress: async () => {
            try {
              await ordersService.cancelOrder(orderId, 'Cancelled by customer');
              Alert.alert('Order Cancelled', 'Your order has been cancelled successfully.');
              loadOrders(); // Refresh orders
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel order. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleEditOrder = (orderId: string, canEdit: boolean) => {
    if (!canEdit) {
      Alert.alert(
        'Cannot Edit',
        'Orders can only be edited within 5 minutes of placing them.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Edit Order',
      'You will be redirected to modify your order.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Edit Order', 
          onPress: () => {
            // Navigate to product detail page for editing
            router.push(`/product/1`);
          }
        }
      ]
    );
  };

  const handleReorder = (order: Order) => {
    Alert.alert(
      'Reorder',
      'Add these items to your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add to Cart', onPress: () => router.push('/(tabs)/catalog') }
      ]
    );
  };

  const handleTrackOrder = (order: Order) => {
    const trackingInfo = order.trackingSteps
      .map((step, index) => `${index + 1}. ${step.title} - ${step.time}`)
      .join('\n');
    
    Alert.alert(
      `Tracking Order #${order.id?.substring(0, 8)}`,
      trackingInfo,
      [
        { text: 'OK' },
        { 
          text: 'Call Support', 
          onPress: () => Alert.alert('Calling Support', 'Connecting to customer support...') 
        }
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    
    return date.toLocaleDateString('en-IN', { 
      day: 'numeric', 
      month: 'short' 
    });
  };

  const formatTimeAgo = (orderTime: Date) => {
    const timeDiff = currentTime.getTime() - orderTime.getTime();
    const seconds = Math.floor(timeDiff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return `${seconds} second${seconds !== 1 ? 's' : ''} ago`;
  };

  const ongoingOrders = orders.filter(order => 
    order.status === 'confirmed' || order.status === 'preparing' || order.status === 'out_for_delivery'
  );

  const completedOrders = orders.filter(order => 
    order.status === 'delivered' || order.status === 'cancelled'
  );

  const currentOrders = activeTab === 'ongoing' ? ongoingOrders : completedOrders;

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
        {/* Header */}
        <View style={dynamicStyles.header}>
          <Text style={dynamicStyles.title}>{t('myOrders')}</Text>
          <Text style={dynamicStyles.subtitle}>{t('trackDeliveries')}</Text>
        </View>

        {/* Tab Navigation */}
        <View style={dynamicStyles.tabContainer}>
          <TouchableOpacity
            style={[dynamicStyles.tab, activeTab === 'ongoing' && dynamicStyles.activeTab]}
            onPress={() => setActiveTab('ongoing')}
          >
            <Text style={[dynamicStyles.tabText, activeTab === 'ongoing' && dynamicStyles.activeTabText]}>
              {t('ongoing')} ({ongoingOrders.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[dynamicStyles.tab, activeTab === 'completed' && dynamicStyles.activeTab]}
            onPress={() => setActiveTab('completed')}
          >
            <Text style={[dynamicStyles.tabText, activeTab === 'completed' && dynamicStyles.activeTabText]}>
              {t('completed')} ({completedOrders.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Orders List */}
        <ScrollView 
          style={dynamicStyles.ordersList} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={dynamicStyles.ordersContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {currentOrders.length === 0 ? (
            <View style={dynamicStyles.emptyState}>
              <Package size={64} color={colors.textMuted} />
              <Text style={dynamicStyles.emptyTitle}>
                {activeTab === 'ongoing' ? t('noOngoingOrders') : t('noCompletedOrders')}
              </Text>
              <Text style={dynamicStyles.emptyDescription}>
                {activeTab === 'ongoing' 
                  ? t('activeOrdersAppear') 
                  : t('orderHistoryAppear')
                }
              </Text>
              {activeTab === 'ongoing' && (
                <TouchableOpacity 
                  style={dynamicStyles.browseButton}
                  onPress={() => router.push('/(tabs)/catalog')}
                >
                  <Text style={dynamicStyles.browseButtonText}>{t('browseProducts')}</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            currentOrders.map((order) => {
              const statusInfo = getStatusInfo(order.status);
              const StatusIcon = statusInfo.icon;
              const canModify = canEditOrCancel(order.orderTime);
              const remainingTime = getRemainingTime(order.orderTime);

              return (
                <View key={order.id} style={dynamicStyles.orderCard}>
                  {/* Order Header */}
                  <View style={dynamicStyles.orderHeader}>
                    <View style={dynamicStyles.orderBasicInfo}>
                      <Text style={dynamicStyles.orderId}>#{order.id?.substring(0, 8)}</Text>
                      <Text style={dynamicStyles.orderDate}>
                        {formatDate(order.deliveryDate)} • {order.deliveryTime}
                      </Text>
                      <Text style={dynamicStyles.orderTimeAgo}>
                        Ordered {formatTimeAgo(order.orderTime)}
                      </Text>
                    </View>
                    <View style={[dynamicStyles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
                      <StatusIcon size={16} color={statusInfo.color} />
                      <Text style={[dynamicStyles.statusText, { color: statusInfo.color }]}>
                        {statusInfo.text}
                      </Text>
                    </View>
                  </View>

                  {/* Edit/Cancel Timer (only for recent orders) */}
                  {canModify && order.status === 'confirmed' && remainingTime > 0 && (
                    <View style={dynamicStyles.timerContainer}>
                      <Timer size={16} color={colors.warning} />
                      <Text style={dynamicStyles.timerText}>
                        {t('canEditCancel')} {formatRemainingTime(remainingTime)} {t('more')}
                      </Text>
                    </View>
                  )}

                  {/* Status Description */}
                  {statusInfo.description && (
                    <Text style={dynamicStyles.statusDescription}>{statusInfo.description}</Text>
                  )}

                  {/* Order Items */}
                  <View style={dynamicStyles.itemsContainer}>
                    {order.items.map((item, index) => (
                      <View key={index} style={dynamicStyles.orderItem}>
                        <Image source={{ uri: item.image }} style={dynamicStyles.itemImage} />
                        <View style={dynamicStyles.itemInfo}>
                          <Text style={dynamicStyles.itemName}>{item.name}</Text>
                          <Text style={dynamicStyles.itemDetails}>{item.volume} × {item.quantity}</Text>
                        </View>
                        <Text style={dynamicStyles.itemPrice}>₹{item.price}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Order Total */}
                  <View style={dynamicStyles.orderTotal}>
                    <Text style={dynamicStyles.totalLabel}>{t('total')}: </Text>
                    <Text style={dynamicStyles.totalAmount}>₹{order.total}</Text>
                  </View>

                  {/* Address */}
                  <View style={dynamicStyles.addressContainer}>
                    <MapPin size={16} color={colors.textSecondary} />
                    <Text style={dynamicStyles.addressText}>{order.address}</Text>
                  </View>

                  {/* Additional Info */}
                  {order.status === 'delivered' && order.deliveredAt && (
                    <View style={dynamicStyles.deliveredInfo}>
                      <CheckCircle size={16} color={colors.success} />
                      <Text style={dynamicStyles.deliveredText}>{t('deliveredAt')} {order.deliveredAt}</Text>
                    </View>
                  )}

                  {order.status === 'cancelled' && order.cancelReason && (
                    <View style={dynamicStyles.cancelledInfo}>
                      <AlertCircle size={16} color={colors.error} />
                      <Text style={dynamicStyles.cancelledText}>{order.cancelReason}</Text>
                    </View>
                  )}

                  {/* Action Buttons */}
                  <View style={dynamicStyles.actionButtons}>
                    {/* Edit Button (only for confirmed orders within 5 minutes) */}
                    {order.status === 'confirmed' && remainingTime > 0 && (
                      <TouchableOpacity 
                        style={[
                          dynamicStyles.actionButton, 
                          dynamicStyles.editActionButton,
                          !canModify && dynamicStyles.disabledButton
                        ]}
                        onPress={() => handleEditOrder(order.id!, canModify)}
                      >
                        <Edit size={16} color={canModify ? colors.primary : colors.textMuted} />
                        <Text style={[
                          dynamicStyles.actionButtonText, 
                          dynamicStyles.editButtonText,
                          !canModify && dynamicStyles.disabledButtonText
                        ]}>
                          {t('edit')}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* Cancel Button (only for confirmed orders within 5 minutes) */}
                    {order.status === 'confirmed' && remainingTime > 0 && (
                      <TouchableOpacity 
                        style={[
                          dynamicStyles.actionButton, 
                          dynamicStyles.cancelActionButton,
                          !canModify && dynamicStyles.disabledButton
                        ]}
                        onPress={() => handleCancelOrder(order.id!, canModify)}
                      >
                        <X size={16} color={canModify ? colors.error : colors.textMuted} />
                        <Text style={[
                          dynamicStyles.actionButtonText, 
                          dynamicStyles.cancelButtonText,
                          !canModify && dynamicStyles.disabledButtonText
                        ]}>
                          {t('cancel')}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* Track Button (for ongoing orders) */}
                    {(order.status === 'confirmed' || order.status === 'preparing' || order.status === 'out_for_delivery') && (
                      <TouchableOpacity 
                        style={dynamicStyles.actionButton}
                        onPress={() => handleTrackOrder(order)}
                      >
                        <Truck size={16} color={colors.primary} />
                        <Text style={dynamicStyles.actionButtonText}>{t('track')}</Text>
                      </TouchableOpacity>
                    )}

                    {/* Reorder Button (for delivered orders) */}
                    {order.status === 'delivered' && (
                      <TouchableOpacity 
                        style={dynamicStyles.actionButton}
                        onPress={() => handleReorder(order)}
                      >
                        <RotateCcw size={16} color={colors.primary} />
                        <Text style={dynamicStyles.actionButtonText}>{t('reorder')}</Text>
                      </TouchableOpacity>
                    )}

                    {/* View Details Button */}
                    <TouchableOpacity style={dynamicStyles.detailsButton}>
                      <Text style={dynamicStyles.detailsButtonText}>{t('details')}</Text>
                      <ChevronRight size={16} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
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
  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 25,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  activeTab: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  ordersList: {
    flex: 1,
  },
  ordersContent: {
    padding: 20,
    paddingBottom: 120,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  browseButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  browseButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  orderCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderBasicInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  orderTimeAgo: {
    fontSize: 12,
    color: colors.textMuted,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDarkMode ? colors.border : '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    gap: 8,
  },
  timerText: {
    flex: 1,
    fontSize: 14,
    color: colors.warning,
    fontWeight: '500',
  },
  statusDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  itemsContainer: {
    marginBottom: 16,
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  itemImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  itemDetails: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
  },
  orderTotal: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 16,
    color: colors.text,
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.secondary,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 8,
  },
  addressText: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  deliveredInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDarkMode ? colors.border : '#D1FAE5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  deliveredText: {
    fontSize: 14,
    color: colors.success,
    fontWeight: '500',
  },
  cancelledInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDarkMode ? colors.border : '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  cancelledText: {
    fontSize: 14,
    color: colors.error,
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDarkMode ? colors.border : '#EBF8FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
  },
  editActionButton: {
    backgroundColor: isDarkMode ? colors.border : '#EBF8FF',
  },
  cancelActionButton: {
    backgroundColor: isDarkMode ? colors.border : '#FEE2E2',
  },
  disabledButton: {
    backgroundColor: colors.input,
    opacity: 0.6,
  },
  actionButtonText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  editButtonText: {
    color: colors.primary,
  },
  cancelButtonText: {
    color: colors.error,
  },
  disabledButtonText: {
    color: colors.textMuted,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
    gap: 4,
  },
  detailsButtonText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
});