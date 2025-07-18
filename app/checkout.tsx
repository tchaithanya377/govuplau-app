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
} from 'react-native';
import { router } from 'expo-router';
import {
  ArrowLeft,
  MapPin,
  CreditCard,
  Calendar,
  Clock,
  Star,
  Gift,
  ChevronRight,
  Check,
  Shield,
  Truck,
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/hooks/useAuth';
import { paymentService, PaymentData } from '@/services/paymentService';
import { ordersService, Order, OrderItem } from '@/services/ordersService';
import { useApp } from '@/contexts/AppContext';

// Razorpay types for web
declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function CheckoutScreen() {
  const { user, userProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const [selectedAddress, setSelectedAddress] = useState(0);
  const [selectedPayment, setSelectedPayment] = useState(0);
  const [appliedRewards, setAppliedRewards] = useState(0);
  const [showRewards, setShowRewards] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  // Mock order data - in real app, get from cart/state
  const orderData = {
    product: {
      name: 'Fresh Cow Milk',
      image: 'https://images.pexels.com/photos/236010/pexels-photo-236010.jpeg?auto=compress&cs=tinysrgb&w=400',
    },
    orderType: 'subscribe',
    frequency: 'daily',
    volume: '1L',
    quantity: 2,
    deliveryCount: 30,
    basePrice: 100,
    discount: 10,
    finalPrice: 90,
  };

  const addresses = userProfile?.addresses || [
    {
      id: '1',
      label: 'Home',
      address: '123 Main Street, Jubilee Hills, Hyderabad, 500033',
      isDefault: true,
    },
    {
      id: '2',
      label: 'Office',
      address: '456 Tech Park, HITEC City, Hyderabad, 500081',
      isDefault: false,
    },
  ];

  const paymentMethods = paymentService.getPaymentMethods();

  const userPoints = userProfile?.points || 0;
  const rewardOptions = [
    { points: 100, discount: 10, label: '₹10 off' },
    { points: 200, discount: 25, label: '₹25 off' },
    { points: 500, discount: 75, label: '₹75 off' },
  ];

  useEffect(() => {
    // Load Razorpay script
    loadRazorpayScript();
  }, []);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const calculateTotal = () => {
    const subtotal = orderData.finalPrice * orderData.deliveryCount;
    const deliveryFee = orderData.orderType === 'subscribe' ? 0 : 20;
    const rewardDiscount = appliedRewards;
    const total = subtotal + deliveryFee - rewardDiscount;
    
    return { subtotal, deliveryFee, rewardDiscount, total };
  };

  const createOrderItems = (): OrderItem[] => {
    return [{
      productId: '1',
      name: orderData.product.name,
      image: orderData.product.image,
      quantity: orderData.quantity,
      volume: orderData.volume,
      price: orderData.finalPrice,
    }];
  };

  const handleRazorpayPayment = async (total: number) => {
    if (!user || !userProfile) {
      Alert.alert('Error', 'User information not available');
      return;
    }

    try {
      setProcessingPayment(true);

      // Create order in our system first
      const orderItems = createOrderItems();
      const newOrder: Omit<Order, 'id'> = {
        userId: user.uid,
        items: orderItems,
        total,
        status: 'confirmed',
        orderType: orderData.orderType as 'one-time' | 'subscription',
        frequency: orderData.frequency as 'daily' | 'weekly' | 'monthly',
        deliveryDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Tomorrow
        deliveryTime: '6:00 AM',
        deliveryType: 'morning',
        address: addresses[selectedAddress].address,
        paymentMethod: paymentMethods[selectedPayment].name,
        orderTime: new Date(),
        trackingSteps: [
          { title: 'Order Placed', completed: true, time: new Date().toLocaleTimeString() },
          { title: 'Order Confirmed', completed: false, time: '' },
          { title: 'Preparing', completed: false, time: '' },
          { title: 'Out for Delivery', completed: false, time: '' },
          { title: 'Delivered', completed: false, time: '' },
        ],
      };

      const orderId = await ordersService.createOrder(newOrder);

      // Prepare payment data
      const paymentData: PaymentData = {
        amount: total,
        currency: 'INR',
        orderId,
        customerInfo: {
          name: userProfile.name,
          email: userProfile.email,
          phone: userProfile.phone || '',
        },
        orderDetails: {
          items: orderItems,
          deliveryAddress: addresses[selectedAddress].address,
          deliveryDate: newOrder.deliveryDate,
          deliveryTime: newOrder.deliveryTime,
        },
      };

      // Create Razorpay order
      const razorpayOrder = await paymentService.createRazorpayOrder(paymentData);

      // Configure Razorpay options
      const options = {
        key: 'rzp_test_9WaALlexfGlnyg', // Replace with your Razorpay key
        amount: total * 100, // Amount in paise
        currency: 'INR',
        name: 'Govupalu',
        description: `Order for ${orderData.product.name}`,
        order_id: razorpayOrder.id,
        handler: async (response: any) => {
          try {
            // Verify payment
            const isVerified = await paymentService.verifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (isVerified) {
              // Process successful payment
              await paymentService.processSuccessfulPayment(
                user.uid,
                orderId,
                response,
                total
              );

              Alert.alert(
                'Payment Successful!',
                'Your order has been placed successfully.',
                [{ text: 'View Order', onPress: () => router.push('/(tabs)/orders') }]
              );
            } else {
              throw new Error('Payment verification failed');
            }
          } catch (error) {
            console.error('Payment processing error:', error);
            await paymentService.handlePaymentFailure(orderId, 'Payment verification failed');
            Alert.alert('Payment Failed', 'There was an issue processing your payment. Please try again.');
          }
        },
        prefill: {
          name: userProfile.name,
          email: userProfile.email,
          contact: userProfile.phone || '',
        },
        notes: {
          address: addresses[selectedAddress].address,
          orderId: orderId,
        },
        theme: {
          color: '#2563EB',
        },
        modal: {
          ondismiss: async () => {
            await paymentService.handlePaymentFailure(orderId, 'Payment cancelled by user');
            Alert.alert('Payment Cancelled', 'Your payment was cancelled.');
          },
        },
      };

      // Open Razorpay checkout
      if (window.Razorpay) {
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        throw new Error('Razorpay not loaded');
      }
    } catch (error) {
      console.error('Payment initiation error:', error);
      Alert.alert('Payment Error', 'Failed to initiate payment. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleCODPayment = async (total: number) => {
    if (!user || !userProfile) {
      Alert.alert('Error', 'User information not available');
      return;
    }

    try {
      setProcessingPayment(true);

      // Create order for COD
      const orderItems = createOrderItems();
      const newOrder: Omit<Order, 'id'> = {
        userId: user.uid,
        items: orderItems,
        total,
        status: 'confirmed',
        orderType: orderData.orderType as 'one-time' | 'subscription',
        frequency: orderData.frequency as 'daily' | 'weekly' | 'monthly',
        deliveryDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        deliveryTime: '6:00 AM',
        deliveryType: 'morning',
        address: addresses[selectedAddress].address,
        paymentMethod: 'Cash on Delivery',
        orderTime: new Date(),
        trackingSteps: [
          { title: 'Order Placed', completed: true, time: new Date().toLocaleTimeString() },
          { title: 'Order Confirmed', completed: true, time: new Date().toLocaleTimeString() },
          { title: 'Preparing', completed: false, time: '' },
          { title: 'Out for Delivery', completed: false, time: '' },
          { title: 'Delivered', completed: false, time: '' },
        ],
      };

      const orderId = await ordersService.createOrder(newOrder);

      // Add reward points for COD orders too
      const points = await rewardsService.calculatePointsForPurchase(total);
      if (points > 0) {
        await rewardsService.addPoints(
          user.uid,
          points,
          `Points earned from COD order #${orderId.substring(0, 8)}`,
          orderId
        );
      }

      Alert.alert(
        'Order Placed!',
        'Your Cash on Delivery order has been placed successfully.',
        [{ text: 'View Order', onPress: () => router.push('/(tabs)/orders') }]
      );
    } catch (error) {
      console.error('COD order error:', error);
      Alert.alert('Order Failed', 'Failed to place order. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!user || !userProfile) {
      Alert.alert('Error', 'Please login to continue');
      return;
    }

    if (addresses.length === 0) {
      Alert.alert('No Address', 'Please add a delivery address first');
      return;
    }

    const pricing = calculateTotal();
    const selectedPaymentMethod = paymentMethods[selectedPayment];

    if (selectedPaymentMethod.id === 'cod') {
      await handleCODPayment(pricing.total);
    } else {
      await handleRazorpayPayment(pricing.total);
    }
  };

  const pricing = calculateTotal();
  const dynamicStyles = createStyles(colors, isDarkMode);

  return (
    <View style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <SafeAreaView style={dynamicStyles.safeArea}>
        <View style={dynamicStyles.header}>
          <TouchableOpacity onPress={() => router.back()} style={dynamicStyles.backButton}>
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={dynamicStyles.headerTitle}>Checkout</Text>
          <View style={dynamicStyles.placeholder} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Order Summary */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>Order Summary</Text>
            <View style={dynamicStyles.orderCard}>
              <Image source={{ uri: orderData.product.image }} style={dynamicStyles.productImage} />
              <View style={dynamicStyles.orderInfo}>
                <Text style={dynamicStyles.productName}>{orderData.product.name}</Text>
                <Text style={dynamicStyles.orderDetails}>
                  {orderData.orderType === 'subscribe' ? 'Subscription' : 'One-time'} • {orderData.frequency}
                </Text>
                <Text style={dynamicStyles.orderDetails}>
                  {orderData.volume} × {orderData.quantity} • {orderData.deliveryCount} deliveries
                </Text>
                <Text style={dynamicStyles.orderPrice}>₹{orderData.finalPrice} per delivery</Text>
              </View>
            </View>
          </View>

          {/* Delivery Address */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>Delivery Address</Text>
            {addresses.map((address, index) => (
              <TouchableOpacity
                key={address.id}
                style={[
                  dynamicStyles.addressCard,
                  selectedAddress === index && dynamicStyles.selectedCard
                ]}
                onPress={() => setSelectedAddress(index)}
              >
                <View style={dynamicStyles.radioButton}>
                  {selectedAddress === index && <View style={dynamicStyles.radioButtonInner} />}
                </View>
                <MapPin size={20} color={colors.textSecondary} />
                <View style={dynamicStyles.addressInfo}>
                  <View style={dynamicStyles.addressHeader}>
                    <Text style={dynamicStyles.addressLabel}>{address.label}</Text>
                    {address.isDefault && (
                      <View style={dynamicStyles.defaultBadge}>
                        <Text style={dynamicStyles.defaultBadgeText}>Default</Text>
                      </View>
                    )}
                  </View>
                  <Text style={dynamicStyles.addressText}>{address.address}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Payment Method */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>Payment Method</Text>
            {paymentMethods.map((method, index) => (
              <TouchableOpacity
                key={method.id}
                style={[
                  dynamicStyles.paymentCard,
                  selectedPayment === index && dynamicStyles.selectedCard,
                  !method.enabled && dynamicStyles.disabledCard
                ]}
                onPress={() => method.enabled && setSelectedPayment(index)}
                disabled={!method.enabled}
              >
                <View style={dynamicStyles.radioButton}>
                  {selectedPayment === index && <View style={dynamicStyles.radioButtonInner} />}
                </View>
                <Text style={dynamicStyles.paymentIcon}>{method.icon}</Text>
                <View style={dynamicStyles.paymentInfo}>
                  <Text style={dynamicStyles.paymentType}>{method.name}</Text>
                  <Text style={dynamicStyles.paymentDetails}>{method.description}</Text>
                </View>
                {method.id !== 'cod' && (
                  <View style={dynamicStyles.secureIcon}>
                    <Shield size={16} color={colors.success} />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Rewards & Coupons */}
          <View style={dynamicStyles.section}>
            <TouchableOpacity
              style={dynamicStyles.rewardsHeader}
              onPress={() => setShowRewards(!showRewards)}
            >
              <View style={dynamicStyles.rewardsHeaderLeft}>
                <Gift size={20} color={colors.accent} />
                <Text style={dynamicStyles.sectionTitle}>Rewards & Coupons</Text>
              </View>
              <View style={dynamicStyles.rewardsHeaderRight}>
                <Text style={dynamicStyles.pointsText}>{userPoints} points</Text>
                <ChevronRight size={16} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>
            
            {showRewards && (
              <View style={dynamicStyles.rewardsContainer}>
                {rewardOptions.map((reward, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      dynamicStyles.rewardCard,
                      appliedRewards === reward.discount && dynamicStyles.selectedCard,
                      userPoints < reward.points && dynamicStyles.disabledCard
                    ]}
                    onPress={() => {
                      if (userPoints >= reward.points) {
                        setAppliedRewards(appliedRewards === reward.discount ? 0 : reward.discount);
                      }
                    }}
                    disabled={userPoints < reward.points}
                  >
                    <View style={dynamicStyles.rewardInfo}>
                      <Text style={dynamicStyles.rewardLabel}>{reward.label}</Text>
                      <Text style={dynamicStyles.rewardPoints}>{reward.points} points</Text>
                    </View>
                    {appliedRewards === reward.discount && (
                      <Check size={20} color={colors.success} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Price Breakdown */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>Price Breakdown</Text>
            <View style={dynamicStyles.priceCard}>
              <View style={dynamicStyles.priceRow}>
                <Text style={dynamicStyles.priceLabel}>Subtotal ({orderData.deliveryCount} deliveries)</Text>
                <Text style={dynamicStyles.priceValue}>₹{pricing.subtotal}</Text>
              </View>
              {pricing.deliveryFee > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Delivery Fee</Text>
                  <Text style={dynamicStyles.priceValue}>₹{pricing.deliveryFee}</Text>
                </View>
              )}
              {orderData.discount > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Subscription Discount</Text>
                  <Text style={dynamicStyles.discountValue}>-₹{orderData.discount * orderData.deliveryCount}</Text>
                </View>
              )}
              {appliedRewards > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Rewards Applied</Text>
                  <Text style={dynamicStyles.discountValue}>-₹{appliedRewards}</Text>
                </View>
              )}
              <View style={[dynamicStyles.priceRow, dynamicStyles.totalRow]}>
                <Text style={dynamicStyles.totalLabel}>Total</Text>
                <Text style={dynamicStyles.totalValue}>₹{pricing.total}</Text>
              </View>
            </View>
          </View>

          {/* Security Notice */}
          <View style={dynamicStyles.securityNotice}>
            <Shield size={20} color={colors.success} />
            <Text style={dynamicStyles.securityText}>
              Your payment is secured with 256-bit SSL encryption
            </Text>
          </View>
        </ScrollView>

        {/* Place Order Button */}
        <View style={dynamicStyles.bottomContainer}>
          <TouchableOpacity 
            style={[
              dynamicStyles.placeOrderButton,
              (loading || processingPayment) && dynamicStyles.placeOrderButtonDisabled
            ]} 
            onPress={handlePlaceOrder}
            disabled={loading || processingPayment}
          >
            {processingPayment ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Truck size={20} color="#FFFFFF" />
            )}
            <Text style={dynamicStyles.placeOrderText}>
              {processingPayment ? 'Processing...' : `Place Order - ₹${pricing.total}`}
            </Text>
          </TouchableOpacity>
        </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  },
  placeholder: {
    width: 40,
  },
  section: {
    backgroundColor: colors.surface,
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  orderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.input,
    borderRadius: 12,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  orderInfo: {
    flex: 1,
    marginLeft: 16,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  orderDetails: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  orderPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
    marginTop: 4,
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  selectedCard: {
    borderColor: colors.primary,
    backgroundColor: isDarkMode ? colors.border : '#EBF8FF',
  },
  disabledCard: {
    opacity: 0.5,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  addressInfo: {
    flex: 1,
    marginLeft: 12,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  addressLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  defaultBadge: {
    backgroundColor: isDarkMode ? colors.border : '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  defaultBadgeText: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '600',
  },
  addressText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  paymentIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentType: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  paymentDetails: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  secureIcon: {
    marginLeft: 8,
  },
  rewardsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  rewardsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rewardsHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pointsText: {
    fontSize: 14,
    color: colors.accent,
    fontWeight: '600',
  },
  rewardsContainer: {
    gap: 12,
  },
  rewardCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rewardInfo: {
    flex: 1,
  },
  rewardLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  rewardPoints: {
    fontSize: 14,
    color: colors.accent,
    fontWeight: '500',
  },
  priceCard: {
    padding: 16,
    backgroundColor: colors.input,
    borderRadius: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  priceValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  discountValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.secondary,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginHorizontal: 20,
    marginTop: 12,
    backgroundColor: isDarkMode ? colors.border : '#D1FAE5',
    borderRadius: 12,
    gap: 8,
  },
  securityText: {
    fontSize: 14,
    color: colors.success,
    fontWeight: '500',
  },
  bottomContainer: {
    padding: 20,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  placeOrderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  placeOrderButtonDisabled: {
    opacity: 0.6,
  },
  placeOrderText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});