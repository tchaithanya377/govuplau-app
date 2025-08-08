import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Product } from '@/services/productsService';
import { calculateSubscriptionPrice } from '../utils/calculateSubscriptionPrice';

export interface CartItem {
  id: string;
  product: Product;
  orderType: 'one-time' | 'subscribe';
  frequency?: 'weekly' | 'monthly' | '6-month';
  volume: string;
  quantity: number;
  selectedDays?: string[];
  // Remove the pricing object since we'll calculate it dynamically
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  updateItemFrequency: (itemId: string, frequency: 'weekly' | 'monthly' | '6-month') => void;
  updateItemSelectedDays: (itemId: string, selectedDays: string[]) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  getCartCount: () => number;
  isInCart: (productId: string) => boolean;
  getItemPricing: (item: CartItem) => ReturnType<typeof calculateSubscriptionPrice>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

interface CartProviderProps {
  children: ReactNode;
}

export const CartProvider: React.FC<CartProviderProps> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  // Load cart from storage on mount
  useEffect(() => {
    loadCart();
  }, []);

  // Save cart to storage whenever items change
  useEffect(() => {
    saveCart();
  }, [items]);

  const loadCart = async () => {
    try {
      const savedCart = await AsyncStorage.getItem('cart');
      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);
        // Filter out any items with invalid data
        const validItems = parsedCart.filter((item: any) => 
          item.product && 
          item.product.id && 
          item.quantity > 0 &&
          item.volume
        );
        setItems(validItems);
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  };

  const saveCart = async () => {
    try {
      await AsyncStorage.setItem('cart', JSON.stringify(items));
    } catch (error) {
      console.error('Error saving cart:', error);
    }
  };

  const getItemPricing = (item: CartItem) => {
    return calculateSubscriptionPrice({
      productPrice: item.product.price,
      productWeight: item.product.weight,
      volume: item.volume as '500ml' | '1L' | '2L',
      quantity: item.quantity,
      orderType: item.orderType,
      frequency: item.frequency,
      selectedDays: item.selectedDays || [],
    });
  };

  const addToCart = (newItem: CartItem) => {
    // Validate the item before adding
    if (!newItem.product || !newItem.product.id || newItem.quantity <= 0) {
      console.error('Invalid item data:', newItem);
      return;
    }

    setItems(prevItems => {
      // Check if item already exists with same configuration
      const existingIndex = prevItems.findIndex(item => 
        item.product.id === newItem.product.id &&
        item.orderType === newItem.orderType &&
        item.frequency === newItem.frequency &&
        item.volume === newItem.volume &&
        JSON.stringify(item.selectedDays) === JSON.stringify(newItem.selectedDays)
      );

      if (existingIndex >= 0) {
        // Update existing item quantity
        const updatedItems = [...prevItems];
        updatedItems[existingIndex] = {
          ...updatedItems[existingIndex],
          quantity: updatedItems[existingIndex].quantity + newItem.quantity,
        };
        return updatedItems;
      } else {
        // Add new item
        return [...prevItems, newItem];
      }
    });
  };

  const removeFromCart = (itemId: string) => {
    setItems(prevItems => prevItems.filter(item => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    // Ensure quantity doesn't exceed available stock
    setItems(prevItems => 
      prevItems.map(item => {
        if (item.id === itemId) {
          const maxQuantity = item.product.stock || 999;
          const safeQuantity = Math.min(quantity, maxQuantity);
          return { ...item, quantity: safeQuantity };
        }
        return item;
      })
    );
  };

  const updateItemFrequency = (itemId: string, frequency: 'weekly' | 'monthly' | '6-month') => {
    setItems(prevItems => 
      prevItems.map(item => 
        item.id === itemId 
          ? { ...item, frequency }
          : item
      )
    );
  };

  const updateItemSelectedDays = (itemId: string, selectedDays: string[]) => {
    setItems(prevItems => 
      prevItems.map(item => 
        item.id === itemId 
          ? { ...item, selectedDays }
          : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const getCartTotal = () => {
    return items.reduce((total, item) => {
      const pricing = getItemPricing(item);
      return total + pricing.finalPrice;
    }, 0);
  };

  const getCartCount = () => {
    return items.reduce((count, item) => count + item.quantity, 0);
  };

  const isInCart = (productId: string) => {
    return items.some(item => item.product.id === productId);
  };

  const value: CartContextType = {
    items,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateItemFrequency,
    updateItemSelectedDays,
    clearCart,
    getCartTotal,
    getCartCount,
    isInCart,
    getItemPricing,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}; 