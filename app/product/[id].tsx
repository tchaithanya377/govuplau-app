import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  ActivityIndicator,
  Alert,
  Dimensions,
  Share,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import {
  ArrowLeft,
  Star,
  Plus,
  Minus,
  ShoppingCart,
  Calendar,
  Clock,
  Shield,
  Truck,
  Heart,
  Share2,
  CreditCard,
  Zap,
  Gift,
  CheckCircle,
  AlertCircle,
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { productsService, Product } from '@/services/productsService';
import { paymentService, PaymentData } from '@/services/paymentService';
import { ordersService, Order, OrderItem } from '@/services/ordersService';
import { rewardsService } from '@/services/rewardsService';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { useCart, CartItem } from '@/contexts/CartContext';
import { generateOrderNumber } from '../../utils/generateOrderNumber';
import { calculateSubscriptionPrice } from '../../utils/calculateSubscriptionPrice';

const { width } = Dimensions.get('window');

// Razorpay types for web
declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const { user, userProfile } = useAuth();
  const { colors, isDarkMode } = useApp();
  const { addToCart, isInCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  
  // Order configuration
  const [orderType, setOrderType] = useState<'one-time' | 'subscribe'>('one-time');
  const [frequency, setFrequency] = useState<'weekly' | 'monthly' | '6-month'>('weekly');
  const [volume, setVolume] = useState('1L');
  const [quantity, setQuantity] = useState(1);
  const [selectedDays, setSelectedDays] = useState<string[]>(['Monday', 'Wednesday', 'Friday']);

  const getDeliveryCount = () => {
    if (orderType === 'one-time') return 1;
    
    switch (frequency) {
      case 'weekly':
        return selectedDays.length * 4; // 4 weeks
      case 'monthly':
        return 30; // 30 days
      case '6-month':
        return 180; // 6 months daily
      default:
        return 1;
    }
  };

  const volumeOptions = ['500ml', '1L', '2L'];
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const fullWeekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  useEffect(() => {
    loadProduct();
    loadRazorpayScript();
  }, [id]);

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

  const loadProduct = async () => {
    try {
      setLoading(true);
      if (typeof id === 'string') {
        const productData = await productsService.getProductById(id);
        if (productData) {
          setProduct(productData);
          const defaultVolume = `${productData.weight}${productData.unit === 'Litre' ? 'L' : productData.unit}`;
          if (volumeOptions.includes(defaultVolume)) {
            setVolume(defaultVolume);
          }
        } else {
          Alert.alert('Error', 'Product not found');
          router.back();
        }
      }
    } catch (error) {
      console.error('Error loading product:', error);
      Alert.alert('Error', 'Failed to load product details');
    } finally {
      setLoading(false);
    }
  };

  // Remove the old calculatePrice function and replace with a call to the utility
  const getPricing = () => {
    if (!product) return { pricePerUnit: 0, basePrice: 0, deliveries: 1, totalPrice: 0, discountPercent: 0, discountAmount: 0, finalPrice: 0, savings: 0 };
    return calculateSubscriptionPrice({
      productPrice: product.price,
      productWeight: product.weight,
      volume,
      quantity,
      orderType,
      frequency: orderType === 'subscribe' ? frequency : undefined,
      selectedDays: frequency === 'weekly' ? selectedDays : [],
    });
  };

  const getFrequencyTotalPrice = (freq: string) => {
    if (!product) return 0;
    
    // Base calculation
    const pricePerLitre = product.price / (product.weight || 1);
    let volumeInLitres = 1;
    if (volume === '500ml') volumeInLitres = 0.5;
    else if (volume === '1L') volumeInLitres = 1;
    else if (volume === '2L') volumeInLitres = 2;
    
    const pricePerUnit = pricePerLitre * volumeInLitres;
    const basePrice = pricePerUnit * quantity;
    
    let deliveries = 1;
    let discount = 0;
    
    switch (freq) {
      case 'weekly':
        deliveries = selectedDays.length * 4;
        discount = 0.05; // 5% off
        break;
      case 'monthly':
        deliveries = 30;
        discount = 0.10; // 10% off
        break;
      case '6-month':
        deliveries = 180;
        discount = 0.15; // 15% off
        break;
    }
    
    const totalPrice = basePrice * deliveries;
    const discountAmount = totalPrice * discount;
    return totalPrice - discountAmount;
  };

  const getFrequencyBasePrice = (freq: string) => {
    if (!product) return 0;
    
    const pricePerLitre = product.price / (product.weight || 1);
    let volumeInLitres = 1;
    if (volume === '500ml') volumeInLitres = 0.5;
    else if (volume === '1L') volumeInLitres = 1;
    else if (volume === '2L') volumeInLitres = 2;
    
    const pricePerUnit = pricePerLitre * volumeInLitres;
    const basePrice = pricePerUnit * quantity;
    
    let deliveries = 1;
    switch (freq) {
      case 'weekly':
        deliveries = selectedDays.length * 4;
        break;
      case 'monthly':
        deliveries = 30;
        break;
      case '6-month':
        deliveries = 180;
        break;
    }
    
    return basePrice * deliveries;
  };

  const handleDayToggle = (day: string, index: number) => {
    const fullDay = fullWeekDays[index];
    setSelectedDays(prev => {
      if (prev.includes(fullDay)) {
        if (prev.length === 1) return prev; // Keep at least one day
        return prev.filter(d => d !== fullDay);
      } else {
        return [...prev, fullDay];
      }
    });
  };

  const handleAddToCart = async () => {
    if (!product) return;

    const cartItem: CartItem = {
      id: `${product.id}-${orderType}-${frequency || 'one-time'}-${volume}`,
      product,
      orderType,
      frequency: orderType === 'subscribe' ? frequency : undefined,
      volume,
      quantity,
      selectedDays: (frequency === 'weekly' && selectedDays && selectedDays.length > 0) ? selectedDays : undefined,
    };
    
    try {
      await productsService.updateSales(product.id, quantity);
      addToCart(cartItem);
      Alert.alert('Added to Cart!', 'Product has been added to your cart.', [
        { text: 'Continue Shopping', style: 'cancel' },
        { text: 'View Cart', onPress: () => router.push('/cart') }
      ]);
    } catch (error) {
      console.error('Error updating sales:', error);
      Alert.alert('Error', 'Failed to add product to cart. Please try again.');
    }
  };

  const handleBuyNow = async () => {
    if (!user || !userProfile) {
      Alert.alert('Login Required', 'Please login to continue with your purchase');
      return;
    }

    if (!product) return;

    // Check if user has a delivery address
    if (!userProfile.addresses || userProfile.addresses.length === 0) {
      Alert.alert(
        'Delivery Address Required', 
        'Please add a delivery address in your profile before placing an order.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Add Address', onPress: () => router.push('/profile/addresses') }
        ]
      );
      return;
    }

    // Check if product is in stock
    if (product.stock === 0) {
      Alert.alert('Out of Stock', 'This product is currently out of stock. Please try again later.');
      return;
    }

    // Check if requested quantity is available
    if (quantity > product.stock) {
      Alert.alert('Insufficient Stock', `Only ${product.stock} units available. Please reduce quantity.`);
      return;
    }

    const pricing = getPricing();
    const total = pricing.finalPrice;

    try {
      setProcessingPayment(true);

      // Always create the order object here
      const orderItems: OrderItem[] = [{
        productId: product.id,
        name: product.name,
        image: product.image,
        quantity: quantity,
        volume: volume,
        price: pricing.pricePerUnit,
      }];

      const newOrder: Omit<Order, 'id'> = {
        userId: user.uid,
        items: orderItems,
        total,
        status: 'confirmed',
        orderType: orderType as 'one-time' | 'subscription',
        ...(orderType === 'subscribe' && { frequency }),
        deliveryDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        deliveryTime: '6:00 AM',
        deliveryType: 'morning',
        address: userProfile.addresses[0].address,
        paymentMethod: 'Online Payment',
        orderTime: new Date(),
        trackingSteps: [
          { title: 'Order Placed', completed: true, time: new Date().toLocaleTimeString() },
          { title: 'Order Confirmed', completed: false, time: '' },
          { title: 'Preparing', completed: false, time: '' },
          { title: 'Out for Delivery', completed: false, time: '' },
          { title: 'Delivered', completed: false, time: '' },
        ],
      };

      // Generate a meaningful order number with delivery type and user initials
      const deliveryType = newOrder.deliveryType || 'morning';
      const userInitials = userProfile?.name ? userProfile.name.slice(0, 2).toUpperCase() : '';
      const simpleOrderNumber = generateOrderNumber(deliveryType, userInitials);
      // Create the order document in Firestore with this order number before payment
      await ordersService.createOrderWithId(simpleOrderNumber, newOrder);

      // Configure Razorpay options for test mode (no order_id)
      const options = {
        key: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_1234567890', // Use test key
        amount: total * 100, // Amount in paise
        currency: 'INR',
        name: 'Bolt Express',
        description: `${product.name} - ${orderType === 'subscribe' ? 'Subscription' : 'One-time'} Order`,
        prefill: {
          name: userProfile.name,
          email: userProfile.email,
          contact: userProfile.phone || '',
        },
        notes: {
          address: newOrder.address,
          orderNumber: simpleOrderNumber,
          productName: product.name,
          orderType: orderType,
        },
        theme: {
          color: '#2563EB',
        },
        modal: {
          ondismiss: async () => {
            await paymentService.handlePaymentFailure(simpleOrderNumber, 'Payment cancelled by user');
            Alert.alert('Payment Cancelled', 'Your payment was cancelled.');
          },
        },
        handler: async (response) => {
          try {
            // Verify payment (client-side only)
            const isVerified = await paymentService.verifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (isVerified) {
              // Process successful payment
              await paymentService.processSuccessfulPayment(
                user.uid,
                simpleOrderNumber,
                response,
                total
              );

              Alert.alert(
                'Payment Successful!',
                `Your order (${simpleOrderNumber}) has been placed successfully.`,
                [{ text: 'View Order', onPress: () => router.push('/(tabs)/orders') }]
              );
            } else {
              throw new Error('Payment verification failed');
            }
          } catch (error) {
            console.error('Payment processing error:', error);
            await paymentService.handlePaymentFailure(simpleOrderNumber, 'Payment verification failed');
            Alert.alert('Payment Failed', 'There was an issue processing your payment. Please try again.');
          }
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
      // Improved error handling for Razorpay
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
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleShare = async () => {
    if (!product) return;
    
    try {
      await Share.share({
        message: `Check out this amazing ${product.name} from Govupalu! ${product.description}`,
        title: product.name,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleNotifyMe = () => {
    Alert.alert(
      'Notify Me',
      'We\'ll notify you when this product is back in stock!',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Notify Me', 
          onPress: () => {
            Alert.alert('Success', 'You\'ll be notified when the product is back in stock!');
          }
        }
      ]
    );
  };

  const handleSubscriptionInfo = () => {
    Alert.alert(
      'Subscription Information',
      `• Weekly: 5% off, choose your delivery days\n• Monthly: 10% off, daily delivery for 30 days\n• 6 Months: 15% off, daily delivery for 180 days\n• Cancel anytime from your profile\n• Pause deliveries when needed\n• Free delivery on all subscriptions`,
      [{ text: 'Got it!', style: 'default' }]
    );
  };

  const toggleFavorite = () => {
    setIsFavorite(!isFavorite);
    // Here you would typically save to user's favorites in the database
  };

  const getStockStatus = () => {
    if (!product) return { text: 'Unknown', color: '#6B7280' };
    if (product.stock === 0) return { text: 'Out of Stock', color: '#EF4444' };
    if (product.stock < 10) return { text: 'Low Stock', color: '#F59E0B' };
    return { text: 'In Stock', color: '#059669' };
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.loadingText}>Loading product...</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Product not found</Text>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Text style={styles.backButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const pricing = getPricing();
  const stockStatus = getStockStatus();

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.headerBackButton}>
            <ArrowLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Product Details</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={toggleFavorite} style={styles.headerActionButton}>
              <Heart size={20} color={isFavorite ? "#EF4444" : "#6B7280"} fill={isFavorite ? "#EF4444" : "none"} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleShare} style={styles.headerActionButton}>
              <Share2 size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
          {/* Product Image */}
          <View style={styles.imageContainer}>
            <Image source={{ uri: product.image }} style={styles.productImage} />
            <View style={[styles.stockBadge, { backgroundColor: stockStatus.color }]}>
              <Text style={styles.stockText}>{stockStatus.text}</Text>
            </View>
            {pricing.discountPercent > 0 && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountBadgeText}>{pricing.discountPercent}% OFF</Text>
              </View>
            )}
          </View>

          {/* Product Info */}
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.productCategory}>{product.category}</Text>
            
            {/* Rating */}
            <View style={styles.ratingContainer}>
              <Star size={16} color="#F59E0B" fill="#F59E0B" />
              <Text style={styles.ratingText}>
                {product.rating > 0 ? product.rating.toFixed(1) : 'New'}
              </Text>
              <Text style={styles.reviewsText}>
                ({product.reviews} reviews)
              </Text>
            </View>

            <Text style={styles.description}>{product.description}</Text>

            {/* Quick Price Display */}
            <View style={styles.quickPriceContainer}>
              <View style={styles.priceInfo}>
                <Text style={styles.priceLabel}>Price per {volume}</Text>
                <Text style={styles.priceValue}>₹{pricing.pricePerUnit.toFixed(0)}</Text>
              </View>
              {pricing.discountPercent > 0 && (
                <View style={styles.savingsInfo}>
                  <Gift size={16} color="#059669" />
                  <Text style={styles.savingsText}>Save ₹{pricing.savings.toFixed(0)}</Text>
                </View>
              )}
            </View>

            {/* Enhanced Price Breakdown for Subscriptions */}
            {orderType === 'subscribe' && pricing.discountPercent > 0 && (
              <View style={styles.subscriptionPricingCard}>
                <Text style={styles.subscriptionPricingTitle}>Subscription Savings</Text>
                <View style={styles.pricingBreakdown}>
                  <View style={styles.pricingRow}>
                    <Text style={styles.pricingLabel}>Original Price ({pricing.deliveries} deliveries)</Text>
                    <Text style={styles.originalPrice}>₹{pricing.totalPrice.toFixed(0)}</Text>
                  </View>
                  <View style={styles.pricingRow}>
                    <Text style={styles.pricingLabel}>Discount ({pricing.discountPercent}%)</Text>
                    <Text style={styles.discountText}>-₹{pricing.discountAmount.toFixed(0)}</Text>
                  </View>
                  <View style={[styles.pricingRow, styles.finalPriceRow]}>
                    <Text style={styles.finalPriceLabel}>Final Price</Text>
                    <Text style={styles.finalPriceValue}>₹{pricing.finalPrice.toFixed(0)}</Text>
                  </View>
                  <View style={styles.pricingRow}>
                    <Text style={styles.pricingLabel}>Per Delivery</Text>
                    <Text style={styles.perDeliveryPrice}>₹{(pricing.finalPrice / pricing.deliveries).toFixed(0)}</Text>
                  </View>
                </View>
                <View style={styles.savingsHighlight}>
                  <Text style={styles.savingsHighlightText}>
                    🎉 You save ₹{pricing.savings.toFixed(0)} with this subscription!
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Order Configuration */}
          <View style={styles.configSection}>
            {/* Order Type */}
            <View style={styles.configGroup}>
              <Text style={styles.configTitle}>How would you like to order?</Text>
              <View style={styles.orderTypeContainer}>
                <TouchableOpacity
                  style={[styles.orderTypeCard, orderType === 'one-time' && styles.orderTypeCardActive]}
                  onPress={() => setOrderType('one-time')}
                >
                  <Text style={styles.orderTypeIcon}>🛒</Text>
                  <Text style={[styles.orderTypeLabel, orderType === 'one-time' && styles.orderTypeLabelActive]}>
                    One-Time
                  </Text>
                  <Text style={styles.orderTypeDescription}>Order once</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.orderTypeCard, orderType === 'subscribe' && styles.orderTypeCardActive]}
                  onPress={() => setOrderType('subscribe')}
                >
                  <Text style={styles.orderTypeIcon}>🔄</Text>
                  <Text style={[styles.orderTypeLabel, orderType === 'subscribe' && styles.orderTypeLabelActive]}>
                    Subscribe
                  </Text>
                  <Text style={styles.orderTypeDescription}>Save up to 15%</Text>
                </TouchableOpacity>
              </View>
            </View>

                        {/* Frequency (for subscription) */}
            {orderType === 'subscribe' && (
              <View style={styles.configGroup}>
                <Text style={styles.configTitle}>Choose your plan</Text>
                <View style={styles.planContainer}>
                  {[
                    { value: 'weekly', label: 'Weekly', discount: '5%', icon: '📅', description: '4 weeks' },
                    { value: 'monthly', label: 'Monthly', discount: '10%', icon: '📆', description: '30 days' },
                    { value: '6-month', label: '6 Months', discount: '15%', icon: '🎯', description: '180 days' }
                  ].map((freq) => (
                    <TouchableOpacity
                      key={freq.value}
                      style={[
                        styles.planCard,
                        frequency === freq.value && styles.planCardActive
                      ]}
                      onPress={() => setFrequency(freq.value as any)}
                    >
                      <Text style={styles.planIcon}>{freq.icon}</Text>
                      <Text style={[styles.planLabel, frequency === freq.value && styles.planLabelActive]}>
                        {freq.label}
                      </Text>
                      <Text style={styles.planDescription}>{freq.description}</Text>
                      <View style={[styles.planDiscount, frequency === freq.value && styles.planDiscountActive]}>
                        <Text style={[styles.planDiscountText, frequency === freq.value && styles.planDiscountTextActive]}>
                          {freq.discount} OFF
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

                {/* Weekly Day Selection */}
                {frequency === 'weekly' && (
                  <View style={styles.daysSelection}>
                    <Text style={styles.daysTitle}>Select delivery days</Text>
                    <View style={styles.daysContainer}>
                      {weekDays.map((day, index) => (
                        <TouchableOpacity
                          key={day}
                          style={[
                            styles.dayButton,
                            selectedDays.includes(fullWeekDays[index]) && styles.dayButtonActive
                          ]}
                          onPress={() => handleDayToggle(day, index)}
                        >
                          <Text style={[
                            styles.dayText,
                            selectedDays.includes(fullWeekDays[index]) && styles.dayTextActive
                          ]}>
                            {day}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                
              </View>
            )}

            {/* Volume & Quantity */}
            <View style={styles.configGroup}>
              <Text style={styles.configTitle}>Select volume & quantity</Text>
              
              {/* Volume Selection */}
              <View style={styles.volumeContainer}>
                {volumeOptions.map((vol) => (
                  <TouchableOpacity
                    key={vol}
                    style={[
                      styles.volumeButton,
                      volume === vol && styles.volumeActive
                    ]}
                    onPress={() => setVolume(vol)}
                  >
                    <Text style={[
                      styles.volumeText,
                      volume === vol && styles.volumeTextActive
                    ]}>
                      {vol}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Quantity Selection */}
              <View style={styles.quantityContainer}>
                <Text style={styles.quantityLabel}>Quantity:</Text>
                <View style={styles.quantityControls}>
                  <TouchableOpacity
                    onPress={() => setQuantity(Math.max(1, quantity - 1))}
                    style={styles.quantityButton}
                  >
                    <Minus size={20} color="#2563EB" />
                  </TouchableOpacity>
                  <Text style={styles.quantityText}>{quantity}</Text>
                  <TouchableOpacity
                    onPress={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    style={styles.quantityButton}
                    disabled={quantity >= product.stock}
                  >
                    <Plus size={20} color={quantity >= product.stock ? "#9CA3AF" : "#2563EB"} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Price Summary */}
            <View style={styles.priceSection}>
              <Text style={styles.configTitle}>Order Summary</Text>
              <View style={styles.priceCard}>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Price per {volume}</Text>
                  <Text style={styles.priceValue}>₹{pricing.pricePerUnit.toFixed(0)}</Text>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Quantity</Text>
                  <Text style={styles.priceValue}>× {quantity}</Text>
                </View>
                {orderType === 'subscribe' && (
                  <>
                    <View style={styles.priceRow}>
                      <Text style={styles.priceLabel}>Deliveries</Text>
                      <Text style={styles.priceValue}>{pricing.deliveries} times</Text>
                    </View>
                    {pricing.discountPercent > 0 && (
                      <>
                        <View style={styles.priceRow}>
                          <Text style={styles.priceLabel}>Original Total</Text>
                          <Text style={styles.originalPrice}>₹{pricing.totalPrice.toFixed(0)}</Text>
                        </View>
                        <View style={styles.priceRow}>
                          <Text style={styles.priceLabel}>Discount ({pricing.discountPercent}%)</Text>
                          <Text style={styles.discountValue}>-₹{pricing.discountAmount.toFixed(0)}</Text>
                        </View>
                        <View style={styles.savingsRow}>
                          <Text style={styles.savingsLabel}>You Save</Text>
                          <Text style={styles.savingsValue}>₹{pricing.savings.toFixed(0)}</Text>
                        </View>
                      </>
                    )}
                  </>
                )}
                <View style={[styles.priceRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>₹{pricing.finalPrice.toFixed(0)}</Text>
                </View>
                {orderType === 'subscribe' && (
                  <View style={styles.perDeliveryRow}>
                    <Text style={styles.perDeliveryLabel}>Per Delivery</Text>
                    <Text style={styles.perDeliveryValue}>₹{(pricing.finalPrice / pricing.deliveries).toFixed(0)}</Text>
                  </View>
                )}
              </View>
            </View>

          {/* Trust Badges */}
          <View style={styles.trustSection}>
            <View style={styles.trustItem}>
              <Shield size={16} color="#059669" />
              <Text style={styles.trustText}>Secure Payment</Text>
            </View>
            <View style={styles.trustItem}>
              <Truck size={16} color="#059669" />
              <Text style={styles.trustText}>Free Delivery</Text>
            </View>
            <View style={styles.trustItem}>
              <CheckCircle size={16} color="#059669" />
              <Text style={styles.trustText}>Quality Assured</Text>
            </View>
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.bottomContainer}>
          {product.stock === 0 ? (
            <TouchableOpacity
              style={styles.notifyMeButton}
              onPress={handleNotifyMe}
            >
              <AlertCircle size={20} color="#FFFFFF" />
              <Text style={styles.notifyMeText}>Notify Me When Available</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.addToCartButton}
                onPress={handleAddToCart}
              >
                <ShoppingCart size={20} color="#2563EB" />
                <Text style={styles.addToCartText}>Add to Cart</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.buyNowButton,
                  processingPayment && styles.buyNowButtonDisabled
                ]}
                onPress={handleBuyNow}
                disabled={processingPayment}
              >
                {processingPayment ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <CreditCard size={20} color="#FFFFFF" />
                )}
                <Text style={styles.buyNowText}>
                  {processingPayment ? 'Processing...' : 'Buy Now'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorText: {
    fontSize: 18,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerBackButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  headerActionButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 300,
  },
  stockBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  stockText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  discountBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  discountBadgeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  productInfo: {
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  productName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 16,
    color: '#2563EB',
    fontWeight: '500',
    marginBottom: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  ratingText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '600',
    marginLeft: 4,
  },
  reviewsText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  description: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    marginBottom: 20,
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 20,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  featureText: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '500',
  },
  quickPriceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
  },
  priceInfo: {
    flex: 1,
  },
  priceLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#059669',
  },
  savingsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  savingsText: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '600',
  },
  benefitsSection: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
  },
  benefitsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  benefitsList: {
    gap: 8,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  benefitText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  configSection: {
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  configGroup: {
    marginBottom: 24,
  },
  configHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  configTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  infoButton: {
    padding: 4,
  },
  infoButtonText: {
    fontSize: 16,
  },
  orderTypeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  orderTypeCard: {
    flex: 1,
    padding: 20,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  orderTypeCardActive: {
    backgroundColor: '#EBF8FF',
    borderColor: '#2563EB',
  },
  orderTypeIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  orderTypeLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  orderTypeLabelActive: {
    color: '#2563EB',
  },
  orderTypeDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
  },
  toggleActive: {
    backgroundColor: '#2563EB',
  },
  toggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  subscribeButtonContent: {
    alignItems: 'center',
  },
  saveBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 2,
  },
  saveBadgeText: {
    fontSize: 10,
    color: '#D97706',
    fontWeight: '600',
  },
  subscriptionInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  subscriptionInfoText: {
    fontSize: 14,
    color: '#1E40AF',
    textAlign: 'center',
    lineHeight: 20,
  },
  planContainer: {
    gap: 12,
  },
  planCard: {
    padding: 20,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  planCardActive: {
    backgroundColor: '#EBF8FF',
    borderColor: '#2563EB',
  },
  planIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  planLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  planLabelActive: {
    color: '#2563EB',
  },
  planDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  planDiscount: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  planDiscountActive: {
    backgroundColor: '#059669',
  },
  planDiscountText: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
  },
  planDiscountTextActive: {
    color: '#FFFFFF',
  },
  frequencyIcon: {
    fontSize: 20,
  },
  frequencyLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
    marginLeft: 8,
  },
  frequencyDescription: {
    fontSize: 12,
    color: '#6B7280',
  },
  frequencyLabelActive: {
    color: '#2563EB',
  },
  discountBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  discountBadgeActive: {
    backgroundColor: '#059669',
  },
  discountBadgeText: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
  },
  discountBadgeTextActive: {
    color: '#FFFFFF',
  },
  daysSelection: {
    marginTop: 16,
  },
  daysTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  daysContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  dayButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dayButtonActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  dayText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  dayTextActive: {
    color: '#FFFFFF',
  },
  selectedDaysText: {
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '500',
  },
  frequencyComparison: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
  },
  comparisonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  comparisonGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  comparisonItem: {
    flex: 1,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  comparisonLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  comparisonBasePrice: {
    fontSize: 12,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginBottom: 2,
  },
  comparisonPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
    marginBottom: 2,
  },
  comparisonPeriod: {
    fontSize: 10,
    color: '#6B7280',
    marginBottom: 4,
  },
  comparisonDiscount: {
    fontSize: 10,
    color: '#059669',
    fontWeight: '600',
  },
  bestValue: {
    borderColor: '#059669',
    borderWidth: 2,
  },
  bestValueBadge: {
    fontSize: 10,
    color: '#059669',
    fontWeight: '700',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  volumeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  volumeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  volumeActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  volumeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  volumeTextActive: {
    color: '#FFFFFF',
  },
  quantityContainer: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quantityLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  quantityButton: {
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  quantityText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    minWidth: 40,
    textAlign: 'center',
  },
  subscriptionSummary: {
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  summaryCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2563EB',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '600',
  },
  priceSection: {
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  priceCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  priceValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  discountValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#059669',
  },
  trustSection: {
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  trustItem: {
    alignItems: 'center',
    gap: 6,
  },
  trustText: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '500',
    textAlign: 'center',
  },
  deliverySection: {
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  deliveryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  deliveryInfo: {
    gap: 16,
  },
  deliveryItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  deliveryTextContainer: {
    flex: 1,
  },
  deliveryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 2,
  },
  deliveryValue: {
    fontSize: 14,
    color: '#6B7280',
  },
  reviewsSection: {
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  reviewsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  reviewsCount: {
    fontSize: 14,
    color: '#6B7280',
  },
  reviewsSummary: {
    marginBottom: 16,
  },
  ratingSummary: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
  },
  ratingNumber: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
    marginBottom: 8,
  },
  ratingText: {
    fontSize: 14,
    color: '#6B7280',
  },
  writeReviewButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  writeReviewText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bottomContainer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  addToCartButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  addToCartButtonDisabled: {
    borderColor: '#9CA3AF',
    opacity: 0.6,
  },
  addToCartText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563EB',
  },
  buyNowButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  buyNowButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  buyNowText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  notifyMeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  notifyMeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  subscriptionPricingCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    marginBottom: 20,
  },
  subscriptionPricingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  pricingBreakdown: {
    gap: 8,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pricingLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  originalPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  discountText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  finalPriceRow: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
    marginTop: 8,
  },
  finalPriceLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  finalPriceValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#059669',
  },
  perDeliveryPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: '#059669',
  },
  savingsHighlight: {
    backgroundColor: '#D1FAE5',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  savingsHighlightText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  savingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  savingsLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  savingsValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  perDeliveryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  perDeliveryLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  perDeliveryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
});