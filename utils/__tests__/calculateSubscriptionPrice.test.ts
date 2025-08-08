import { calculateSubscriptionPrice, CalculatePriceInput } from '../calculateSubscriptionPrice';

describe('calculateSubscriptionPrice', () => {
  const baseProduct = {
    productPrice: 100, // ₹100 per litre
    productWeight: 1, // 1 litre
    volume: '1L' as const,
    quantity: 1,
  };

  describe('One-time orders', () => {
    it('should calculate correct price for one-time order', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'one-time',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.pricePerUnit).toBe(100);
      expect(result.basePrice).toBe(100);
      expect(result.deliveries).toBe(1);
      expect(result.totalPrice).toBe(100);
      expect(result.discountPercent).toBe(0);
      expect(result.discountAmount).toBe(0);
      expect(result.finalPrice).toBe(100);
      expect(result.savings).toBe(0);
    });

    it('should handle different volumes for one-time order', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        volume: '500ml',
        orderType: 'one-time',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.pricePerUnit).toBe(50); // 100 * 0.5
      expect(result.basePrice).toBe(50);
      expect(result.finalPrice).toBe(50);
    });

    it('should handle quantity changes for one-time order', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        quantity: 3,
        orderType: 'one-time',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.pricePerUnit).toBe(100);
      expect(result.basePrice).toBe(300); // 100 * 3
      expect(result.finalPrice).toBe(300);
    });
  });

  describe('Weekly subscriptions', () => {
    it('should calculate correct price for weekly subscription with 3 days', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: 'weekly',
        selectedDays: ['Monday', 'Wednesday', 'Friday'],
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.pricePerUnit).toBe(100);
      expect(result.basePrice).toBe(100);
      expect(result.deliveries).toBe(12); // 3 days * 4 weeks
      expect(result.totalPrice).toBe(1200); // 100 * 12
      expect(result.discountPercent).toBe(5);
      expect(result.discountAmount).toBe(60); // 1200 * 0.05
      expect(result.finalPrice).toBe(1140); // 1200 - 60
      expect(result.savings).toBe(60);
    });

    it('should handle weekly subscription with 1 day', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: 'weekly',
        selectedDays: ['Monday'],
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.deliveries).toBe(4); // 1 day * 4 weeks
      expect(result.totalPrice).toBe(400);
      expect(result.discountAmount).toBe(20); // 400 * 0.05
      expect(result.finalPrice).toBe(380);
    });

    it('should handle weekly subscription with different volume', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        volume: '2L',
        orderType: 'subscribe',
        frequency: 'weekly',
        selectedDays: ['Monday', 'Wednesday'],
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.pricePerUnit).toBe(200); // 100 * 2
      expect(result.basePrice).toBe(200);
      expect(result.deliveries).toBe(8); // 2 days * 4 weeks
      expect(result.totalPrice).toBe(1600); // 200 * 8
      expect(result.discountAmount).toBe(80); // 1600 * 0.05
      expect(result.finalPrice).toBe(1520);
    });
  });

  describe('Monthly subscriptions', () => {
    it('should calculate correct price for monthly subscription', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: 'monthly',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.deliveries).toBe(30);
      expect(result.totalPrice).toBe(3000); // 100 * 30
      expect(result.discountPercent).toBe(10);
      expect(result.discountAmount).toBe(300); // 3000 * 0.10
      expect(result.finalPrice).toBe(2700);
      expect(result.savings).toBe(300);
    });

    it('should handle monthly subscription with quantity', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        quantity: 2,
        orderType: 'subscribe',
        frequency: 'monthly',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.basePrice).toBe(200); // 100 * 2
      expect(result.totalPrice).toBe(6000); // 200 * 30
      expect(result.discountAmount).toBe(600); // 6000 * 0.10
      expect(result.finalPrice).toBe(5400);
    });
  });

  describe('6-month subscriptions', () => {
    it('should calculate correct price for 6-month subscription', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: '6-month',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.deliveries).toBe(180);
      expect(result.totalPrice).toBe(18000); // 100 * 180
      expect(result.discountPercent).toBe(15);
      expect(result.discountAmount).toBe(2700); // 18000 * 0.15
      expect(result.finalPrice).toBe(15300);
      expect(result.savings).toBe(2700);
    });

    it('should handle 6-month subscription with different volume', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        volume: '500ml',
        orderType: 'subscribe',
        frequency: '6-month',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.pricePerUnit).toBe(50); // 100 * 0.5
      expect(result.totalPrice).toBe(9000); // 50 * 180
      expect(result.discountAmount).toBe(1350); // 9000 * 0.15
      expect(result.finalPrice).toBe(7650);
    });
  });

  describe('Edge cases', () => {
    it('should handle zero quantity', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        quantity: 0,
        orderType: 'one-time',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.basePrice).toBe(0);
      expect(result.totalPrice).toBe(0);
      expect(result.finalPrice).toBe(0);
    });

    it('should handle zero product weight', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        productWeight: 0,
        orderType: 'one-time',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.pricePerUnit).toBe(100); // Uses fallback of 1
      expect(result.finalPrice).toBe(100);
    });

    it('should handle weekly subscription with no selected days', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: 'weekly',
        selectedDays: [],
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.deliveries).toBe(4); // Uses fallback of 1 day
      expect(result.totalPrice).toBe(400);
      expect(result.discountAmount).toBe(20);
    });

    it('should handle large quantities', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        quantity: 100,
        orderType: 'subscribe',
        frequency: 'monthly',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.basePrice).toBe(10000); // 100 * 100
      expect(result.totalPrice).toBe(300000); // 10000 * 30
      expect(result.discountAmount).toBe(30000); // 300000 * 0.10
      expect(result.finalPrice).toBe(270000);
    });
  });

  describe('Price per delivery calculations', () => {
    it('should calculate correct price per delivery for weekly subscription', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: 'weekly',
        selectedDays: ['Monday', 'Wednesday', 'Friday'],
      };

      const result = calculateSubscriptionPrice(input);

      const pricePerDelivery = result.finalPrice / result.deliveries;
      expect(pricePerDelivery).toBe(95); // 1140 / 12
    });

    it('should calculate correct price per delivery for monthly subscription', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: 'monthly',
      };

      const result = calculateSubscriptionPrice(input);

      const pricePerDelivery = result.finalPrice / result.deliveries;
      expect(pricePerDelivery).toBe(90); // 2700 / 30
    });

    it('should calculate correct price per delivery for 6-month subscription', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: '6-month',
      };

      const result = calculateSubscriptionPrice(input);

      const pricePerDelivery = result.finalPrice / result.deliveries;
      expect(pricePerDelivery).toBe(85); // 15300 / 180
    });
  });

  describe('Savings calculations', () => {
    it('should show no savings for one-time orders', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'one-time',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.savings).toBe(0);
      expect(result.discountPercent).toBe(0);
    });

    it('should show correct savings for weekly subscription', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: 'weekly',
        selectedDays: ['Monday', 'Wednesday'],
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.savings).toBe(40); // 800 * 0.05
      expect(result.discountPercent).toBe(5);
    });

    it('should show correct savings for monthly subscription', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: 'monthly',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.savings).toBe(300); // 3000 * 0.10
      expect(result.discountPercent).toBe(10);
    });

    it('should show correct savings for 6-month subscription', () => {
      const input: CalculatePriceInput = {
        ...baseProduct,
        orderType: 'subscribe',
        frequency: '6-month',
      };

      const result = calculateSubscriptionPrice(input);

      expect(result.savings).toBe(2700); // 18000 * 0.15
      expect(result.discountPercent).toBe(15);
    });
  });
});
