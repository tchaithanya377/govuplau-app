import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Search, Star, Plus } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { productsService, Product } from '@/services/productsService';
import { useApp } from '@/contexts/AppContext';

export default function ProductsScreen() {
  const { t, colors, isDarkMode } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Available categories
  const categories = [t('all'), t('milk'), t('organic'), t('a2'), t('flavored')];

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [searchQuery, selectedCategory, products]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const fetchedProducts = await productsService.getAllProducts();
      setProducts(fetchedProducts);
    } catch (error) {
      console.error('Error loading products:', error);
      Alert.alert('Error', 'Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = () => {
    let filtered = products;

    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(product => 
        product.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    setFilteredProducts(filtered);
  };

  const handleProductPress = (product: Product) => {
    router.push(`/product/${product.id}`);
  };

  const clearSearch = () => {
    setSearchQuery('');
  };

  const formatPrice = (price: number) => {
    return `₹${price}`;
  };

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { text: t('outOfStock'), color: colors.error };
    if (stock < 10) return { text: t('lowStock'), color: colors.warning };
    return { text: t('inStock'), color: colors.success };
  };

  const dynamicStyles = createStyles(colors, isDarkMode);

  if (loading) {
    return (
      <View style={dynamicStyles.container}>
        <StatusBar style={isDarkMode ? "light" : "dark"} />
        <SafeAreaView style={dynamicStyles.safeArea}>
          <View style={dynamicStyles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={dynamicStyles.loadingText}>{t('loading')}</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <SafeAreaView style={dynamicStyles.safeArea}>
        {/* Header */}
        <View style={dynamicStyles.header}>
          <Text style={dynamicStyles.title}>{t('products')}</Text>
          <Text style={dynamicStyles.subtitle}>{t('chooseFavoriteMilk')}</Text>
        </View>

        {/* Search Bar */}
        <View style={dynamicStyles.searchContainer}>
          <View style={dynamicStyles.searchBar}>
            <Search size={18} color={colors.textSecondary} />
            <TextInput
              style={dynamicStyles.searchInput}
              placeholder={t('searchMilkProducts')}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={colors.placeholder}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={clearSearch} style={dynamicStyles.clearButton}>
                <Text style={dynamicStyles.clearButtonText}>×</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Category Filter */}
        <View style={dynamicStyles.categoryContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  dynamicStyles.categoryButton,
                  selectedCategory === category && dynamicStyles.categoryButtonActive
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text style={[
                  dynamicStyles.categoryButtonText,
                  selectedCategory === category && dynamicStyles.categoryButtonTextActive
                ]}>
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Results Count */}
        <View style={dynamicStyles.resultsContainer}>
          <Text style={dynamicStyles.resultsText}>
            {filteredProducts.length} {filteredProducts.length !== 1 ? t('productsFound') : t('productFound')}
          </Text>
        </View>

        {/* Products List */}
        <ScrollView 
          style={dynamicStyles.productsContainer} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={dynamicStyles.productsContent}
        >
          {filteredProducts.length === 0 ? (
            <View style={dynamicStyles.emptyState}>
              <Text style={dynamicStyles.emptyTitle}>{t('noProductsFound')}</Text>
              <Text style={dynamicStyles.emptyDescription}>
                {t('adjustSearchFilter')}
              </Text>
            </View>
          ) : (
            filteredProducts.map((product) => {
              const stockStatus = getStockStatus(product.stock);
              
              return (
                <TouchableOpacity 
                  key={product.id} 
                  style={dynamicStyles.productCard} 
                  onPress={() => handleProductPress(product)}
                  activeOpacity={0.7}
                >
                  <View style={dynamicStyles.productImageContainer}>
                    <Image source={{ uri: product.image }} style={dynamicStyles.productImage} />
                    {product.isPopular && (
                      <View style={dynamicStyles.popularBadge}>
                        <Text style={dynamicStyles.popularText}>{t('popular')}</Text>
                      </View>
                    )}
                    {product.discount > 0 && (
                      <View style={dynamicStyles.discountBadge}>
                        <Text style={dynamicStyles.discountText}>{product.discount}% {t('off')}</Text>
                      </View>
                    )}
                    <View style={[dynamicStyles.stockBadge, { backgroundColor: stockStatus.color }]}>
                      <Text style={dynamicStyles.stockText}>{stockStatus.text}</Text>
                    </View>
                  </View>
                  
                  <View style={dynamicStyles.productInfo}>
                    <Text style={dynamicStyles.productName}>{product.name}</Text>
                    <Text style={dynamicStyles.productVolume}>{product.volume}</Text>
                    <Text style={dynamicStyles.productSku}>SKU: {product.sku}</Text>
                    
                    <View style={dynamicStyles.ratingContainer}>
                      <Star size={14} color={colors.accent} fill={colors.accent} />
                      <Text style={dynamicStyles.rating}>
                        {product.rating > 0 ? product.rating.toFixed(1) : 'New'}
                      </Text>
                      <Text style={dynamicStyles.reviews}>
                        ({product.reviews} {product.reviews === 1 ? 'review' : 'reviews'})
                      </Text>
                    </View>
                    
                    <Text style={dynamicStyles.productDescription} numberOfLines={2}>
                      {product.description}
                    </Text>

                    {/* Tags */}
                    {product.tags.length > 0 && (
                      <View style={dynamicStyles.tagsContainer}>
                        {product.tags.slice(0, 2).map((tag, index) => (
                          <View key={index} style={dynamicStyles.tag}>
                            <Text style={dynamicStyles.tagText}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                    
                    <View style={dynamicStyles.productFooter}>
                      <View style={dynamicStyles.priceContainer}>
                        <Text style={dynamicStyles.productPrice}>{formatPrice(product.price)}</Text>
                        <Text style={dynamicStyles.priceUnit}>{t('per')} {product.unit}</Text>
                        <Text style={dynamicStyles.stockCount}>Stock: {product.stock}</Text>
                      </View>
                      
                      <TouchableOpacity 
                        style={[
                          dynamicStyles.addButton,
                          product.stock === 0 && dynamicStyles.addButtonDisabled
                        ]}
                        onPress={() => handleProductPress(product)}
                        disabled={product.stock === 0}
                      >
                        <Plus size={16} color="#FFFFFF" />
                        <Text style={dynamicStyles.addButtonText}>
                          {product.stock === 0 ? t('outOfStock') : t('add')}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Sales info */}
                    {product.sales > 0 && (
                      <Text style={dynamicStyles.salesInfo}>{product.sales} {t('sold')}</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textSecondary,
  },
  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  searchContainer: {
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: colors.text,
  },
  clearButton: {
    padding: 4,
  },
  clearButtonText: {
    fontSize: 18,
    color: colors.textSecondary,
    fontWeight: '300',
  },
  categoryContainer: {
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.input,
    marginRight: 8,
  },
  categoryButtonActive: {
    backgroundColor: colors.primary,
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  categoryButtonTextActive: {
    color: '#FFFFFF',
  },
  resultsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  resultsText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  productsContainer: {
    flex: 1,
  },
  productsContent: {
    padding: 20,
    paddingBottom: 120,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  productCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.08,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  productImageContainer: {
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 180,
  },
  popularBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#EA580C',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  discountBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#059669',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  discountText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  stockBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  stockText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  productInfo: {
    padding: 16,
  },
  productName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  productVolume: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  productSku: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  rating: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
    marginLeft: 4,
  },
  reviews: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  productDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 6,
  },
  tag: {
    backgroundColor: isDarkMode ? colors.border : '#EBF8FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '500',
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceContainer: {
    flex: 1,
  },
  productPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.secondary,
  },
  priceUnit: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  stockCount: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
  },
  addButtonDisabled: {
    backgroundColor: colors.textMuted,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  salesInfo: {
    fontSize: 11,
    color: colors.secondary,
    fontWeight: '500',
    textAlign: 'right',
  },
});