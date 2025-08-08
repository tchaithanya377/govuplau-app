import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import {
  Star,
  Gift,
  Users,
  Share2,
  Trophy,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  Minus,
  Copy,
  Crown,
  Flame,
  Target,
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/contexts/AuthContext';
import { rewardsService } from '@/services/rewardsService';
import { PointsRules } from '@/services/pointsRulesService';
import { useApp } from '@/contexts/AppContext';

export default function RewardsScreen() {
  const { user, userProfile, refreshUserProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const [selectedTab, setSelectedTab] = useState('overview');
  const [convertAmount, setConvertAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [walletTransactions, setWalletTransactions] = useState([]);
  const [pointsTransactions, setPointsTransactions] = useState([]);
  const [pointsRules, setPointsRules] = useState<PointsRules | null>(null);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const [walletTxns, pointsTxns, rules] = await Promise.all([
        rewardsService.getWalletTransactions(user.uid),
        rewardsService.getPointsTransactions(user.uid),
        rewardsService.getPointsRules()
      ]);
      setWalletTransactions(walletTxns.slice(0, 10)); // Show last 10
      setPointsTransactions(pointsTxns.slice(0, 10)); // Show last 10
      setPointsRules(rules);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      loadData(),
      refreshUserProfile()
    ]);
    setRefreshing(false);
  };

  // Get tier-specific rates (keeping tier benefits but using Firebase rules for base rates)
  const getTierMultiplier = (tier: string) => {
    switch (tier) {
      case 'Gold': return 1.5; // 50% bonus
      case 'Silver': return 1.2; // 20% bonus
      default: return 1.0; // Bronze - base rate
    }
  };

  const getTierConfig = (tier: string) => {
    const baseConfig = {
      Bronze: { color: '#CD7F32', bgColor: '#FDF2E9' },
      Silver: { color: '#C0C0C0', bgColor: '#F8FAFC' },
      Gold: { color: '#FFD700', bgColor: '#FFFBEB' },
    };
    
    const tierMultiplier = getTierMultiplier(tier);
    const baseEarningRate = pointsRules?.earningRate || 1;
    const baseRedemptionRate = pointsRules?.redemptionRate || 10;
    
    return {
      ...baseConfig[tier || 'Bronze'],
      conversionRate: Math.floor(baseRedemptionRate / tierMultiplier),
      pointsRate: Math.floor(baseEarningRate * tierMultiplier),
    };
  };

  const currentTier = getTierConfig(userProfile?.tier || 'Bronze');

  // Redemption options
  const redemptionOptions = [
    { 
      id: 1, 
      title: '₹5 Cash Credit', 
      points: currentTier.conversionRate * 5, 
      available: (userProfile?.points || 0) >= (currentTier.conversionRate * 5) 
    },
    { 
      id: 2, 
      title: '₹10 Cash Credit', 
      points: currentTier.conversionRate * 10, 
      available: (userProfile?.points || 0) >= (currentTier.conversionRate * 10) 
    },
    { 
      id: 3, 
      title: '₹25 Cash Credit', 
      points: currentTier.conversionRate * 25, 
      available: (userProfile?.points || 0) >= (currentTier.conversionRate * 25) 
    },
    { 
      id: 4, 
      title: 'Free A2 Milk Upgrade', 
      points: pointsRules?.minRedemption || 100, 
      available: (userProfile?.points || 0) >= (pointsRules?.minRedemption || 100) 
    },
  ];

  const handleConvertPoints = async () => {
    if (!user || !userProfile || !pointsRules) return;

    const points = parseInt(convertAmount);
    if (!points || points < pointsRules.minRedemption) {
      Alert.alert('Invalid Amount', `Minimum conversion is ${pointsRules.minRedemption} points`);
      return;
    }

    if (points > pointsRules.maxRedemption) {
      Alert.alert('Invalid Amount', `Maximum conversion is ${pointsRules.maxRedemption} points`);
      return;
    }

    if (points > userProfile.points) {
      Alert.alert('Insufficient Points', 'You don\'t have enough points for this conversion.');
      return;
    }

    const money = points / pointsRules.redemptionRate;
    Alert.alert(
      'Convert Points',
      `Convert ${points} points to ₹${money.toFixed(2)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Convert',
          onPress: async () => {
            try {
              setLoading(true);
              await rewardsService.convertPointsToWallet(user.uid, points);
              Alert.alert('Success!', `₹${money.toFixed(2)} has been added to your wallet.`);
              setConvertAmount('');
              await Promise.all([loadData(), refreshUserProfile()]);
            } catch (error) {
              Alert.alert('Error', error.message || 'Failed to convert points. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleWithdrawMoney = async () => {
    if (!user || !userProfile) return;

    const amount = parseFloat(withdrawAmount);
    if (!amount || amount < 10) {
      Alert.alert('Invalid Amount', 'Minimum withdrawal is ₹10');
      return;
    }

    if (amount > userProfile.walletBalance) {
      Alert.alert('Insufficient Balance', 'You don\'t have enough balance for this withdrawal.');
      return;
    }

    Alert.alert(
      'Withdraw Money',
      `Withdraw ₹${amount.toFixed(2)} to your bank account?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          onPress: async () => {
            try {
              setLoading(true);
              await rewardsService.deductFromWallet(user.uid, amount, 'Bank withdrawal');
              Alert.alert('Success!', `₹${amount.toFixed(2)} withdrawal request submitted. It will be processed within 24 hours.`);
              setWithdrawAmount('');
              await Promise.all([loadData(), refreshUserProfile()]);
            } catch (error) {
              Alert.alert('Error', 'Failed to process withdrawal. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleRedeemReward = async (item) => {
    if (!user || !userProfile || !item.available) {
      Alert.alert('Insufficient Points', `You need ${item.points} points to redeem this reward.`);
      return;
    }

    Alert.alert(
      'Redeem Reward',
      `Redeem ${item.title} for ${item.points} points?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Redeem',
          onPress: async () => {
            try {
              setLoading(true);
              await rewardsService.redeemPoints(user.uid, item.points, `Redeemed: ${item.title}`);
              Alert.alert('Success!', `${item.title} has been redeemed and will be applied to your next order.`);
              await Promise.all([loadData(), refreshUserProfile()]);
            } catch (error) {
              Alert.alert('Error', 'Failed to redeem reward. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const copyReferralCode = () => {
    if (userProfile?.referralCode) {
      Alert.alert('Copied!', `Referral code ${userProfile.referralCode} copied to clipboard.`);
    }
  };

  const shareReferralCode = () => {
    Alert.alert(t('shareCode'), 'Opening share options...');
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', { 
      day: 'numeric', 
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const dynamicStyles = createStyles(colors, isDarkMode);

  if (!user || !userProfile) {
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
          <Text style={dynamicStyles.title}>{t('rewardsWallet')}</Text>
          <Text style={dynamicStyles.subtitle}>{t('earnPointsConvertMoney')}</Text>
        </View>

        {/* Tab Navigation */}
        <View style={dynamicStyles.tabContainer}>
          <TouchableOpacity
            style={[dynamicStyles.tab, selectedTab === 'overview' && dynamicStyles.activeTab]}
            onPress={() => setSelectedTab('overview')}
          >
            <Star size={18} color={selectedTab === 'overview' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[dynamicStyles.tabText, selectedTab === 'overview' && dynamicStyles.activeTabText]}>
              {t('overview')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[dynamicStyles.tab, selectedTab === 'wallet' && dynamicStyles.activeTab]}
            onPress={() => setSelectedTab('wallet')}
          >
            <Wallet size={18} color={selectedTab === 'wallet' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[dynamicStyles.tabText, selectedTab === 'wallet' && dynamicStyles.activeTabText]}>
              {t('wallet')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[dynamicStyles.tab, selectedTab === 'redeem' && dynamicStyles.activeTab]}
            onPress={() => setSelectedTab('redeem')}
          >
            <Gift size={18} color={selectedTab === 'redeem' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[dynamicStyles.tabText, selectedTab === 'redeem' && dynamicStyles.activeTabText]}>
              {t('redeem')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[dynamicStyles.tab, selectedTab === 'referrals' && dynamicStyles.activeTab]}
            onPress={() => setSelectedTab('referrals')}
          >
            <Users size={18} color={selectedTab === 'referrals' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[dynamicStyles.tabText, selectedTab === 'referrals' && dynamicStyles.activeTabText]}>
              {t('referrals')}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={dynamicStyles.content} 
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {selectedTab === 'overview' && (
            <View style={dynamicStyles.overviewContainer}>
              {/* Points & Wallet Balance */}
              <View style={dynamicStyles.balanceContainer}>
                <View style={dynamicStyles.pointsCard}>
                  <View style={dynamicStyles.balanceHeader}>
                    <Star size={24} color={colors.accent} fill={colors.accent} />
                    <View style={dynamicStyles.balanceInfo}>
                      <Text style={dynamicStyles.balanceTitle}>{t('points')}</Text>
                      <Text style={dynamicStyles.balanceAmount}>{userProfile.points ? userProfile.points.toLocaleString() : '0'}</Text>
                    </View>
                  </View>
                </View>
                
                <View style={dynamicStyles.walletCard}>
                  <View style={dynamicStyles.balanceHeader}>
                    <Wallet size={24} color={colors.secondary} />
                    <View style={dynamicStyles.balanceInfo}>
                      <Text style={dynamicStyles.balanceTitle}>{t('wallet')}</Text>
                      <Text style={dynamicStyles.walletAmount}>₹{userProfile.walletBalance ? userProfile.walletBalance.toFixed(2) : '0.00'}</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Current Tier */}
              <View style={[dynamicStyles.tierCard, { backgroundColor: isDarkMode ? colors.border : currentTier.bgColor }]}>
                <View style={dynamicStyles.tierHeader}>
                  <Crown size={24} color={currentTier.color} />
                  <Text style={[dynamicStyles.tierTitle, { color: currentTier.color }]}>
                    {userProfile.tier} {t('member')}
                  </Text>
                </View>
                
                <View style={dynamicStyles.tierBenefits}>
                  <Text style={dynamicStyles.tierPerk}>• {currentTier.pointsRate} points per ₹1 spent</Text>
                  <Text style={dynamicStyles.tierPerk}>• {currentTier.conversionRate} points = ₹1 conversion</Text>
                  <Text style={dynamicStyles.tierPerk}>• {userProfile.tier === 'Gold' ? 'Always free delivery' : userProfile.tier === 'Silver' ? 'Free delivery ≥₹100' : 'Standard delivery fees'}</Text>
                </View>
              </View>

              {/* Quick Stats */}
              <View style={dynamicStyles.statsContainer}>
                <View style={dynamicStyles.statCard}>
                  <Trophy size={24} color={colors.accent} />
                  <Text style={dynamicStyles.statValue}>{userProfile.tier}</Text>
                  <Text style={dynamicStyles.statLabel}>{t('tier')}</Text>
                </View>
                <View style={dynamicStyles.statCard}>
                  <Users size={24} color={colors.secondary} />
                  <Text style={dynamicStyles.statValue}>{userProfile.totalReferrals ? userProfile.totalReferrals : 0}</Text>
                  <Text style={dynamicStyles.statLabel}>{t('referrals')}</Text>
                </View>
                <View style={dynamicStyles.statCard}>
                  <Gift size={24} color={colors.primary} />
                  <Text style={dynamicStyles.statValue}>{Math.floor((userProfile.points ? userProfile.points : 0) / (pointsRules?.redemptionRate ? pointsRules.redemptionRate : 10))}</Text>
                  <Text style={dynamicStyles.statLabel}>₹ {t('available')}</Text>
                </View>
              </View>

              {/* How to Earn Points */}
              <View style={dynamicStyles.earningGuide}>
                <Text style={dynamicStyles.sectionTitle}>{t('howToEarnPoints')}</Text>
                <View style={dynamicStyles.earningItem}>
                  <Text style={dynamicStyles.earningTitle}>{t('everyPurchase')}</Text>
                  <Text style={dynamicStyles.earningPoints}>{currentTier.pointsRate} pts per ₹1</Text>
                </View>
                <View style={dynamicStyles.earningItem}>
                  <Text style={dynamicStyles.earningTitle}>{t('successfulReferral')}</Text>
                  <Text style={dynamicStyles.earningPoints}>500 pts</Text>
                </View>
                <View style={dynamicStyles.earningItem}>
                  <Text style={dynamicStyles.earningTitle}>{t('pointsToMoney')}</Text>
                  <Text style={dynamicStyles.earningPoints}>{pointsRules?.redemptionRate ? pointsRules.redemptionRate : 10} pts = ₹1</Text>
                </View>
              </View>
            </View>
          )}

          {selectedTab === 'wallet' && (
            <View style={dynamicStyles.walletContainer}>
              {/* Wallet Balance */}
              <View style={dynamicStyles.walletBalanceCard}>
                <View style={dynamicStyles.walletBalanceHeader}>
                  <Wallet size={32} color={colors.secondary} />
                  <View style={dynamicStyles.walletBalanceInfo}>
                    <Text style={dynamicStyles.walletBalanceTitle}>{t('walletBalance')}</Text>
                    <Text style={dynamicStyles.walletBalanceAmount}>₹{userProfile.walletBalance ? userProfile.walletBalance.toFixed(2) : '0.00'}</Text>
                  </View>
                </View>
              </View>

              {/* Convert Points to Money */}
              <View style={dynamicStyles.conversionCard}>
                <Text style={dynamicStyles.sectionTitle}>{t('convertPointsToMoney')}</Text>
                <Text style={dynamicStyles.conversionRate}>
                  {t('currentRate')}: {pointsRules?.redemptionRate ? pointsRules.redemptionRate : 10} points = ₹1
                </Text>
                
                <View style={dynamicStyles.conversionInput}>
                  <TextInput
                    style={dynamicStyles.input}
                    placeholder={`Min ${pointsRules?.minRedemption ? pointsRules.minRedemption : 100} points`}
                    value={convertAmount}
                    onChangeText={setConvertAmount}
                    keyboardType="numeric"
                    placeholderTextColor={colors.placeholder}
                  />
                  <Text style={dynamicStyles.conversionPreview}>
                    = ₹{convertAmount ? (parseInt(convertAmount) / (pointsRules?.redemptionRate ? pointsRules.redemptionRate : 10)).toFixed(2) : '0.00'}
                  </Text>
                </View>
                
                <TouchableOpacity 
                  style={[dynamicStyles.convertButton, loading && dynamicStyles.buttonDisabled]} 
                  onPress={handleConvertPoints}
                  disabled={loading}
                >
                  <ArrowUpRight size={16} color="#FFFFFF" />
                  <Text style={dynamicStyles.convertButtonText}>{t('convertToWallet')}</Text>
                </TouchableOpacity>
              </View>

              {/* Withdraw Money */}
              <View style={dynamicStyles.withdrawCard}>
                <Text style={dynamicStyles.sectionTitle}>{t('withdrawToBank')}</Text>
                <Text style={dynamicStyles.withdrawNote}>
                  {t('minimumWithdrawal')}
                </Text>
                
                <View style={dynamicStyles.withdrawInput}>
                  <TextInput
                    style={dynamicStyles.input}
                    placeholder="Enter amount (₹10 min)"
                    value={withdrawAmount}
                    onChangeText={setWithdrawAmount}
                    keyboardType="numeric"
                    placeholderTextColor={colors.placeholder}
                  />
                </View>
                
                <TouchableOpacity 
                  style={[dynamicStyles.withdrawButton, loading && dynamicStyles.buttonDisabled]} 
                  onPress={handleWithdrawMoney}
                  disabled={loading}
                >
                  <ArrowDownLeft size={16} color="#FFFFFF" />
                  <Text style={dynamicStyles.withdrawButtonText}>{t('withdrawMoney')}</Text>
                </TouchableOpacity>
              </View>

              {/* Transaction History */}
              <View style={dynamicStyles.transactionHistory}>
                <Text style={dynamicStyles.sectionTitle}>{t('recentTransactions')}</Text>
                {walletTransactions.length === 0 ? (
                  <Text style={dynamicStyles.emptyText}>{t('noTransactionsYet')}</Text>
                ) : (
                  walletTransactions.map((transaction, index) => (
                    <View key={index} style={dynamicStyles.transactionCard}>
                      <View style={[
                        dynamicStyles.transactionIcon,
                        transaction.type === 'credit' ? dynamicStyles.creditIcon : dynamicStyles.debitIcon
                      ]}>
                        {transaction.type === 'credit' ? (
                          <Plus size={16} color={colors.secondary} />
                        ) : (
                          <Minus size={16} color={colors.error} />
                        )}
                      </View>
                      <View style={dynamicStyles.transactionInfo}>
                        <Text style={dynamicStyles.transactionDescription}>{transaction.description}</Text>
                        <Text style={dynamicStyles.transactionDate}>{formatDate(transaction.timestamp)}</Text>
                      </View>
                      <Text style={[
                        dynamicStyles.transactionAmount,
                        transaction.type === 'credit' ? dynamicStyles.creditAmount : dynamicStyles.debitAmount
                      ]}>
                        {transaction.type === 'credit' ? '+' : '-'}₹{transaction.amount.toFixed(2)}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </View>
          )}

          {selectedTab === 'redeem' && (
            <View style={dynamicStyles.redeemContainer}>
              <Text style={dynamicStyles.sectionTitle}>{t('redeemYourPoints')}</Text>
              <Text style={dynamicStyles.sectionSubtitle}>
                You have {userProfile.points ? userProfile.points.toLocaleString() : '0'} points {t('available')}
              </Text>

              {redemptionOptions.map((item) => (
                <View key={item.id} style={dynamicStyles.redeemCard}>
                  <Gift size={24} color={colors.accent} />
                  <View style={dynamicStyles.redeemInfo}>
                    <Text style={dynamicStyles.redeemTitle}>{item.title}</Text>
                    <View style={dynamicStyles.redeemMeta}>
                      <Star size={16} color={colors.accent} fill={colors.accent} />
                      <Text style={dynamicStyles.redeemPoints}>{item.points.toLocaleString()} points</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[
                      dynamicStyles.redeemButton,
                      !item.available && dynamicStyles.redeemButtonDisabled
                    ]}
                    onPress={() => handleRedeemReward(item)}
                    disabled={!item.available || loading}
                  >
                    <Text style={[
                      dynamicStyles.redeemButtonText,
                      !item.available && dynamicStyles.redeemButtonTextDisabled
                    ]}>
                      {item.available ? t('redeem') : 'Need More'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {selectedTab === 'referrals' && (
            <View style={dynamicStyles.referralsContainer}>
              {/* Referral Code */}
              <View style={dynamicStyles.referralCodeCard}>
                <Text style={dynamicStyles.referralTitle}>{t('yourReferralCode')}</Text>
                <View style={dynamicStyles.referralCodeContainer}>
                  <Text style={dynamicStyles.referralCodeText}>{userProfile.referralCode ? userProfile.referralCode : 'GOVUP123'}</Text>
                  <TouchableOpacity style={dynamicStyles.copyButton} onPress={copyReferralCode}>
                    <Copy size={16} color={colors.primary} />
                  </TouchableOpacity>
                </View>
                <Text style={dynamicStyles.referralDescription}>
                  Share this code with friends and both of you earn 500 points when they make their first order!
                </Text>
                <TouchableOpacity style={dynamicStyles.shareButton} onPress={shareReferralCode}>
                  <Share2 size={16} color="#FFFFFF" />
                  <Text style={dynamicStyles.shareButtonText}>{t('shareCode')}</Text>
                </TouchableOpacity>
              </View>

              {/* Referral Stats */}
              <View style={dynamicStyles.referralStats}>
                <View style={dynamicStyles.referralStatItem}>
                  <Text style={dynamicStyles.referralStatValue}>{userProfile.totalReferrals ? userProfile.totalReferrals : 0}</Text>
                  <Text style={dynamicStyles.referralStatLabel}>{t('friendsInvited')}</Text>
                </View>
                <View style={dynamicStyles.referralStatItem}>
                  <Text style={dynamicStyles.referralStatValue}>{(userProfile.totalReferrals ? userProfile.totalReferrals : 0) * 500}</Text>
                  <Text style={dynamicStyles.referralStatLabel}>Points Earned</Text>
                </View>
              </View>

              {/* Recent Points History */}
              <View style={dynamicStyles.pointsHistorySection}>
                <Text style={dynamicStyles.sectionTitle}>{t('recentPointsActivity')}</Text>
                {pointsTransactions.length === 0 ? (
                  <Text style={dynamicStyles.emptyText}>{t('noPointsActivity')}</Text>
                ) : (
                  pointsTransactions.map((transaction, index) => (
                    <View key={index} style={dynamicStyles.pointsHistoryCard}>
                      <View style={dynamicStyles.pointsHistoryInfo}>
                        <Text style={dynamicStyles.pointsHistoryDescription}>{transaction.description}</Text>
                        <Text style={dynamicStyles.pointsHistoryDate}>{formatDate(transaction.timestamp)}</Text>
                      </View>
                      <Text style={[
                        dynamicStyles.pointsHistoryAmount,
                        transaction.type === 'earned' ? dynamicStyles.earnedPoints : dynamicStyles.spentPoints
                      ]}>
                        {transaction.type === 'earned' ? '+' : '-'}{transaction.amount} pts
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </View>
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
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 8,
    marginHorizontal: 2,
    gap: 4,
  },
  activeTab: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  
  // Overview styles
  overviewContainer: {
    paddingBottom: 120,
  },
  balanceContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  pointsCard: {
    flex: 1,
    backgroundColor: isDarkMode ? colors.card : '#FFFBEB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? colors.border : '#FDE68A',
  },
  walletCard: {
    flex: 1,
    backgroundColor: isDarkMode ? colors.card : '#ECFDF5',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? colors.border : '#A7F3D0',
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceInfo: {
    marginLeft: 12,
  },
  balanceTitle: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: isDarkMode ? colors.accent : '#B45309',
  },
  walletAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.secondary,
  },
  tierCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  tierTitle: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
    marginLeft: 12,
  },
  tierBenefits: {
    marginBottom: 8,
  },
  tierPerk: {
    fontSize: 14,
    color: colors.text,
    marginBottom: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  earningGuide: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  earningItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  earningTitle: {
    fontSize: 14,
    color: colors.text,
  },
  earningPoints: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },

  // Wallet styles
  walletContainer: {
    paddingBottom: 120,
  },
  walletBalanceCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  walletBalanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletBalanceInfo: {
    marginLeft: 16,
  },
  walletBalanceTitle: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  walletBalanceAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.secondary,
  },
  conversionCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  conversionRate: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  conversionInput: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: colors.input,
    color: colors.text,
  },
  conversionPreview: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.secondary,
  },
  convertButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.secondary,
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
  },
  convertButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  withdrawCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  withdrawNote: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  withdrawInput: {
    marginBottom: 16,
  },
  withdrawButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
  },
  withdrawButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  transactionHistory: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  creditIcon: {
    backgroundColor: isDarkMode ? colors.border : '#D1FAE5',
  },
  debitIcon: {
    backgroundColor: isDarkMode ? colors.border : '#FEE2E2',
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  transactionDescription: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  creditAmount: {
    color: colors.secondary,
  },
  debitAmount: {
    color: colors.error,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: 20,
  },

  // Redeem styles
  redeemContainer: {
    paddingBottom: 120,
  },
  redeemCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  redeemInfo: {
    flex: 1,
    marginLeft: 16,
  },
  redeemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  redeemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  redeemPoints: {
    fontSize: 14,
    color: isDarkMode ? colors.accent : '#B45309',
    fontWeight: '600',
  },
  redeemButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  redeemButtonDisabled: {
    backgroundColor: colors.border,
  },
  redeemButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  redeemButtonTextDisabled: {
    color: colors.textMuted,
  },

  // Referrals styles
  referralsContainer: {
    paddingBottom: 120,
  },
  referralCodeCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  referralTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  referralCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  referralCodeText: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 2,
  },
  copyButton: {
    padding: 8,
  },
  referralDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 25,
    paddingVertical: 12,
    gap: 8,
  },
  shareButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  referralStats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  referralStatItem: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  referralStatValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  referralStatLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  pointsHistorySection: {
    marginBottom: 20,
  },
  pointsHistoryCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pointsHistoryInfo: {
    flex: 1,
  },
  pointsHistoryDescription: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    marginBottom: 4,
  },
  pointsHistoryDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  pointsHistoryAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  earnedPoints: {
    color: colors.secondary,
  },
  spentPoints: {
    color: colors.error,
  },
});