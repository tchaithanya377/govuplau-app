import React, { useState } from 'react';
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
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Truck,
  CreditCard,
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useApp } from '@/contexts/AppContext';
// Remove the import for calculateSubscriptionPrice since we'll use the context method

export default function CartScreen() {
  const { user } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const { items, removeFromCart, updateQuantity, clearCart, getCartTotal, getCartCount, getItemPricing } = useCart();
  const [loading, setLoading] = useState(false);

  const handleCheckout = () => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to continue with checkout');
      return;
    }
    
    if (items.length === 0) {
      Alert.alert('Empty Cart', 'Please add items to your cart before checkout');
      return;
    }

    router.push('/checkout');
  };

  const handleRemoveItem = (itemId: string) => {
    Alert.alert(
      'Remove Item',
      'Are you sure you want to remove this item from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => removeFromCart(itemId) }
      ]
    );
  };

  const handleClearCart = () => {
    Alert.alert(
      'Clear Cart',
      'Are you sure you want to remove all items from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear All', style: 'destructive', onPress: clearCart }
      ]
    );
  };

  const dynamicStyles = createStyles(colors, isDarkMode);

  if (items.length === 0) {
    return (
      <View style={dynamicStyles.container}>
        <StatusBar style={isDarkMode ? "light" : "dark"} />
        <SafeAreaView style={dynamicStyles.safeArea}>
          <View style={dynamicStyles.header}>
            <TouchableOpacity onPress={() => router.back()} style={dynamicStyles.backButton}>
              <ArrowLeft size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={dynamicStyles.headerTitle}>Shopping Cart</Text>
            <View style={dynamicStyles.placeholder} />
          </View>

          <View style={dynamicStyles.emptyContainer}>
            <ShoppingBag size={80} color={colors.textSecondary} />
            <Text style={dynamicStyles.emptyTitle}>Your cart is empty</Text>
            <Text style={dynamicStyles.emptySubtitle}>
              Add some products to get started
            </Text>
            <TouchableOpacity
              style={dynamicStyles.shopNowButton}
              onPress={() => router.push('/(tabs)/catalog')}
            >
              <Text style={dynamicStyles.shopNowText}>Shop Now</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // Remove the local getItemPricing function since we now use the context method

  return (
    <View style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <SafeAreaView style={dynamicStyles.safeArea}>
        <View style={dynamicStyles.header}>
          <TouchableOpacity onPress={() => router.back()} style={dynamicStyles.backButton}>
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={dynamicStyles.headerTitle}>Shopping Cart ({getCartCount()})</Text>
          <TouchableOpacity onPress={handleClearCart} style={dynamicStyles.clearButton}>
            <Text style={dynamicStyles.clearButtonText}>Clear</Text>
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={dynamicStyles.scrollView}>
          {items.map((item) => (
            <View key={item.id} style={dynamicStyles.cartItem}>
              <Image source={{ uri: item.product.image }} style={dynamicStyles.productImage} />
              
              <View style={dynamicStyles.itemInfo}>
                <Text style={dynamicStyles.productName}>{item.product.name}</Text>
                <Text style={dynamicStyles.itemDetails}>
                  {item.orderType === 'subscribe' ? 'Subscription' : 'One-time'} • {item.volume}
                </Text>
                {item.orderType === 'subscribe' && item.frequency ? (
                  <Text style={dynamicStyles.itemDetails}>
                    {item.frequency} • {item.selectedDays?.length ? item.selectedDays.length : 0} days selected
                  </Text>
                ) : null}
                
                {/* Enhanced Price Display */}
                {(() => {
                  const itemPricing = getItemPricing(item);
                  return (
                    <View style={dynamicStyles.priceContainer}>
                      {itemPricing.discountPercent > 0 ? (
                        <>
                          <Text style={dynamicStyles.originalPrice}>₹{itemPricing.totalPrice.toFixed(0)}</Text>
                          <Text style={dynamicStyles.finalPrice}>₹{itemPricing.finalPrice.toFixed(0)}</Text>
                          <Text style={dynamicStyles.savingsText}>Save ₹{itemPricing.savings.toFixed(0)}</Text>
                        </>
                      ) : (
                        <Text style={dynamicStyles.finalPrice}>₹{itemPricing.finalPrice.toFixed(0)}</Text>
                      )}
                    </View>
                  );
                })()}
              </View>

              <View style={dynamicStyles.itemActions}>
                <View style={dynamicStyles.quantityControls}>
                  <TouchableOpacity
                    style={dynamicStyles.quantityButton}
                    onPress={() => updateQuantity(item.id, item.quantity - 1)}
                  >
                    <Minus size={16} color={colors.primary} />
                  </TouchableOpacity>
                  <Text style={dynamicStyles.quantityText}>{item.quantity}</Text>
                  <TouchableOpacity
                    style={dynamicStyles.quantityButton}
                    onPress={() => updateQuantity(item.id, item.quantity + 1)}
                  >
                    <Plus size={16} color={colors.primary} />
                  </TouchableOpacity>
                </View>
                
                <TouchableOpacity
                  style={dynamicStyles.removeButton}
                  onPress={() => handleRemoveItem(item.id)}
                >
                  <Trash2 size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={dynamicStyles.bottomContainer}>
          <View style={dynamicStyles.totalSection}>
            <Text style={dynamicStyles.totalLabel}>Total</Text>
            <Text style={dynamicStyles.totalAmount}>₹{getCartTotal().toFixed(0)}</Text>
          </View>
          
          <TouchableOpacity
            style={[
              dynamicStyles.checkoutButton,
              loading && dynamicStyles.checkoutButtonDisabled
            ]}
            onPress={handleCheckout}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <CreditCard size={20} color="#FFFFFF" />
            )}
            <Text style={dynamicStyles.checkoutText}>
              {loading ? 'Processing...' : 'Proceed to Checkout'}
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
  clearButton: {
    padding: 8,
  },
  clearButtonText: {
    fontSize: 16,
    color: colors.error,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.text,
    marginTop: 24,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  shopNowButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  shopNowText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  cartItem: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: colors.surface,
    marginHorizontal: 20,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  itemInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'space-between',
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  itemDetails: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  itemPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
    marginTop: 4,
  },
  itemActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: 8,
    padding: 4,
  },
  quantityButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginHorizontal: 12,
    minWidth: 20,
    textAlign: 'center',
  },
  removeButton: {
    padding: 8,
    marginTop: 8,
  },
  bottomContainer: {
    padding: 20,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.secondary,
  },
  checkoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  checkoutButtonDisabled: {
    opacity: 0.6,
  },
  checkoutText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
  },
  originalPrice: {
    fontSize: 14,
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
    marginRight: 8,
  },
  finalPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
  },
  savingsText: {
    fontSize: 14,
    color: colors.success,
    marginLeft: 8,
  },
}); 