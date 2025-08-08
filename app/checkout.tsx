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
  Plus,
  Minus,
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/contexts/AuthContext';
import { paymentService, PaymentData } from '@/services/paymentService';
import { ordersService, Order, OrderItem } from '@/services/ordersService';
import { rewardsService } from '@/services/rewardsService';
import { useApp } from '@/contexts/AppContext';
import { useCart } from '@/contexts/CartContext';
import RazorpayCheckout from 'react-native-razorpay';
import { generateOrderNumber } from '../utils/generateOrderNumber';
// Remove the import for calculateSubscriptionPrice since we'll use the context method

// Razorpay types for web
declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function CheckoutScreen() {
  const { user, userProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const { items, getCartTotal, clearCart, getItemPricing } = useCart();
  const [selectedAddress, setSelectedAddress] = useState(0);
  const [selectedPayment, setSelectedPayment] = useState(0);
  const [appliedRewards, setAppliedRewards] = useState(0);
  const [showRewards, setShowRewards] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  const addresses = userProfile?.addresses || [];

  const paymentMethods = paymentService.getPaymentMethods();

  const userPoints = userProfile?.points || 0;
  const walletBalance = userProfile?.walletBalance || 0;
  
  const rewardOptions = [
    { points: 100, discount: 10, label: '₹10 off' },
    { points: 200, discount: 25, label: '₹25 off' },
    { points: 500, discount: 75, label: '₹75 off' },
  ];

  const [useWalletBalance, setUseWalletBalance] = useState(false);
  const [walletAmount, setWalletAmount] = useState(0);
  
  // GST and delivery calculations
  const GST_RATE = 0.05; // 5% GST for milk products
  const DELIVERY_FEE = 30; // Base delivery fee
  const FREE_DELIVERY_THRESHOLD = 500; // Free delivery above ₹500
  const DELIVERY_DISCOUNT_THRESHOLD = 300; // Delivery discount above ₹300
  const DELIVERY_DISCOUNT_RATE = 0.50; // 50% off delivery fee above ₹300

  useEffect(() => {
    // Load Razorpay script
    loadRazorpayScript();
  }, []);

  // Update wallet amount when rewards change
  useEffect(() => {
    if (useWalletBalance) {
      const pricing = calculateTotal();
      const maxAmount = Math.min(walletBalance, pricing.subtotal + pricing.totalGst + pricing.deliveryFeeAfterDiscount - appliedRewards);
      if (walletAmount > maxAmount) {
        setWalletAmount(Math.max(0, maxAmount));
      }
    }
  }, [appliedRewards, useWalletBalance]);

  // Razorpay script loader for React Native (no-op)
  const loadRazorpayScript = () => {
    // In React Native, Razorpay SDK should be linked natively, so just resolve true
    return Promise.resolve(true);
  };

  const calculateTotal = () => {
    const subtotal = getCartTotal();
    
    // Calculate delivery fee with discounts
    let deliveryFee = 0;
    let deliveryDiscount = 0;
    let deliveryFeeAfterDiscount = 0;
    
    if (!items.some(item => item.orderType === 'subscribe')) {
      if (subtotal >= FREE_DELIVERY_THRESHOLD) {
        deliveryFee = 0;
        deliveryDiscount = 0;
        deliveryFeeAfterDiscount = 0;
      } else if (subtotal >= DELIVERY_DISCOUNT_THRESHOLD) {
        deliveryFee = DELIVERY_FEE;
        deliveryDiscount = deliveryFee * DELIVERY_DISCOUNT_RATE;
        deliveryFeeAfterDiscount = deliveryFee - deliveryDiscount;
      } else {
        deliveryFee = DELIVERY_FEE;
        deliveryDiscount = 0;
        deliveryFeeAfterDiscount = deliveryFee;
      }
    }
    
    // Calculate GST (5% on subtotal + delivery fee)
    const gstOnSubtotal = subtotal * GST_RATE;
    const gstOnDelivery = deliveryFeeAfterDiscount * GST_RATE;
    const totalGst = gstOnSubtotal + gstOnDelivery;
    
    // Calculate discounts
    const rewardDiscount = appliedRewards;
    const walletDiscount = useWalletBalance ? Math.min(walletAmount, subtotal + totalGst + deliveryFeeAfterDiscount - rewardDiscount) : 0;
    
    // Calculate final total
    const total = subtotal + totalGst + deliveryFeeAfterDiscount - rewardDiscount - walletDiscount;
    
    return { 
      subtotal, 
      gstOnSubtotal,
      gstOnDelivery,
      totalGst,
      deliveryFee,
      deliveryDiscount,
      deliveryFeeAfterDiscount,
      rewardDiscount, 
      walletDiscount, 
      total,
      freeDeliveryEligible: subtotal >= FREE_DELIVERY_THRESHOLD,
      deliveryDiscountEligible: subtotal >= DELIVERY_DISCOUNT_THRESHOLD && subtotal < FREE_DELIVERY_THRESHOLD
    };
  };

  const createOrderItems = (): OrderItem[] => {
    return items.map(item => ({
      productId: item.product.id,
      name: item.product.name,
      image: item.product.image || '',
      quantity: item.quantity,
      volume: item.volume,
      price: getItemPricing(item).finalPrice,
    }));
  };

  const handleRazorpayPayment = async (total: number, orderId?: string) => {
    if (!user || !userProfile) {
      Alert.alert('Error', 'User information not available');
      return;
    }

    try {
      setProcessingPayment(true);

      // Always create the order object here
      const orderItems = createOrderItems();
      const frequencyValue = items.find(item => item.frequency)?.frequency as 'weekly' | 'monthly' | '6-month' | undefined;
      const pricing = calculateTotal();
      const newOrder: Omit<Order, 'id'> = {
        userId: user.uid,
        items: orderItems,
        total,
        status: 'pending',
        orderType: items.some(item => item.orderType === 'subscribe') ? 'subscription' : 'one-time',
        ...(frequencyValue ? { frequency: frequencyValue } : {}),
        deliveryDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        deliveryTime: '6:00 AM',
        deliveryType: 'morning',
        address: addresses[selectedAddress].address,
        paymentMethod: paymentMethods[selectedPayment].name,
        orderTime: new Date(),
        gstOnSubtotal: pricing.gstOnSubtotal,
        gstOnDelivery: pricing.gstOnDelivery,
        totalGst: pricing.totalGst,
        deliveryFee: pricing.deliveryFee,
        deliveryDiscount: pricing.deliveryDiscount,
        deliveryFeeAfterDiscount: pricing.deliveryFeeAfterDiscount,
        subtotal: pricing.subtotal,
        trackingSteps: [
          { title: 'Order Placed', completed: true, time: new Date().toLocaleTimeString() },
          { title: 'Order Confirmed', completed: false, time: '' },
          { title: 'Preparing', completed: false, time: '' },
          { title: 'Out for Delivery', completed: false, time: '' },
          { title: 'Delivered', completed: false, time: '' },
        ],
      };

      // Generate a meaningful order number with delivery type and user initials
      const deliveryType = 'morning'; // or get from newOrder.deliveryType if dynamic
      const userInitials = userProfile?.name ? userProfile.name.slice(0, 2).toUpperCase() : '';
      const simpleOrderNumber = generateOrderNumber(deliveryType, userInitials);
      // Create the order document in Firestore with this order number before payment
      await ordersService.createOrderWithId(simpleOrderNumber, newOrder);

      // Use Razorpay React Native SDK in test mode (no order_id)
      const options = {
        description: `Order for ${items.length} item${items.length > 1 ? 's' : ''}`,
        image: 'https://your-logo-url.com/logo.png',
        currency: 'INR',
        key: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_1234567890', // fallback for dev
        amount: total * 100, // in paise
        name: 'Bolt Express',
        prefill: {
          name: userProfile.name,
          email: userProfile.email,
          contact: userProfile.phone || '',
        },
        theme: { color: '#2563EB' },
        notes: {
          address: newOrder.address,
          orderNumber: simpleOrderNumber,
        },
      };

      RazorpayCheckout.open(options)
        .then(async (data) => {
          // Payment Success
          const success = await paymentService.processPayment(
            user.uid,
            simpleOrderNumber,
            total,
            'razorpay',
            {
              razorpay_payment_id: data.razorpay_payment_id,
              razorpay_order_id: data.razorpay_order_id,
              razorpay_signature: data.razorpay_signature,
            }
          );
          if (success) {
            clearCart();
            Alert.alert(
              'Payment Successful!',
              `Your order (${simpleOrderNumber}) has been placed successfully.`,
              [{ text: 'View Order', onPress: () => router.push('/(tabs)/orders') }]
            );
          } else {
            Alert.alert('Payment Failed', 'Payment processing failed. Please try again.');
          }
        })
        .catch(async (error) => {
          // Improved error handling
          console.error('Razorpay payment error:', error);
          let message = 'Your payment was cancelled.';
          if (error && error.description) {
            if (error.description.toLowerCase().includes('cancel')) {
              message = 'You cancelled the payment.';
            } else {
              message = error.description;
            }
          } else if (error && error.error && error.error.description) {
            message = error.error.description;
          }
          await paymentService.handlePaymentFailure(simpleOrderNumber, message);
          Alert.alert('Payment Cancelled', message);
        })
        .finally(() => {
          setProcessingPayment(false);
        });
    } catch (error) {
      console.error('Payment initiation error:', error);
      Alert.alert('Payment Error', 'Failed to initiate payment. Please try again.');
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

    try {
      setProcessingPayment(true);

      // Create order in our system first
      const orderItems = createOrderItems();
      const frequencyValue = items.find(item => item.frequency)?.frequency as 'weekly' | 'monthly' | '6-month' | undefined;
      const newOrder: Omit<Order, 'id'> = {
        userId: user.uid,
        items: orderItems,
        total: pricing.total,
        status: 'pending',
        orderType: items.some(item => item.orderType === 'subscribe') ? 'subscription' : 'one-time',
        // Only include frequency if defined
        ...(frequencyValue ? { frequency: frequencyValue } : {}),
        deliveryDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        deliveryTime: '6:00 AM',
        deliveryType: 'morning',
        address: addresses[selectedAddress].address,
        paymentMethod: selectedPaymentMethod.name,
        orderTime: new Date(),
        gstOnSubtotal: pricing.gstOnSubtotal,
        gstOnDelivery: pricing.gstOnDelivery,
        totalGst: pricing.totalGst,
        deliveryFee: pricing.deliveryFee,
        deliveryDiscount: pricing.deliveryDiscount,
        deliveryFeeAfterDiscount: pricing.deliveryFeeAfterDiscount,
        subtotal: pricing.subtotal,
        trackingSteps: [
          { title: 'Order Placed', completed: true, time: new Date().toLocaleTimeString() },
          { title: 'Order Confirmed', completed: false, time: '' },
          { title: 'Preparing', completed: false, time: '' },
          { title: 'Out for Delivery', completed: false, time: '' },
          { title: 'Delivered', completed: false, time: '' },
        ],
      };

      const orderId = await ordersService.createOrder(newOrder);

      // Process payment based on method
      if (selectedPaymentMethod.id === 'cod') {
        const success = await paymentService.processPayment(
          user.uid,
          orderId,
          pricing.total,
          'cod'
        );

        if (success) {
          clearCart();
          Alert.alert(
            'Order Placed!',
            'Your Cash on Delivery order has been placed successfully.',
            [{ text: 'View Order', onPress: () => router.push('/(tabs)/orders') }]
          );
        } else {
          Alert.alert('Order Failed', 'Failed to place order. Please try again.');
        }
      } else {
        // For online payments, proceed with Razorpay
        await handleRazorpayPayment(pricing.total, orderId);
      }
    } catch (error) {
      console.error('Order placement error:', error);
      Alert.alert('Order Failed', 'Failed to place order. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleWalletToggle = () => {
    if (!useWalletBalance) {
      setUseWalletBalance(true);
      const pricing = calculateTotal();
      const maxAmount = Math.min(walletBalance, pricing.subtotal + pricing.totalGst + pricing.deliveryFeeAfterDiscount - appliedRewards);
      setWalletAmount(Math.max(0, maxAmount));
    } else {
      setUseWalletBalance(false);
      setWalletAmount(0);
    }
  };

  const handleWalletAmountChange = (amount: number) => {
    const pricing = calculateTotal();
    const maxAmount = Math.min(walletBalance, pricing.subtotal + pricing.totalGst + pricing.deliveryFeeAfterDiscount - appliedRewards);
    const newAmount = Math.max(0, Math.min(amount, maxAmount));
    setWalletAmount(newAmount);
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
            <Text style={dynamicStyles.sectionTitle}>Your Order ({items.length} items)</Text>
            
            {/* Delivery Banner */}
            {!pricing.freeDeliveryEligible && pricing.subtotal > 0 && (
              <View style={dynamicStyles.freeDeliveryBanner}>
                <Text style={dynamicStyles.freeDeliveryText}>
                  {!pricing.deliveryDiscountEligible && pricing.subtotal < DELIVERY_DISCOUNT_THRESHOLD ? (
                    `Add ₹${(DELIVERY_DISCOUNT_THRESHOLD - pricing.subtotal).toFixed(0)} more for 50% off delivery!`
                  ) : !pricing.freeDeliveryEligible ? (
                    `Add ₹${(FREE_DELIVERY_THRESHOLD - pricing.subtotal).toFixed(0)} more for FREE delivery!`
                  ) : (
                    'FREE delivery eligible!'
                  )}
                </Text>
              </View>
            )}
            
            {items.map((item, index) => (
              <View key={item.id} style={[dynamicStyles.orderCard, index > 0 && dynamicStyles.orderCardMargin]}>
                <Image source={{ uri: item.product.image }} style={dynamicStyles.productImage} />
                <View style={dynamicStyles.orderInfo}>
                  <Text style={dynamicStyles.productName}>{item.product.name}</Text>
                  <Text style={dynamicStyles.orderDetails}>
                    {item.orderType === 'subscribe' ? 'Subscription' : 'One-time'} • {item.volume}
                  </Text>
                  {item.orderType === 'subscribe' && item.frequency ? (
                    <Text style={dynamicStyles.orderDetails}>
                      {item.frequency} • {item.selectedDays?.length ? item.selectedDays.length : 0} days selected
                    </Text>
                  ) : null}
                  <Text style={dynamicStyles.orderDetails}>
                    {item.volume} × {item.quantity} • {getItemPricing(item).deliveries} deliveries
                  </Text>
                  
                  {/* Enhanced Price Display */}
                  {(() => {
                    const itemPricing = getItemPricing(item);
                    return (
                      <View style={dynamicStyles.orderPriceContainer}>
                        {itemPricing.discountPercent > 0 ? (
                          <>
                            <Text style={dynamicStyles.originalOrderPrice}>₹{itemPricing.totalPrice.toFixed(0)}</Text>
                            <Text style={dynamicStyles.finalOrderPrice}>₹{itemPricing.finalPrice.toFixed(0)}</Text>
                            <Text style={dynamicStyles.orderSavingsText}>Save ₹{itemPricing.savings.toFixed(0)}</Text>
                          </>
                        ) : (
                          <Text style={dynamicStyles.finalOrderPrice}>₹{itemPricing.finalPrice.toFixed(0)}</Text>
                        )}
                      </View>
                    );
                  })()}
                </View>
              </View>
            ))}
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
                  selectedPayment === index && dynamicStyles.selectedCard
                ]}
                onPress={() => setSelectedPayment(index)}
              >
                <View style={dynamicStyles.radioButton}>
                  {selectedPayment === index && <View style={dynamicStyles.radioButtonInner} />}
                </View>
                <Text style={dynamicStyles.paymentIcon}>{method.icon}</Text>
                <View style={dynamicStyles.paymentInfo}>
                  <Text style={dynamicStyles.paymentType}>{method.name}</Text>
                  <Text style={dynamicStyles.paymentDetails}>{method.description}</Text>
                </View>
                {method.id === 'online' && (
                  <View style={dynamicStyles.secureIcon}>
                    <Shield size={16} color={colors.success} />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Rewards & Wallet */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>Rewards & Wallet</Text>
            
            {/* Wallet Balance */}
            <View style={dynamicStyles.walletSection}>
              <View style={dynamicStyles.walletHeader}>
                <View style={dynamicStyles.walletInfo}>
                  <Text style={dynamicStyles.walletLabel}>Wallet Balance</Text>
                  <Text style={dynamicStyles.walletAmount}>₹{walletBalance.toFixed(0)}</Text>
                </View>
                <TouchableOpacity
                  style={[
                    dynamicStyles.walletToggle,
                    useWalletBalance && dynamicStyles.walletToggleActive
                  ]}
                  onPress={handleWalletToggle}
                >
                  <Text style={[
                    dynamicStyles.walletToggleText,
                    useWalletBalance && dynamicStyles.walletToggleTextActive
                  ]}>
                    {useWalletBalance ? 'Using' : 'Use'}
                  </Text>
                </TouchableOpacity>
              </View>
              
              {useWalletBalance && walletBalance > 0 && (
                <View style={dynamicStyles.walletAmountSection}>
                  <Text style={dynamicStyles.walletAmountLabel}>Amount to use:</Text>
                  <View style={dynamicStyles.walletAmountInput}>
                    <Text style={dynamicStyles.walletAmountSymbol}>₹</Text>
                    <Text style={dynamicStyles.walletAmountValue}>
                      {walletAmount.toFixed(0)}
                    </Text>
                  </View>
                  <View style={dynamicStyles.walletAmountButtons}>
                    <TouchableOpacity
                      style={dynamicStyles.walletAmountButton}
                      onPress={() => handleWalletAmountChange(walletAmount - 10)}
                    >
                      <Text style={dynamicStyles.walletAmountButtonText}>-10</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={dynamicStyles.walletAmountButton}
                      onPress={() => handleWalletAmountChange(walletAmount + 10)}
                    >
                      <Text style={dynamicStyles.walletAmountButtonText}>+10</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={dynamicStyles.walletAmountButton}
                      onPress={() => handleWalletAmountChange(calculateTotal().subtotal)}
                    >
                      <Text style={dynamicStyles.walletAmountButtonText}>Max</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* Rewards Points */}
            <TouchableOpacity
              style={dynamicStyles.rewardsHeader}
              onPress={() => setShowRewards(!showRewards)}
            >
              <View style={dynamicStyles.rewardsHeaderLeft}>
                <Gift size={20} color={colors.accent} />
                <Text style={dynamicStyles.rewardsTitle}>Rewards Points</Text>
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
                <Text style={dynamicStyles.priceLabel}>Subtotal ({items.length} items)</Text>
                <Text style={dynamicStyles.priceValue}>₹{pricing.subtotal.toFixed(0)}</Text>
              </View>
              
              {/* GST on Subtotal */}
              <View style={dynamicStyles.priceRow}>
                <Text style={dynamicStyles.priceLabel}>GST on Products (5%)</Text>
                <Text style={dynamicStyles.priceValue}>₹{pricing.gstOnSubtotal.toFixed(0)}</Text>
              </View>
              
              {/* Delivery Fee */}
              {pricing.deliveryFee > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Base Delivery Fee</Text>
                  <Text style={dynamicStyles.priceValue}>₹{pricing.deliveryFee}</Text>
                </View>
              )}
              
              {/* Delivery Discount */}
              {pricing.deliveryDiscount > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Delivery Discount</Text>
                  <Text style={dynamicStyles.discountValue}>-₹{pricing.deliveryDiscount.toFixed(0)}</Text>
                </View>
              )}
              
              {/* Final Delivery Fee */}
              {pricing.deliveryFeeAfterDiscount > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Final Delivery Fee</Text>
                  <Text style={dynamicStyles.priceValue}>₹{pricing.deliveryFeeAfterDiscount}</Text>
                </View>
              )}
              {pricing.deliveryFeeAfterDiscount === 0 && pricing.deliveryFee > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Delivery Fee</Text>
                  <Text style={[dynamicStyles.priceValue, { color: colors.success }]}>FREE</Text>
                </View>
              )}
              
              {/* GST on Delivery */}
              {pricing.gstOnDelivery > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>GST on Delivery (5%)</Text>
                  <Text style={dynamicStyles.priceValue}>₹{pricing.gstOnDelivery.toFixed(0)}</Text>
                </View>
              )}
              
              {/* Subscription Discount */}
              {items.some(item => item.pricing.discount > 0) && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Subscription Discount</Text>
                  <Text style={dynamicStyles.discountValue}>
                    -₹{items.reduce((total, item) => total + item.pricing.discountAmount, 0).toFixed(0)}
                  </Text>
                </View>
              )}
              
              {/* Rewards Applied */}
              {appliedRewards > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Rewards Applied</Text>
                  <Text style={dynamicStyles.discountValue}>-₹{appliedRewards}</Text>
                </View>
              )}
              
              {/* Wallet Balance Used */}
              {pricing.walletDiscount > 0 && (
                <View style={dynamicStyles.priceRow}>
                  <Text style={dynamicStyles.priceLabel}>Wallet Balance Used</Text>
                  <Text style={dynamicStyles.discountValue}>-₹{pricing.walletDiscount.toFixed(0)}</Text>
                </View>
              )}
              
              <View style={[dynamicStyles.priceRow, dynamicStyles.totalRow]}>
                <Text style={dynamicStyles.totalLabel}>Total Amount</Text>
                <Text style={dynamicStyles.totalValue}>₹{pricing.total.toFixed(0)}</Text>
              </View>
              
              {/* Tax Information */}
              <View style={dynamicStyles.taxInfo}>
                <Text style={dynamicStyles.taxInfoText}>
                  * Includes ₹{pricing.totalGst.toFixed(0)} GST (5% on products + delivery)
                </Text>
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
              {processingPayment ? 'Processing...' : `Place Order - ₹${pricing.total.toFixed(0)}`}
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
    paddingTop: 20,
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
  orderCardMargin: {
    marginTop: 12,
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
  freeDeliveryBanner: {
    backgroundColor: isDarkMode ? colors.border : '#EBF8FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  freeDeliveryText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    textAlign: 'center',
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
  rewardsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  walletSection: {
    marginBottom: 20,
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.input,
    borderRadius: 12,
    marginBottom: 12,
  },
  walletInfo: {
    flex: 1,
  },
  walletLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  walletAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
  },
  walletToggle: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.border,
    borderRadius: 20,
  },
  walletToggleActive: {
    backgroundColor: colors.primary,
  },
  walletToggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  walletToggleTextActive: {
    color: '#FFFFFF',
  },
  walletAmountSection: {
    padding: 16,
    backgroundColor: colors.input,
    borderRadius: 12,
  },
  walletAmountLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  walletAmountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  walletAmountSymbol: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginRight: 4,
  },
  walletAmountValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
    flex: 1,
  },
  walletAmountButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  walletAmountButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.primary,
    borderRadius: 8,
    alignItems: 'center',
  },
  walletAmountButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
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
  taxInfo: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  taxInfoText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic',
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
  orderPriceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
  },
  originalOrderPrice: {
    fontSize: 14,
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
    marginRight: 8,
  },
  finalOrderPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
  },
  orderSavingsText: {
    fontSize: 14,
    color: colors.success,
    fontWeight: '600',
    marginLeft: 8,
  },
});