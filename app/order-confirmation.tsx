import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  Animated,
} from 'react-native';
import { router } from 'expo-router';
import { CircleCheck as CheckCircle, Calendar, MapPin, Clock, Truck, Star, ArrowRight, Phone, MessageCircle } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { useApp } from '@/contexts/AppContext';

export default function OrderConfirmationScreen() {
  const { t, colors, isDarkMode } = useApp();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.8));

  useEffect(() => {
    // Animate the success screen
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const orderDetails = {
    orderId: 'GOV' + Math.random().toString(36).substring(2, 8).toUpperCase(),
    product: {
      name: 'Fresh Cow Milk',
      image: 'https://images.pexels.com/photos/236010/pexels-photo-236010.jpeg?auto=compress&cs=tinysrgb&w=400',
      volume: '1L',
      quantity: 2,
    },
    deliveryDate: 'Tomorrow',
    deliveryTime: '6:00 AM',
    address: '123 Main Street, Jubilee Hills, Hyderabad',
    total: 180,
    paymentMethod: 'Credit Card',
    estimatedDelivery: '6:00 - 8:00 AM',
  };

  const handleTrackOrder = () => {
    router.push('/(tabs)/orders');
  };

  const handleContinueShopping = () => {
    router.push('/(tabs)/catalog');
  };

  const handleContactSupport = () => {
    router.push('/(tabs)/profile');
  };

  const dynamicStyles = createStyles(colors, isDarkMode);

  return (
    <View style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <SafeAreaView style={dynamicStyles.safeArea}>
        <ScrollView 
          contentContainerStyle={dynamicStyles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Success Animation */}
          <Animated.View 
            style={[
              dynamicStyles.successContainer,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={dynamicStyles.successIcon}>
              <CheckCircle size={64} color={colors.success} fill={colors.success} />
            </View>
            <Text style={dynamicStyles.successTitle}>Order Placed Successfully!</Text>
            <Text style={dynamicStyles.successSubtitle}>
              Thank you for choosing Govupalu. Your fresh milk will be delivered soon.
            </Text>
            <Text style={dynamicStyles.orderId}>Order ID: #{orderDetails.orderId}</Text>
          </Animated.View>

          {/* Order Summary */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>Order Summary</Text>
            <View style={dynamicStyles.orderCard}>
              <Image source={{ uri: orderDetails.product.image }} style={dynamicStyles.productImage} />
              <View style={dynamicStyles.orderInfo}>
                <Text style={dynamicStyles.productName}>{orderDetails.product.name}</Text>
                <Text style={dynamicStyles.productDetails}>
                  {orderDetails.product.volume} × {orderDetails.product.quantity}
                </Text>
                <Text style={dynamicStyles.orderTotal}>₹{orderDetails.total}</Text>
              </View>
            </View>
          </View>

          {/* Delivery Information */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>Delivery Information</Text>
            
            <View style={dynamicStyles.infoCard}>
              <Calendar size={20} color={colors.primary} />
              <View style={dynamicStyles.infoContent}>
                <Text style={dynamicStyles.infoLabel}>Delivery Date</Text>
                <Text style={dynamicStyles.infoValue}>{orderDetails.deliveryDate}</Text>
              </View>
            </View>

            <View style={dynamicStyles.infoCard}>
              <Clock size={20} color={colors.primary} />
              <View style={dynamicStyles.infoContent}>
                <Text style={dynamicStyles.infoLabel}>Estimated Time</Text>
                <Text style={dynamicStyles.infoValue}>{orderDetails.estimatedDelivery}</Text>
              </View>
            </View>

            <View style={dynamicStyles.infoCard}>
              <MapPin size={20} color={colors.primary} />
              <View style={dynamicStyles.infoContent}>
                <Text style={dynamicStyles.infoLabel}>Delivery Address</Text>
                <Text style={dynamicStyles.infoValue}>{orderDetails.address}</Text>
              </View>
            </View>

            <View style={dynamicStyles.infoCard}>
              <Truck size={20} color={colors.primary} />
              <View style={dynamicStyles.infoContent}>
                <Text style={dynamicStyles.infoLabel}>Payment Method</Text>
                <Text style={dynamicStyles.infoValue}>{orderDetails.paymentMethod}</Text>
              </View>
            </View>
          </View>

          {/* What's Next */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>What's Next?</Text>
            
            <View style={dynamicStyles.stepCard}>
              <View style={dynamicStyles.stepNumber}>
                <Text style={dynamicStyles.stepNumberText}>1</Text>
              </View>
              <View style={dynamicStyles.stepContent}>
                <Text style={dynamicStyles.stepTitle}>Order Confirmation</Text>
                <Text style={dynamicStyles.stepDescription}>
                  You'll receive a confirmation SMS and email shortly
                </Text>
              </View>
            </View>

            <View style={dynamicStyles.stepCard}>
              <View style={dynamicStyles.stepNumber}>
                <Text style={dynamicStyles.stepNumberText}>2</Text>
              </View>
              <View style={dynamicStyles.stepContent}>
                <Text style={dynamicStyles.stepTitle}>Preparation</Text>
                <Text style={dynamicStyles.stepDescription}>
                  Fresh milk will be prepared for your delivery
                </Text>
              </View>
            </View>

            <View style={dynamicStyles.stepCard}>
              <View style={dynamicStyles.stepNumber}>
                <Text style={dynamicStyles.stepNumberText}>3</Text>
              </View>
              <View style={dynamicStyles.stepContent}>
                <Text style={dynamicStyles.stepTitle}>Delivery</Text>
                <Text style={dynamicStyles.stepDescription}>
                  Your order will be delivered at the scheduled time
                </Text>
              </View>
            </View>
          </View>

          {/* Rewards Earned */}
          <View style={dynamicStyles.rewardsCard}>
            <Star size={24} color={colors.accent} fill={colors.accent} />
            <View style={dynamicStyles.rewardsInfo}>
              <Text style={dynamicStyles.rewardsTitle}>Rewards Earned!</Text>
              <Text style={dynamicStyles.rewardsText}>
                You've earned {Math.floor(orderDetails.total * 0.1)} points from this order
              </Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={dynamicStyles.actionButtons}>
            <TouchableOpacity style={dynamicStyles.primaryButton} onPress={handleTrackOrder}>
              <Truck size={20} color="#FFFFFF" />
              <Text style={dynamicStyles.primaryButtonText}>Track Order</Text>
              <ArrowRight size={16} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity style={dynamicStyles.secondaryButton} onPress={handleContinueShopping}>
              <Text style={dynamicStyles.secondaryButtonText}>Continue Shopping</Text>
            </TouchableOpacity>
          </View>

          {/* Support */}
          <View style={dynamicStyles.supportSection}>
            <Text style={dynamicStyles.supportTitle}>Need Help?</Text>
            <View style={dynamicStyles.supportButtons}>
              <TouchableOpacity style={dynamicStyles.supportButton} onPress={handleContactSupport}>
                <Phone size={20} color={colors.primary} />
                <Text style={dynamicStyles.supportButtonText}>Call Support</Text>
              </TouchableOpacity>
              <TouchableOpacity style={dynamicStyles.supportButton} onPress={handleContactSupport}>
                <MessageCircle size={20} color={colors.primary} />
                <Text style={dynamicStyles.supportButtonText}>WhatsApp</Text>
              </TouchableOpacity>
            </View>
          </View>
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
  scrollContent: {
    paddingBottom: 40,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: colors.surface,
  },
  successIcon: {
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  successSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
  },
  orderId: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.primary,
    backgroundColor: isDarkMode ? colors.border : '#EBF8FF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  section: {
    backgroundColor: colors.surface,
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 20,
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
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  productDetails: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  orderTotal: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.secondary,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.input,
    borderRadius: 12,
    marginBottom: 12,
  },
  infoContent: {
    flex: 1,
    marginLeft: 16,
  },
  infoLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  rewardsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDarkMode ? colors.border : '#FFFBEB',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: isDarkMode ? colors.border : '#FDE68A',
  },
  rewardsInfo: {
    flex: 1,
    marginLeft: 16,
  },
  rewardsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: isDarkMode ? colors.accent : '#92400E',
    marginBottom: 4,
  },
  rewardsText: {
    fontSize: 14,
    color: isDarkMode ? colors.accent : '#B45309',
  },
  actionButtons: {
    paddingHorizontal: 20,
    paddingTop: 24,
    gap: 12,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryButton: {
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  supportSection: {
    paddingHorizontal: 20,
    paddingTop: 32,
    alignItems: 'center',
  },
  supportTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  supportButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  supportButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
});