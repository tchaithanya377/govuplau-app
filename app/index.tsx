import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';

export default function WelcomeScreen() {
  const { user, loading } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  
  const dynamicStyles = createStyles(colors, isDarkMode);

  useEffect(() => {
    if (!loading && user) {
      // User is already logged in, redirect to main app
      router.replace('/(tabs)');
    }
  }, [user, loading]);

  if (loading) {
    return (
      <View style={[dynamicStyles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[dynamicStyles.loadingText, { color: colors.text }]}>{t('loading')}</Text>
      </View>
    );
  }

  if (user) {
    return null; // Will redirect to main app
  }

  return (
    <View style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      
      {/* Background Image */}
      <Image 
        source={{ uri: 'https://images.pexels.com/photos/236010/pexels-photo-236010.jpeg?auto=compress&cs=tinysrgb&w=800' }}
        style={dynamicStyles.backgroundImage}
      />
      
      {/* Overlay */}
      <View style={dynamicStyles.overlay} />
      
      {/* Content */}
      <View style={dynamicStyles.content}>
        <View style={dynamicStyles.header}>
          <Text style={dynamicStyles.title}>{t('appTitle')}</Text>
          <Text style={dynamicStyles.subtitle}>{t('appSubtitle')}</Text>
          <Text style={dynamicStyles.description}>
            {t('appDescription')}
          </Text>
        </View>

        <View style={dynamicStyles.features}>
          <View style={dynamicStyles.feature}>
            <Text style={dynamicStyles.featureIcon}>🥛</Text>
            <Text style={dynamicStyles.featureText}>{t('dailyDelivery')}</Text>
          </View>
          <View style={dynamicStyles.feature}>
            <Text style={dynamicStyles.featureIcon}>🏆</Text>
            <Text style={dynamicStyles.featureText}>Premium Quality</Text>
          </View>
          <View style={dynamicStyles.feature}>
            <Text style={dynamicStyles.featureIcon}>🎁</Text>
            <Text style={dynamicStyles.featureText}>Rewards Program</Text>
          </View>
        </View>

        <View style={dynamicStyles.actions}>
          <TouchableOpacity 
            style={dynamicStyles.signupButton}
            onPress={() => router.push('/auth/signup')}
          >
            <Text style={dynamicStyles.signupButtonText}>{t('getStarted')}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={dynamicStyles.loginButton}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={dynamicStyles.loginButtonText}>{t('alreadyHaveAccount')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: any, isDarkMode: boolean) => StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: isDarkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(0, 0, 0, 0.5)',
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 60,
  },
  header: {
    alignItems: 'center',
  },
  title: {
    fontSize: 48,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 20,
    color: '#F3F4F6',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#D1D5DB',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  features: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
  },
  feature: {
    alignItems: 'center',
  },
  featureIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    color: '#F3F4F6',
    textAlign: 'center',
    fontWeight: '600',
  },
  actions: {
    gap: 16,
  },
  signupButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  signupButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  loginButton: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});