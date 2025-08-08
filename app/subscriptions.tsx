import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Calendar, Clock, Pause, Play, CreditCard as Edit, Plus, Trash2, CircleAlert as AlertCircle } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { subscriptionService, Subscription } from '@/services/subscriptionService';
import { useAuth } from '@/contexts/AuthContext';

export default function SubscriptionsScreen() {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSubscriptions();
  }, [user]);

  const loadSubscriptions = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      let userSubscriptions: Subscription[] = [];
      
      try {
        userSubscriptions = await subscriptionService.getUserSubscriptions(user.uid);
      } catch (error) {
        console.log('Trying fallback method for subscriptions...');
        try {
          userSubscriptions = await subscriptionService.getUserSubscriptionsSimple(user.uid);
        } catch (fallbackError) {
          console.error('Both subscription methods failed:', fallbackError);
          userSubscriptions = [];
        }
      }
      
      setSubscriptions(userSubscriptions);
    } catch (error) {
      console.error('Error loading subscriptions:', error);
      Alert.alert('Error', 'Failed to load subscriptions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSubscriptionStatus = async (subscriptionId: string) => {
    try {
      await subscriptionService.toggleSubscriptionStatus(subscriptionId);
      await loadSubscriptions(); // Refresh the list
    } catch (error) {
      console.error('Error toggling subscription status:', error);
      Alert.alert('Error', 'Failed to update subscription status');
    }
  };

  const cancelSubscription = async (subscriptionId: string) => {
    Alert.alert(
      'Cancel Subscription',
      'Are you sure you want to cancel this subscription?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            try {
              await subscriptionService.deleteSubscription(subscriptionId);
              await loadSubscriptions(); // Refresh the list
              Alert.alert('Success', 'Subscription cancelled successfully');
            } catch (error) {
              console.error('Error cancelling subscription:', error);
              Alert.alert('Error', 'Failed to cancel subscription');
            }
          },
        },
      ]
    );
  };

  const getFrequencyText = (subscription: Subscription) => {
    if (subscription.frequency === 'daily') return 'Daily';
    if (subscription.frequency === 'weekly') {
      return `Weekly (${subscription.selectedDays?.join(', ') || 'All days'})`;
    }
    if (subscription.frequency === 'monthly') {
      return `Monthly (${subscription.monthlyDate}${getOrdinalSuffix(subscription.monthlyDate || 1)})`;
    }
    if (subscription.frequency === '6-month') {
      return '6-Month Plan (Daily)';
    }
    return subscription.frequency;
  };

  const getOrdinalSuffix = (num: number) => {
    const j = num % 10;
    const k = num % 100;
    if (j === 1 && k !== 11) return 'st';
    if (j === 2 && k !== 12) return 'nd';
    if (j === 3 && k !== 13) return 'rd';
    return 'th';
  };

  const getProgressPercentage = (subscription: Subscription) => {
    if (!subscription.totalDeliveries) return 0;
    return (subscription.deliveriesCompleted / subscription.totalDeliveries) * 100;
  };

  const getDaysUntilRenewal = (endDate: string) => {
    const end = new Date(endDate);
    const now = new Date();
    const diffTime = end.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <ArrowLeft size={24} color="#111827" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>My Subscriptions</Text>
            <View style={styles.placeholder} />
          </View>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.loadingText}>Loading subscriptions...</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Subscriptions</Text>
          <TouchableOpacity style={styles.addButton} onPress={() => router.push('/(tabs)/catalog')}>
            <Plus size={24} color="#2563EB" />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {subscriptions.length === 0 ? (
            <View style={styles.emptyState}>
              <Calendar size={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No Active Subscriptions</Text>
              <Text style={styles.emptyDescription}>
                Start a subscription to get regular milk deliveries
              </Text>
              <TouchableOpacity 
                style={styles.browseButton}
                onPress={() => router.push('/(tabs)/catalog')}
              >
                <Text style={styles.browseButtonText}>Browse Products</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.subscriptionsList}>
              {subscriptions.map((subscription) => (
                <View key={subscription.id} style={styles.subscriptionCard}>
                  <View style={styles.subscriptionHeader}>
                    <Image source={{ uri: subscription.productImage }} style={styles.productImage} />
                    <View style={styles.subscriptionInfo}>
                      <Text style={styles.productName}>{subscription.productName}</Text>
                      <Text style={styles.subscriptionDetails}>
                        {subscription.volume} × {subscription.quantity} • {getFrequencyText(subscription)}
                      </Text>
                      <Text style={styles.subscriptionPrice}>₹{subscription.price} per delivery</Text>
                    </View>
                    <View style={[
                      styles.statusBadge,
                      subscription.status === 'active' ? styles.activeBadge : styles.pausedBadge
                    ]}>
                      <Text style={[
                        styles.statusText,
                        subscription.status === 'active' ? styles.activeText : styles.pausedText
                      ]}>
                        {subscription.status === 'active' ? 'Active' : 'Paused'}
                      </Text>
                    </View>
                  </View>

                  {/* Next Delivery */}
                  <View style={styles.nextDeliveryContainer}>
                    <Calendar size={16} color="#2563EB" />
                    <Text style={styles.nextDeliveryText}>
                      Next delivery: {formatDate(subscription.nextDelivery)} at {subscription.deliveryTime}
                    </Text>
                  </View>

                  {/* Progress (for 6-month plans) */}
                  {subscription.totalDeliveries && (
                    <View style={styles.progressContainer}>
                      <View style={styles.progressHeader}>
                        <Text style={styles.progressText}>
                          {subscription.deliveriesCompleted} of {subscription.totalDeliveries} deliveries
                        </Text>
                        <Text style={styles.progressPercentage}>
                          {Math.round(getProgressPercentage(subscription))}%
                        </Text>
                      </View>
                      <View style={styles.progressBar}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${getProgressPercentage(subscription)}%` }
                          ]}
                        />
                      </View>
                      {subscription.endDate && (
                        <Text style={styles.renewalText}>
                          {getDaysUntilRenewal(subscription.endDate)} days until renewal
                        </Text>
                      )}
                    </View>
                  )}

                  {/* Action Buttons */}
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        subscription.status === 'active' ? styles.pauseButton : styles.resumeButton
                      ]}
                      onPress={() => toggleSubscriptionStatus(subscription.id!)}
                    >
                      {subscription.status === 'active' ? (
                        <Pause size={16} color="#F59E0B" />
                      ) : (
                        <Play size={16} color="#059669" />
                      )}
                      <Text style={[
                        styles.actionButtonText,
                        subscription.status === 'active' ? styles.pauseButtonText : styles.resumeButtonText
                      ]}>
                        {subscription.status === 'active' ? 'Pause' : 'Resume'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionButton}>
                      <Edit size={16} color="#2563EB" />
                      <Text style={styles.actionButtonText}>Edit</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionButton, styles.cancelButton]}
                      onPress={() => cancelSubscription(subscription.id!)}
                    >
                      <Trash2 size={16} color="#EF4444" />
                      <Text style={[styles.actionButtonText, styles.cancelButtonText]}>Cancel</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Quick Actions */}
                  <View style={styles.quickActions}>
                    <TouchableOpacity style={styles.quickActionButton}>
                      <Text style={styles.quickActionText}>Skip Next Delivery</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.quickActionButton}>
                      <Text style={styles.quickActionText}>Add One-Off Order</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Subscription Tips */}
          <View style={styles.tipsContainer}>
            <View style={styles.tipCard}>
              <AlertCircle size={20} color="#2563EB" />
              <View style={styles.tipContent}>
                <Text style={styles.tipTitle}>Subscription Tips</Text>
                <Text style={styles.tipText}>
                  • You can skip, pause, or modify deliveries up to 8 PM the day before
                </Text>
                <Text style={styles.tipText}>
                  • 6-month plans offer the best savings with 15% discount
                </Text>
                <Text style={styles.tipText}>
                  • Get notified 24 hours before each delivery
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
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
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  addButton: {
    padding: 8,
  },
  placeholder: {
    width: 40,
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
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  browseButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  browseButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  subscriptionsList: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 120,
  },
  subscriptionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  subscriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  subscriptionInfo: {
    flex: 1,
    marginLeft: 16,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  subscriptionDetails: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  subscriptionPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  activeBadge: {
    backgroundColor: '#D1FAE5',
  },
  pausedBadge: {
    backgroundColor: '#FEF3C7',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  activeText: {
    color: '#059669',
  },
  pausedText: {
    color: '#D97706',
  },
  nextDeliveryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#EBF8FF',
    borderRadius: 8,
  },
  nextDeliveryText: {
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '500',
    marginLeft: 8,
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 14,
    color: '#6B7280',
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 3,
  },
  renewalText: {
    fontSize: 12,
    color: '#F59E0B',
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    gap: 4,
  },
  pauseButton: {
    backgroundColor: '#FEF3C7',
  },
  resumeButton: {
    backgroundColor: '#D1FAE5',
  },
  cancelButton: {
    backgroundColor: '#FEF2F2',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  pauseButtonText: {
    color: '#D97706',
  },
  resumeButtonText: {
    color: '#059669',
  },
  cancelButtonText: {
    color: '#EF4444',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 8,
  },
  quickActionButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 8,
  },
  quickActionText: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '500',
  },
  tipsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 120,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tipContent: {
    flex: 1,
    marginLeft: 12,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
    lineHeight: 20,
  },
});