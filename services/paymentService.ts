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

export const paymentService = {
  // Create Razorpay order
  async createRazorpayOrder(paymentData: PaymentData): Promise<any> {
    try {
      const response = await fetch('https://forefight-health-backend-tharun9494-tharun9494s-projects.vercel.app/api/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: paymentData.amount * 100, // Convert to paise
          currency: paymentData.currency || 'INR',
          receipt: `order_${Date.now()}`,
          notes: {
            orderId: paymentData.orderId,
            customerName: paymentData.customerInfo.name,
            customerEmail: paymentData.customerInfo.email,
            deliveryAddress: paymentData.orderDetails.deliveryAddress,
          }
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create Razorpay order');
      }

      const orderData = await response.json();
      return orderData;
    } catch (error) {
      console.error('Error creating Razorpay order:', error);
      throw error;
    }
  },

  // Verify payment
  async verifyPayment(paymentData: RazorpayResponse): Promise<boolean> {
    try {
      const response = await fetch('https://forefight-health-backend-tharun9494-tharun9494s-projects.vercel.app/api/verify-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentData),
      });

      if (!response.ok) {
        throw new Error('Payment verification failed');
      }

      const result = await response.json();
      return result.verified === true;
    } catch (error) {
      console.error('Error verifying payment:', error);
      throw error;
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
  getPaymentMethods() {
    return [
      {
        id: 'razorpay',
        name: 'Credit/Debit Card',
        description: 'Pay securely with your card',
        icon: '💳',
        enabled: true,
      },
      {
        id: 'upi',
        name: 'UPI',
        description: 'Pay with UPI apps',
        icon: '📱',
        enabled: true,
      },
      {
        id: 'netbanking',
        name: 'Net Banking',
        description: 'Pay with your bank account',
        icon: '🏦',
        enabled: true,
      },
      {
        id: 'wallet',
        name: 'Wallet',
        description: 'Pay with digital wallets',
        icon: '👛',
        enabled: true,
      },
      {
        id: 'cod',
        name: 'Cash on Delivery',
        description: 'Pay when you receive',
        icon: '💵',
        enabled: true,
      },
    ];
  },
};