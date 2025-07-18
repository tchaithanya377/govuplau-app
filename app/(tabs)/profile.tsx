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
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { User, MapPin, CreditCard, Bell, Shield, CircleHelp as HelpCircle, MessageCircle, Settings, LogOut, ChevronRight, CreditCard as Edit, Plus, Globe, Moon, Star, Gift, Package } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/hooks/useAuth';
import { router } from 'expo-router';
import { useApp } from '@/contexts/AppContext';

export default function ProfileScreen() {
  const { user, userProfile, signOut, refreshUserProfile } = useAuth();
  const { t, colors, isDarkMode, language, setLanguage, setIsDarkMode } = useApp();
  const dynamicStyles = createStyles(colors, isDarkMode);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && !userProfile) {
      refreshUserProfile();
    }
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshUserProfile();
    } catch (error) {
      console.error('Error refreshing profile:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      t('signOut'),
      'Are you sure you want to sign out?',
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('signOut'),
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await signOut();
              router.replace('/');
            } catch (error) {
              Alert.alert(t('error'), 'Failed to sign out. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleEditProfile = () => {
    router.push('/profile/edit');
  };

  const handleAddAddress = () => {
    router.push('/profile/addresses');
  };

  const handleAddPayment = () => {
    Alert.alert('Add Payment', 'Payment method management feature coming soon!');
  };

  const handleSupport = () => {
    Alert.alert('Support', 'Connecting to customer support...');
  };

  const handleWhatsAppSupport = () => {
    Alert.alert(t('whatsappSupport'), 'Opening WhatsApp support...');
  };

  const handlePrivacySecurity = () => {
    Alert.alert(t('privacySecurity'), 'Privacy settings coming soon!');
  };

  const handleSettings = () => {
    Alert.alert(t('appSettings'), 'App settings coming soon!');
  };

  const handleLanguageChange = () => {
    Alert.alert(
      t('language'),
      'Choose your preferred language',
      [
        { 
          text: 'English', 
          onPress: () => setLanguage('en'),
          style: language === 'en' ? 'default' : 'cancel'
        },
        { 
          text: 'తెలుగు (Telugu)', 
          onPress: () => setLanguage('te'),
          style: language === 'te' ? 'default' : 'cancel'
        },
        { text: t('cancel'), style: 'cancel' },
      ]
    );
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'Gold': return '#FFD700';
      case 'Silver': return '#C0C0C0';
      default: return '#CD7F32'; // Bronze
    }
  };

  const getTierBgColor = (tier: string) => {
    switch (tier) {
      case 'Gold': return '#FFFBEB';
      case 'Silver': return '#F8FAFC';
      default: return '#FDF2E9'; // Bronze
    }
  };

  const getLanguageDisplayName = () => {
    return language === 'en' ? 'English' : 'తెలుగు (Telugu)';
  };

  if (!user || !userProfile) {
    return (
      <View style={[dynamicStyles.container, { backgroundColor: colors.background }]}>
        <StatusBar style={isDarkMode ? "light" : "dark"} />
        <SafeAreaView style={dynamicStyles.safeArea}>
          <View style={dynamicStyles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[dynamicStyles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <SafeAreaView style={dynamicStyles.safeArea}>
        <ScrollView 
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={dynamicStyles.scrollContent}
        >
          {/* Profile Header */}
          <View style={dynamicStyles.profileHeader}>
            <View style={dynamicStyles.avatarContainer}>
              <Image 
                source={{ 
                  uri: user.photoURL || 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400' 
                }} 
                style={dynamicStyles.avatar} 
              />
              <TouchableOpacity style={dynamicStyles.editAvatarButton} onPress={handleEditProfile}>
                <Edit size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            
            <View style={dynamicStyles.userInfo}>
              <Text style={dynamicStyles.userName}>{userProfile.name || user.displayName || 'User'}</Text>
              <Text style={dynamicStyles.userEmail}>{userProfile.email || user.email}</Text>
              {userProfile.phone && (
                <Text style={dynamicStyles.userPhone}>{userProfile.phone}</Text>
              )}
              
              {/* Tier Badge */}
              <View style={[dynamicStyles.tierBadge, { backgroundColor: isDarkMode ? colors.border : getTierBgColor(userProfile.tier) }]}>
                <Star size={16} color={getTierColor(userProfile.tier)} fill={getTierColor(userProfile.tier)} />
                <Text style={[dynamicStyles.tierText, { color: getTierColor(userProfile.tier) }]}>
                  {userProfile.tier} {t('member')}
                </Text>
              </View>
            </View>
          </View>

          {/* Quick Stats */}
          <View style={dynamicStyles.statsContainer}>
            <View style={dynamicStyles.statItem}>
              <Package size={24} color={colors.primary} />
              <Text style={dynamicStyles.statValue}>12</Text>
              <Text style={dynamicStyles.statLabel}>{t('myOrders')}</Text>
            </View>
            <View style={dynamicStyles.statDivider} />
            <View style={dynamicStyles.statItem}>
              <Star size={24} color={colors.accent} />
              <Text style={dynamicStyles.statValue}>{userProfile.points?.toLocaleString() || '0'}</Text>
              <Text style={dynamicStyles.statLabel}>{t('points')}</Text>
            </View>
            <View style={dynamicStyles.statDivider} />
            <View style={dynamicStyles.statItem}>
              <Gift size={24} color={colors.secondary} />
              <Text style={dynamicStyles.statValue}>₹{userProfile.walletBalance?.toFixed(0) || '0'}</Text>
              <Text style={dynamicStyles.statLabel}>{t('wallet')}</Text>
            </View>
          </View>

          {/* Quick Actions */}
          <View style={dynamicStyles.quickActions}>
            <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleEditProfile}>
              <Edit size={20} color={colors.primary} />
              <Text style={dynamicStyles.quickActionText}>{t('edit')} Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleAddAddress}>
              <MapPin size={20} color={colors.secondary} />
              <Text style={dynamicStyles.quickActionText}>{t('addresses')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={dynamicStyles.quickActionCard} onPress={handleAddPayment}>
              <CreditCard size={20} color={colors.accent} />
              <Text style={dynamicStyles.quickActionText}>{t('payments')}</Text>
            </TouchableOpacity>
          </View>

          {/* Preferences */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>{t('preferences')}</Text>
            
            <View style={dynamicStyles.preferenceItem}>
              <View style={dynamicStyles.preferenceInfo}>
                <Bell size={20} color={colors.textSecondary} />
                <Text style={dynamicStyles.preferenceLabel}>{t('pushNotifications')}</Text>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: colors.border, true: isDarkMode ? colors.primary + '40' : '#DBEAFE' }}
                thumbColor={notificationsEnabled ? colors.primary : colors.textMuted}
              />
            </View>

            <TouchableOpacity style={dynamicStyles.preferenceItem} onPress={handleLanguageChange}>
              <View style={dynamicStyles.preferenceInfo}>
                <Globe size={20} color={colors.textSecondary} />
                <Text style={dynamicStyles.preferenceLabel}>{t('language')}</Text>
              </View>
              <View style={dynamicStyles.preferenceValue}>
                <Text style={dynamicStyles.preferenceValueText}>{getLanguageDisplayName()}</Text>
                <ChevronRight size={16} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>

            <View style={dynamicStyles.preferenceItem}>
              <View style={dynamicStyles.preferenceInfo}>
                <Moon size={20} color={colors.textSecondary} />
                <Text style={dynamicStyles.preferenceLabel}>{t('darkMode')}</Text>
              </View>
              <Switch
                value={isDarkMode}
                onValueChange={setIsDarkMode}
                trackColor={{ false: colors.border, true: isDarkMode ? colors.primary + '40' : '#DBEAFE' }}
                thumbColor={isDarkMode ? colors.primary : colors.textMuted}
              />
            </View>
          </View>

          {/* Support & Settings */}
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>{t('supportSettings')}</Text>
            
            <TouchableOpacity style={dynamicStyles.menuItem} onPress={handlePrivacySecurity}>
              <View style={dynamicStyles.menuItemLeft}>
                <Shield size={20} color={colors.textSecondary} />
                <Text style={dynamicStyles.menuItemText}>{t('privacySecurity')}</Text>
              </View>
              <ChevronRight size={16} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={dynamicStyles.menuItem} onPress={handleSupport}>
              <View style={dynamicStyles.menuItemLeft}>
                <HelpCircle size={20} color={colors.textSecondary} />
                <Text style={dynamicStyles.menuItemText}>{t('helpSupport')}</Text>
              </View>
              <ChevronRight size={16} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={dynamicStyles.menuItem} onPress={handleWhatsAppSupport}>
              <View style={dynamicStyles.menuItemLeft}>
                <MessageCircle size={20} color={colors.textSecondary} />
                <Text style={dynamicStyles.menuItemText}>{t('whatsappSupport')}</Text>
              </View>
              <ChevronRight size={16} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={dynamicStyles.menuItem} onPress={handleSettings}>
              <View style={dynamicStyles.menuItemLeft}>
                <Settings size={20} color={colors.textSecondary} />
                <Text style={dynamicStyles.menuItemText}>{t('appSettings')}</Text>
              </View>
              <ChevronRight size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Account Info */}
          <View style={dynamicStyles.accountInfo}>
            <Text style={dynamicStyles.accountInfoTitle}>{t('accountInformation')}</Text>
            <Text style={dynamicStyles.accountInfoText}>
              {t('memberSince')} {new Date(userProfile.createdAt).getFullYear()}
            </Text>
            <Text style={dynamicStyles.accountInfoText}>
              {t('userId')}: {user.uid.substring(0, 8)}...
            </Text>
            {userProfile.referralCode && (
              <Text style={dynamicStyles.accountInfoText}>
                {t('referralCode')}: {userProfile.referralCode}
              </Text>
            )}
          </View>

          {/* Logout Button */}
          <TouchableOpacity 
            style={[dynamicStyles.logoutButton, loading && dynamicStyles.logoutButtonDisabled]} 
            onPress={handleLogout}
            disabled={loading}
          >
            <LogOut size={20} color={colors.error} />
            <Text style={[dynamicStyles.logoutText, { color: colors.error }]}>
              {loading ? t('signingOut') : t('signOut')}
            </Text>
          </TouchableOpacity>

          {/* App Version */}
          <View style={dynamicStyles.appVersion}>
            <Text style={dynamicStyles.appVersionText}>Govupalu v1.0.0</Text>
          </View>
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
  },
  scrollContent: {
    paddingBottom: 120,
  },
  profileHeader: {
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 24,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  userInfo: {
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  tierText: {
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  statDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginHorizontal: 20,
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
    gap: 8,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  section: {
    backgroundColor: colors.surface,
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  preferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  preferenceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  preferenceLabel: {
    fontSize: 16,
    color: colors.text,
  },
  preferenceValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  preferenceValueText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuItemText: {
    fontSize: 16,
    color: colors.text,
  },
  accountInfo: {
    backgroundColor: colors.surface,
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  accountInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  accountInfoText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    marginTop: 12,
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  logoutButtonDisabled: {
    opacity: 0.6,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
  },
  appVersion: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  appVersionText: {
    fontSize: 12,
    color: colors.textMuted,
  },
});