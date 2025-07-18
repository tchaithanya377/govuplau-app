import { 
  collection, 
  getDocs, 
  doc, 
  getDoc, 
  addDoc, 
  updateDoc, 
  query, 
  where, 
  Timestamp 
} from 'firebase/firestore';
import { db } from '@/config/firebase';

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  rating: number;
  reviews: number;
  sales: number;
  stock: number;
  sku: string;
  unit: string;
  weight: number;
  expiryDays: number;
  isActive: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  // Additional fields for UI compatibility
  image?: string;
  volume?: string;
  benefits?: string[];
  nutritionFacts?: {
    calories: number;
    protein: string;
    fat: string;
    carbs: string;
    calcium: string;
  };
  isPopular?: boolean;
  discount?: number;
}

export const productsService = {
  // Get all active products
  async getAllProducts(): Promise<Product[]> {
    try {
      const q = query(
        collection(db, 'products'),
        where('isActive', '==', true)
      );
      
      const querySnapshot = await getDocs(q);
      const products: Product[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        products.push({
          id: doc.id,
          name: data.name || '',
          category: data.category || '',
          description: data.description || '',
          price: data.price || 0,
          rating: data.rating || 0,
          reviews: data.reviews || 0,
          sales: data.sales || 0,
          stock: data.stock || 0,
          sku: data.sku || '',
          unit: data.unit || '',
          weight: data.weight || 0,
          expiryDays: data.expiryDays || 0,
          isActive: data.isActive || false,
          tags: data.tags || [],
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          // UI enhancements
          image: data.image || 'https://images.pexels.com/photos/236010/pexels-photo-236010.jpeg?auto=compress&cs=tinysrgb&w=400',
          volume: `${data.weight || 1}${data.unit === 'Litre' ? 'L' : data.unit || 'L'}`,
          benefits: data.benefits || ['Fresh daily delivery', 'Rich in calcium', 'High protein'],
          nutritionFacts: data.nutritionFacts || {
            calories: 60,
            protein: '3.2g',
            fat: '3.3g',
            carbs: '4.8g',
            calcium: '120mg',
          },
          isPopular: (data.sales || 0) > 50 || (data.rating || 0) > 4.5,
          discount: data.discount || 0,
        } as Product);
      });
      
      // Sort by createdAt in memory (newest first)
      return products.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      console.error('Error fetching products:', error);
      throw error;
    }
  },

  // Get product by ID
  async getProductById(productId: string): Promise<Product | null> {
    try {
      const docRef = doc(db, 'products', productId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: data.name || '',
          category: data.category || '',
          description: data.description || '',
          price: data.price || 0,
          rating: data.rating || 0,
          reviews: data.reviews || 0,
          sales: data.sales || 0,
          stock: data.stock || 0,
          sku: data.sku || '',
          unit: data.unit || '',
          weight: data.weight || 0,
          expiryDays: data.expiryDays || 0,
          isActive: data.isActive || false,
          tags: data.tags || [],
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          // UI enhancements
          image: data.image || 'https://images.pexels.com/photos/236010/pexels-photo-236010.jpeg?auto=compress&cs=tinysrgb&w=400',
          volume: `${data.weight || 1}${data.unit === 'Litre' ? 'L' : data.unit || 'L'}`,
          benefits: data.benefits || ['Fresh daily delivery', 'Rich in calcium', 'High protein'],
          nutritionFacts: data.nutritionFacts || {
            calories: 60,
            protein: '3.2g',
            fat: '3.3g',
            carbs: '4.8g',
            calcium: '120mg',
          },
          isPopular: (data.sales || 0) > 50 || (data.rating || 0) > 4.5,
          discount: data.discount || 0,
        } as Product;
      }
      return null;
    } catch (error) {
      console.error('Error fetching product:', error);
      throw error;
    }
  },

  // Get products by category
  async getProductsByCategory(category: string): Promise<Product[]> {
    try {
      const q = query(
        collection(db, 'products'),
        where('isActive', '==', true),
        where('category', '==', category)
      );
      
      const querySnapshot = await getDocs(q);
      const products: Product[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        products.push({
          id: doc.id,
          name: data.name || '',
          category: data.category || '',
          description: data.description || '',
          price: data.price || 0,
          rating: data.rating || 0,
          reviews: data.reviews || 0,
          sales: data.sales || 0,
          stock: data.stock || 0,
          sku: data.sku || '',
          unit: data.unit || '',
          weight: data.weight || 0,
          expiryDays: data.expiryDays || 0,
          isActive: data.isActive || false,
          tags: data.tags || [],
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          // UI enhancements
          image: data.image || 'https://images.pexels.com/photos/236010/pexels-photo-236010.jpeg?auto=compress&cs=tinysrgb&w=400',
          volume: `${data.weight || 1}${data.unit === 'Litre' ? 'L' : data.unit || 'L'}`,
          benefits: data.benefits || ['Fresh daily delivery', 'Rich in calcium', 'High protein'],
          nutritionFacts: data.nutritionFacts || {
            calories: 60,
            protein: '3.2g',
            fat: '3.3g',
            carbs: '4.8g',
            calcium: '120mg',
          },
          isPopular: (data.sales || 0) > 50 || (data.rating || 0) > 4.5,
          discount: data.discount || 0,
        } as Product);
      });
      
      // Sort by createdAt in memory
      return products.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      console.error('Error fetching products by category:', error);
      throw error;
    }
  },

  // Get popular products (based on sales and rating)
  async getPopularProducts(): Promise<Product[]> {
    try {
      const q = query(
        collection(db, 'products'),
        where('isActive', '==', true)
      );
      
      const querySnapshot = await getDocs(q);
      const products: Product[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        products.push({
          id: doc.id,
          name: data.name || '',
          category: data.category || '',
          description: data.description || '',
          price: data.price || 0,
          rating: data.rating || 0,
          reviews: data.reviews || 0,
          sales: data.sales || 0,
          stock: data.stock || 0,
          sku: data.sku || '',
          unit: data.unit || '',
          weight: data.weight || 0,
          expiryDays: data.expiryDays || 0,
          isActive: data.isActive || false,
          tags: data.tags || [],
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          // UI enhancements
          image: data.image || 'https://images.pexels.com/photos/236010/pexels-photo-236010.jpeg?auto=compress&cs=tinysrgb&w=400',
          volume: `${data.weight || 1}${data.unit === 'Litre' ? 'L' : data.unit || 'L'}`,
          benefits: data.benefits || ['Fresh daily delivery', 'Rich in calcium', 'High protein'],
          nutritionFacts: data.nutritionFacts || {
            calories: 60,
            protein: '3.2g',
            fat: '3.3g',
            carbs: '4.8g',
            calcium: '120mg',
          },
          isPopular: (data.sales || 0) > 50 || (data.rating || 0) > 4.5,
          discount: data.discount || 0,
        } as Product);
      });
      
      // Filter and sort popular products in memory
      const popularProducts = products
        .filter(product => product.sales > 0 || product.rating > 0) // Show products with some activity
        .sort((a, b) => {
          // Sort by sales first, then by rating
          if (b.sales !== a.sales) {
            return b.sales - a.sales;
          }
          return b.rating - a.rating;
        });
      
      return popularProducts.slice(0, 10); // Return top 10 popular products
    } catch (error) {
      console.error('Error fetching popular products:', error);
      throw error;
    }
  },

  // Search products
  async searchProducts(searchTerm: string): Promise<Product[]> {
    try {
      const q = query(
        collection(db, 'products'),
        where('isActive', '==', true)
      );
      
      const querySnapshot = await getDocs(q);
      const products: Product[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const searchLower = searchTerm.toLowerCase();
        
        // Check if search term matches name, description, or tags
        const matchesName = (data.name || '').toLowerCase().includes(searchLower);
        const matchesDescription = (data.description || '').toLowerCase().includes(searchLower);
        const matchesTags = (data.tags || []).some((tag: string) => 
          tag.toLowerCase().includes(searchLower)
        );
        const matchesSku = (data.sku || '').toLowerCase().includes(searchLower);
        
        if (matchesName || matchesDescription || matchesTags || matchesSku) {
          products.push({
            id: doc.id,
            name: data.name || '',
            category: data.category || '',
            description: data.description || '',
            price: data.price || 0,
            rating: data.rating || 0,
            reviews: data.reviews || 0,
            sales: data.sales || 0,
            stock: data.stock || 0,
            sku: data.sku || '',
            unit: data.unit || '',
            weight: data.weight || 0,
            expiryDays: data.expiryDays || 0,
            isActive: data.isActive || false,
            tags: data.tags || [],
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
            // UI enhancements
            image: data.image || 'https://images.pexels.com/photos/236010/pexels-photo-236010.jpeg?auto=compress&cs=tinysrgb&w=400',
            volume: `${data.weight || 1}${data.unit === 'Litre' ? 'L' : data.unit || 'L'}`,
            benefits: data.benefits || ['Fresh daily delivery', 'Rich in calcium', 'High protein'],
            nutritionFacts: data.nutritionFacts || {
              calories: 60,
              protein: '3.2g',
              fat: '3.3g',
              carbs: '4.8g',
              calcium: '120mg',
            },
            isPopular: (data.sales || 0) > 50 || (data.rating || 0) > 4.5,
            discount: data.discount || 0,
          } as Product);
        }
      });
      
      return products;
    } catch (error) {
      console.error('Error searching products:', error);
      throw error;
    }
  },

  // Add new product (admin function)
  async addProduct(productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const now = new Date();
      const docRef = await addDoc(collection(db, 'products'), {
        name: productData.name,
        category: productData.category,
        description: productData.description,
        price: productData.price,
        rating: productData.rating,
        reviews: productData.reviews,
        sales: productData.sales,
        stock: productData.stock,
        sku: productData.sku,
        unit: productData.unit,
        weight: productData.weight,
        expiryDays: productData.expiryDays,
        isActive: productData.isActive,
        tags: productData.tags,
        createdAt: Timestamp.fromDate(now),
        updatedAt: Timestamp.fromDate(now)
      });
      return docRef.id;
    } catch (error) {
      console.error('Error adding product:', error);
      throw error;
    }
  },

  // Update product
  async updateProduct(productId: string, updates: Partial<Product>): Promise<void> {
    try {
      const productRef = doc(db, 'products', productId);
      const updateData: any = { ...updates };
      delete updateData.id;
      delete updateData.createdAt;
      updateData.updatedAt = Timestamp.fromDate(new Date());
      
      await updateDoc(productRef, updateData);
    } catch (error) {
      console.error('Error updating product:', error);
      throw error;
    }
  },

  // Update product stock
  async updateStock(productId: string, newStock: number): Promise<void> {
    try {
      const productRef = doc(db, 'products', productId);
      await updateDoc(productRef, {
        stock: newStock,
        updatedAt: Timestamp.fromDate(new Date())
      });
    } catch (error) {
      console.error('Error updating stock:', error);
      throw error;
    }
  },

  // Add product rating
  async addProductRating(productId: string, rating: number): Promise<void> {
    try {
      const productRef = doc(db, 'products', productId);
      const productDoc = await getDoc(productRef);
      
      if (productDoc.exists()) {
        const currentData = productDoc.data();
        const currentRating = currentData.rating || 0;
        const currentReviews = currentData.reviews || 0;
        
        // Calculate new average rating
        const totalRatingPoints = (currentRating * currentReviews) + rating;
        const newReviews = currentReviews + 1;
        const newRating = totalRatingPoints / newReviews;
        
        await updateDoc(productRef, {
          rating: newRating,
          reviews: newReviews,
          updatedAt: Timestamp.fromDate(new Date())
        });
      }
    } catch (error) {
      console.error('Error adding product rating:', error);
      throw error;
    }
  },

  // Update product sales count
  async updateSales(productId: string, quantity: number): Promise<void> {
    try {
      const productRef = doc(db, 'products', productId);
      const productDoc = await getDoc(productRef);
      
      if (productDoc.exists()) {
        const currentSales = productDoc.data().sales || 0;
        await updateDoc(productRef, {
          sales: currentSales + quantity,
          updatedAt: Timestamp.fromDate(new Date())
        });
      }
    } catch (error) {
      console.error('Error updating sales:', error);
      throw error;
    }
  }
};