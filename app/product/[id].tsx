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
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { productsService, Product } from '@/services/productsService';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Order configuration
  const [orderType, setOrderType] = useState<'one-time' | 'subscribe'>('one-time');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [volume, setVolume] = useState('1L');
  const [quantity, setQuantity] = useState(1);
  const [selectedDays, setSelectedDays] = useState<string[]>(['Monday', 'Wednesday', 'Friday']);

  const getDeliveryCount = () => {
    if (orderType === 'one-time') return 1;
    
    if (frequency === 'weekly') return selectedDays.length * 4; // 4 weeks
    if (frequency === 'monthly') return 30; // Daily for 1 month
    if (frequency === '6-month') return 180; // Daily for 6 months
    return 1;
  };

  const volumeOptions = ['500ml', '1L', '2L'];
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const fullWeekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  useEffect(() => {
    loadProduct();
  }, [id]);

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

  const calculatePrice = () => {
    if (!product) return { pricePerUnit: 0, totalPrice: 0, discount: 0, finalPrice: 0, deliveries: 1 };

    // Base calculation: Firebase price per litre
    const pricePerLitre = product.price / (product.weight || 1);
    
    // Volume pricing
    let volumeInLitres = 1;
    if (volume === '500ml') volumeInLitres = 0.5;
    else if (volume === '1L') volumeInLitres = 1;
    else if (volume === '2L') volumeInLitres = 2;
    
    const pricePerUnit = pricePerLitre * volumeInLitres;
    const basePrice = pricePerUnit * quantity;
    
    // Delivery count based on frequency
    let deliveries = 1;
    if (orderType === 'subscribe') {
      deliveries = getDeliveryCount();
    }
    
    const totalPrice = basePrice * deliveries;
    
    // Subscription discounts
    let discount = 0;
    if (orderType === 'subscribe') {
      if (frequency === 'weekly') discount = 0.03; // 3% off
      else if (frequency === 'monthly') discount = 0.05; // 5% off
      else if (frequency === '6-month') discount = 0.10; // 10% off
    }
    
    const discountAmount = totalPrice * discount;
    const finalPrice = totalPrice - discountAmount;
    
    return {
      pricePerUnit,
      totalPrice,
      discount: discount * 100,
      discountAmount,
      finalPrice,
      deliveries
    };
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
        discount = 0.03; // 3% off
        break;
      case 'monthly':
        deliveries = 30; // Daily for 1 month
        discount = 0.05; // 5% off
        break;
      case '6-month':
        deliveries = 180;
        discount = 0.10; // 10% off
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

    const pricing = calculatePrice();
    const orderData = {
      product,
      orderType,
      frequency: orderType === 'subscribe' ? frequency : undefined,
      volume,
      quantity,
      selectedDays: frequency === 'weekly' ? selectedDays : [],
      pricing
    };
    
    console.log('Add to cart:', orderData);
    
    try {
      await productsService.updateSales(product.id, quantity);
      Alert.alert('Added to Cart!', 'Product has been added to your cart.', [
        { text: 'Continue Shopping', style: 'cancel' },
        { text: 'View Cart', onPress: () => router.push('/checkout') }
      ]);
    } catch (error) {
      console.error('Error updating sales:', error);
    }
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

  const pricing = calculatePrice();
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
          <View style={styles.placeholder} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
          {/* Product Image */}
          <View style={styles.imageContainer}>
            <Image source={{ uri: product.image }} style={styles.productImage} />
            <View style={[styles.stockBadge, { backgroundColor: stockStatus.color }]}>
              <Text style={styles.stockText}>{stockStatus.text}</Text>
            </View>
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

            {/* Features */}
            <View style={styles.featuresContainer}>
              <View style={styles.feature}>
                <Shield size={16} color="#059669" />
                <Text style={styles.featureText}>Fresh & Pure</Text>
              </View>
              <View style={styles.feature}>
                <Truck size={16} color="#059669" />
                <Text style={styles.featureText}>Daily Delivery</Text>
              </View>
              <View style={styles.feature}>
                <Clock size={16} color="#059669" />
                <Text style={styles.featureText}>Expires in {product.expiryDays} days</Text>
              </View>
            </View>
          </View>

          {/* Order Configuration */}
          <View style={styles.configSection}>
            {/* Order Type */}
            <View style={styles.configGroup}>
              <Text style={styles.configTitle}>Order Type</Text>
              <View style={styles.toggleContainer}>
                <TouchableOpacity
                  style={[styles.toggleButton, orderType === 'one-time' && styles.toggleActive]}
                  onPress={() => setOrderType('one-time')}
                >
                  <Text style={[styles.toggleText, orderType === 'one-time' && styles.toggleTextActive]}>
                    One-Time
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleButton, orderType === 'subscribe' && styles.toggleActive]}
                  onPress={() => setOrderType('subscribe')}
                >
                  <Text style={[styles.toggleText, orderType === 'subscribe' && styles.toggleTextActive]}>
                    Subscribe & Save
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Frequency (for subscription) */}
            {orderType === 'subscribe' && (
              <View style={styles.configGroup}>
                <Text style={styles.configTitle}>Delivery Frequency</Text>
                <View style={styles.frequencyContainer}>
                  {[
                    { value: 'daily', label: 'Daily', discount: '10% off' },
                    { value: 'weekly', label: 'Weekly', discount: '5% off' },
                    { value: 'monthly', label: 'Monthly', discount: '3% off' }
                  ].map((freq) => (
                    <TouchableOpacity
                      key={freq.value}
                      style={[
                        styles.frequencyButton,
                        frequency === freq.value && styles.frequencyActive
                      ]}
                      onPress={() => setFrequency(freq.value as any)}
                    >
                      <Text style={[
                        styles.frequencyLabel,
                        frequency === freq.value && styles.frequencyLabelActive
                      ]}>
                        {freq.label}
                      </Text>
                      <Text style={[
                        styles.frequencyDiscount,
                        frequency === freq.value && styles.frequencyDiscountActive
                      ]}>
                        {freq.discount}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Weekly Day Selection */}
                {frequency === 'weekly' && (
                  <View style={styles.daysSelection}>
                    <Text style={styles.daysTitle}>Select Days</Text>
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
                    <Text style={styles.selectedDaysText}>
                      {selectedDays.length} day{selectedDays.length !== 1 ? 's' : ''} selected
                    </Text>
                  </View>
                )}

                {/* Frequency Comparison */}
                {orderType === 'subscribe' && (
                  <View style={styles.frequencyComparison}>
                    <Text style={styles.comparisonTitle}>Plan Comparison</Text>
                    <View style={styles.comparisonGrid}>
                      <View style={styles.comparisonItem}>
                        <Text style={styles.comparisonLabel}>Weekly</Text>
                        <Text style={styles.comparisonBasePrice}>₹{getFrequencyBasePrice('weekly').toFixed(0)}</Text>
                        <Text style={styles.comparisonPrice}>₹{getFrequencyTotalPrice('weekly').toFixed(0)}</Text>
                        <Text style={styles.comparisonPeriod}>per month</Text>
                        <Text style={styles.comparisonDiscount}>3% off</Text>
                      </View>
                      <View style={styles.comparisonItem}>
                        <Text style={styles.comparisonLabel}>Monthly (Daily)</Text>
                        <Text style={styles.comparisonBasePrice}>₹{getFrequencyBasePrice('monthly').toFixed(0)}</Text>
                        <Text style={styles.comparisonPrice}>₹{getFrequencyTotalPrice('monthly').toFixed(0)}</Text>
                        <Text style={styles.comparisonPeriod}>per month</Text>
                        <Text style={styles.comparisonDiscount}>5% off</Text>
                      </View>
                      <View style={[styles.comparisonItem, styles.bestValue]}>
                        <Text style={styles.comparisonLabel}>6-Month Plan</Text>
                        <Text style={styles.comparisonBasePrice}>₹{(getFrequencyBasePrice('6-month') / 6).toFixed(0)}</Text>
                        <Text style={styles.comparisonPrice}>₹{(getFrequencyTotalPrice('6-month') / 6).toFixed(0)}</Text>
                        <Text style={styles.comparisonPeriod}>per month</Text>
                        <Text style={styles.comparisonDiscount}>10% off</Text>
                        <Text style={styles.bestValueBadge}>Best Value</Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Volume Selection */}
            <View style={styles.configGroup}>
              <Text style={styles.configTitle}>Volume</Text>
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
            </View>

            {/* Quantity Selection */}
            <View style={styles.configGroup}>
              <Text style={styles.configTitle}>Quantity</Text>
              <View style={styles.quantityContainer}>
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
            <Text style={styles.configTitle}>Price Summary</Text>
            <View style={styles.priceCard}>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Price per {volume}</Text>
                <Text style={styles.priceValue}>₹{pricing.pricePerUnit.toFixed(0)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Quantity × {quantity}</Text>
                <Text style={styles.priceValue}>₹{(pricing.pricePerUnit * quantity).toFixed(0)}</Text>
              </View>
              {orderType === 'subscribe' && (
                <>
                  <View style={styles.priceRow}>
                    <Text style={styles.priceLabel}>Deliveries ({pricing.deliveries})</Text>
                    <Text style={styles.priceValue}>₹{pricing.totalPrice.toFixed(0)}</Text>
                  </View>
                  {pricing.discount > 0 && (
                    <View style={styles.priceRow}>
                      <Text style={styles.priceLabel}>Discount ({pricing.discount}%)</Text>
                      <Text style={styles.discountValue}>-₹{pricing.discountAmount.toFixed(0)}</Text>
                    </View>
                  )}
                </>
              )}
              <View style={[styles.priceRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>
                  {orderType === 'subscribe' ? 'Total' : 'Price'}
                </Text>
                <Text style={styles.totalValue}>₹{pricing.finalPrice.toFixed(0)}</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Add to Cart Button */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[
              styles.addToCartButton,
              product.stock === 0 && styles.addToCartButtonDisabled
            ]}
            onPress={handleAddToCart}
            disabled={product.stock === 0}
          >
            <ShoppingCart size={20} color="#FFFFFF" />
            <Text style={styles.addToCartText}>
              {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
            </Text>
          </TouchableOpacity>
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
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 250,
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
  configSection: {
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  configGroup: {
    marginBottom: 24,
  },
  configTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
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
  frequencyContainer: {
    gap: 8,
  },
  frequencyButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  frequencyActive: {
    backgroundColor: '#EBF8FF',
    borderColor: '#2563EB',
  },
  frequencyLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  frequencyLabelActive: {
    color: '#2563EB',
  },
  frequencyDiscount: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '500',
  },
  frequencyDiscountActive: {
    color: '#059669',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
  priceSection: {
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 20,
    marginBottom: 100,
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
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  addToCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  addToCartButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  addToCartText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});