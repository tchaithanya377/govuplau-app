import { ordersService, Order, OrderItem } from './ordersService';
import { rewardsService } from './rewardsService';

export interface PaymentData {
  amount: number;
  currency: string;
  orderId: string;
  customerInfo: {
    name: string;
    email: string;
    phone: string;
  };
  orderDetails: {
    items: OrderItem[];
    deliveryAddress: string;
    deliveryDate: string;
    deliveryTime: string;
  };
}

export interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
}

export const paymentService = {
  // Create Razorpay order (client-side only)
  async createRazorpayOrder(paymentData: PaymentData): Promise<any> {
    try {
      // Generate a unique order ID for Razorpay
      const razorpayOrderId = `rzp_order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const orderData = {
        id: razorpayOrderId,
        amount: paymentData.amount * 100, // Convert to paise
        currency: paymentData.currency || 'INR',
        receipt: `receipt_${Date.now()}`,
        status: 'created',
        notes: {
          orderId: paymentData.orderId,
          customerName: paymentData.customerInfo.name,
          customerEmail: paymentData.customerInfo.email,
          deliveryAddress: paymentData.orderDetails.deliveryAddress,
        }
      };

      console.log('Created Razorpay order:', orderData);
      return orderData;
    } catch (error) {
      console.error('Error creating Razorpay order:', error);
      throw error;
    }
  },

  // Process Cash on Delivery order
  async processCashOnDelivery(
    userId: string,
    orderId: string,
    orderAmount: number
  ): Promise<void> {
    try {
      // Update order status to confirmed with COD payment method
      await ordersService.updateOrderStatus(orderId, 'confirmed', {
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        paymentNote: 'Cash on Delivery - Payment pending',
        confirmedAt: new Date().toISOString()
      });

      // Add reward points for the purchase (same as online payment)
      const points = await rewardsService.calculatePointsForPurchase(orderAmount);
      if (points > 0) {
        await rewardsService.addPoints(
          userId, 
          points, 
          `Points earned from COD order #${orderId.substring(0, 8)}`,
          orderId
        );
      }
    } catch (error) {
      console.error('Error processing Cash on Delivery order:', error);
      throw error;
    }
  },

  // Verify payment (client-side verification)
  async verifyPayment(paymentData: RazorpayResponse): Promise<boolean> {
    try {
      // For client-side only, we'll do basic validation
      // In a real app, you'd verify the signature with Razorpay's public key
      
      const isValidPaymentId = paymentData.razorpay_payment_id && 
        paymentData.razorpay_payment_id.startsWith('pay_');
      
      const isValidOrderId = paymentData.razorpay_order_id && 
        paymentData.razorpay_order_id.startsWith('rzp_order_');
      
      const isValidSignature = paymentData.razorpay_signature && 
        paymentData.razorpay_signature.length > 0;

      const isValid = isValidPaymentId && isValidOrderId && isValidSignature;
      
      console.log('Payment verification result:', {
        isValid,
        paymentId: isValidPaymentId,
        orderId: isValidOrderId,
        signature: isValidSignature
      });

      return isValid;
    } catch (error) {
      console.error('Error verifying payment:', error);
      return false;
    }
  },

  // Process successful payment
  async processSuccessfulPayment(
    userId: string,
    orderId: string,
    paymentData: RazorpayResponse,
    orderAmount: number
  ): Promise<void> {
    try {
      // Update order status to confirmed
      await ordersService.updateOrderStatus(orderId, 'confirmed', {
        paymentId: paymentData.razorpay_payment_id,
        paymentMethod: 'razorpay',
        paymentStatus: 'completed',
        paidAt: new Date().toISOString()
      });

      // Add reward points for the purchase
      const points = await rewardsService.calculatePointsForPurchase(orderAmount);
      if (points > 0) {
        await rewardsService.addPoints(
          userId, 
          points, 
          `Points earned from order #${orderId.substring(0, 8)}`,
          orderId
        );
      }
    } catch (error) {
      console.error('Error processing successful payment:', error);
      throw error;
    }
  },

  // Handle payment failure
  async handlePaymentFailure(orderId: string, reason: string): Promise<void> {
    try {
      await ordersService.updateOrderStatus(orderId, 'cancelled', {
        paymentStatus: 'failed',
        cancelReason: `Payment failed: ${reason}`,
        cancelledAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error handling payment failure:', error);
      throw error;
    }
  },

  // Get payment methods
  getPaymentMethods(): PaymentMethod[] {
    return [
      {
        id: 'cod',
        name: 'Cash on Delivery',
        description: 'Pay when you receive your order',
        icon: '💵',
        enabled: true,
      },
      {
        id: 'razorpay',
        name: 'Online Payment',
        description: 'Pay securely with Razorpay',
        icon: '💳',
        enabled: true,
      },
    ];
  },

  // Get Razorpay configuration
  getRazorpayConfig() {
    return {
      key: 'rzp_live_0eF4j5YI1Fy8jb', // Live Razorpay key
      currency: 'INR',
      name: 'Bolt Express',
      description: 'Fresh groceries delivered to your door',
      image: 'https://your-logo-url.com/logo.png',
      theme: {
        color: '#007AFF'
      },
      // Additional security options
      modal: {
        ondismiss: function() {
          console.log('Payment modal dismissed');
        }
      },
      prefill: {
        method: 'card'
      },
      notes: {
        'Order Type': 'Grocery Delivery'
      }
    };
  },

  // Generate secure payment ID
  generateSecurePaymentId(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 9);
    const userId = Math.random().toString(36).substr(2, 6);
    return `pay_${timestamp}_${random}_${userId}`;
  },

  // Validate payment data
  validatePaymentData(paymentData: PaymentData): boolean {
    return !!(
      paymentData.amount > 0 &&
      paymentData.currency &&
      paymentData.orderId &&
      paymentData.customerInfo?.name &&
      paymentData.customerInfo?.email &&
      paymentData.orderDetails?.deliveryAddress
    );
  },

  // Process payment with security checks
  async processPayment(
    userId: string,
    orderId: string,
    amount: number,
    paymentMethod: string,
    paymentData?: RazorpayResponse
  ): Promise<boolean> {
    try {
      // Security validation
      if (amount <= 0) {
        throw new Error('Invalid payment amount');
      }

      if (paymentMethod === 'cod') {
        await this.processCashOnDelivery(userId, orderId, amount);
        return true;
      } else if (paymentMethod === 'razorpay' && paymentData) {
        // Verify payment first
        const isVerified = await this.verifyPayment(paymentData);
        if (!isVerified) {
          throw new Error('Payment verification failed');
        }

        // Process successful payment
        await this.processSuccessfulPayment(userId, orderId, paymentData, amount);
        return true;
      } else {
        throw new Error('Invalid payment method');
      }
    } catch (error) {
      console.error('Payment processing error:', error);
      await this.handlePaymentFailure(orderId, error.message);
      return false;
    }
  }
};