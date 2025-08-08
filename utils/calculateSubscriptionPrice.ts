// Centralized utility for calculating product and subscription pricing

export interface CalculatePriceInput {
  productPrice: number; // base price for the product (e.g., per litre)
  productWeight: number; // e.g., 1 for 1L, 0.5 for 500ml
  volume: '500ml' | '1L' | '2L';
  quantity: number;
  orderType: 'one-time' | 'subscribe';
  frequency?: 'weekly' | 'monthly' | '6-month';
  selectedDays?: string[];
}

export interface CalculatePriceResult {
  pricePerUnit: number;
  basePrice: number;
  deliveries: number;
  totalPrice: number;
  discountPercent: number;
  discountAmount: number;
  finalPrice: number;
  savings: number;
}

export function calculateSubscriptionPrice({
  productPrice,
  productWeight,
  volume,
  quantity,
  orderType,
  frequency,
  selectedDays = [],
}: CalculatePriceInput): CalculatePriceResult {
  // Calculate price per litre
  const pricePerLitre = productPrice / (productWeight || 1);

  // Volume conversion
  let volumeInLitres = 1;
  if (volume === '500ml') volumeInLitres = 0.5;
  else if (volume === '1L') volumeInLitres = 1;
  else if (volume === '2L') volumeInLitres = 2;

  const pricePerUnit = pricePerLitre * volumeInLitres;
  const basePrice = pricePerUnit * quantity;

  // Deliveries
  let deliveries = 1;
  let discountPercent = 0;
  if (orderType === 'subscribe') {
    switch (frequency) {
      case 'weekly':
        deliveries = (selectedDays.length || 1) * 4;
        discountPercent = 5;
        break;
      case 'monthly':
        deliveries = 30;
        discountPercent = 10;
        break;
      case '6-month':
        deliveries = 180;
        discountPercent = 15;
        break;
      default:
        deliveries = 1;
        discountPercent = 0;
    }
  }

  const totalPrice = basePrice * deliveries;
  const discountAmount = totalPrice * (discountPercent / 100);
  const finalPrice = totalPrice - discountAmount;
  const savings = discountAmount;

  return {
    pricePerUnit,
    basePrice,
    deliveries,
    totalPrice,
    discountPercent,
    discountAmount,
    finalPrice,
    savings,
  };
}
