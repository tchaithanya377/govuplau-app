import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MapPin, Navigation, CheckCircle, ArrowLeft } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/services/authService';
import { useApp } from '@/contexts/AppContext';
import * as Location from 'expo-location';

export default function CompleteProfileScreen() {
  const { user, userProfile, refreshUserProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const [loading, setLoading] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [address, setAddress] = useState('');
  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
    address: string;
  } | null>(null);

  useEffect(() => {
    // Request location permissions and get current location on component mount
    requestLocationPermission();
  }, []);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        getCurrentLocation();
      } else {
        Alert.alert(
          'Location Permission Required',
          'Please enable location access to automatically detect your delivery address.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => Location.requestForegroundPermissionsAsync() }
          ]
        );
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
    }
  };

  const getCurrentLocation = async () => {
    try {
      setDetectingLocation(true);
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = location.coords;
      
      // Reverse geocode to get address
      const addressResponse = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (addressResponse.length > 0) {
        const addressData = addressResponse[0];
        const formattedAddress = [
          addressData.street,
          addressData.district,
          addressData.city,
          addressData.region,
        ].filter(Boolean).join(', ');

        setCurrentLocation({
          latitude,
          longitude,
          address: formattedAddress,
        });
        setAddress(formattedAddress);
      }
    } catch (error) {
      console.error('Error getting current location:', error);
      Alert.alert('Location Error', 'Unable to detect your current location. Please enter your address manually.');
    } finally {
      setDetectingLocation(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (currentLocation) {
      setAddress(currentLocation.address);
    } else {
      getCurrentLocation();
    }
  };

  const handleComplete = async () => {
    if (!user) return;

    if (!address.trim()) {
      Alert.alert('Required', 'Please enter your delivery address');
      return;
    }

    setLoading(true);
    try {
      const updates: any = {
        profileCompleted: true,
        addresses: [{
          id: 'default',
          label: 'Home',
          address: address.trim(),
          isDefault: true,
        }],
      };

      await authService.updateUserProfile(user.uid, updates);
      await refreshUserProfile();
      
      Alert.alert(
        'Profile Completed!',
        'Welcome to Govupalu! Your profile is now complete and you can start ordering fresh milk.',
        [{ text: 'Start Shopping', onPress: () => router.replace('/(tabs)') }]
      );
    } catch (error) {
      console.error('Error completing profile:', error);
      Alert.alert('Error', 'Failed to complete profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const dynamicStyles = createStyles(colors, isDarkMode);

  return (
    <SafeAreaView style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={dynamicStyles.keyboardView}
      >
        <ScrollView contentContainerStyle={dynamicStyles.scrollContent}>
          {/* Header */}
          <View style={dynamicStyles.header}>
            <TouchableOpacity 
              style={dynamicStyles.backButton}
              onPress={() => router.back()}
            >
              <ArrowLeft size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={dynamicStyles.headerTitle}>Complete Your Profile</Text>
            <Text style={dynamicStyles.headerSubtitle}>Add your delivery address to get started</Text>
          </View>

          {/* Address Section */}
          <View style={dynamicStyles.addressSection}>
            <View style={dynamicStyles.sectionHeader}>
              <MapPin size={24} color={colors.primary} />
              <Text style={dynamicStyles.sectionTitle}>Delivery Address</Text>
            </View>

            {/* Current Location Button */}
            <TouchableOpacity
              style={dynamicStyles.locationButton}
              onPress={handleUseCurrentLocation}
              disabled={detectingLocation}
            >
              {detectingLocation ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Navigation size={20} color={colors.primary} />
              )}
              <Text style={dynamicStyles.locationButtonText}>
                {detectingLocation ? 'Detecting Location...' : 'Use Current Location'}
              </Text>
            </TouchableOpacity>

            {/* Address Input */}
            <View style={dynamicStyles.inputContainer}>
              <Text style={dynamicStyles.inputLabel}>Full Address *</Text>
              <View style={dynamicStyles.inputWrapper}>
                <MapPin size={20} color={colors.textSecondary} />
                <TextInput
                  style={[dynamicStyles.input, { height: 100, textAlignVertical: 'top' }]}
                  placeholder="Enter your complete delivery address"
                  value={address}
                  onChangeText={setAddress}
                  placeholderTextColor={colors.placeholder}
                  multiline
                  numberOfLines={4}
                />
              </View>
            </View>

            {/* Address Preview */}
            {currentLocation && (
              <View style={dynamicStyles.locationPreview}>
                <View style={dynamicStyles.locationPreviewHeader}>
                  <CheckCircle size={16} color={colors.success} />
                  <Text style={dynamicStyles.locationPreviewTitle}>Current Location Detected</Text>
                </View>
                <Text style={dynamicStyles.locationPreviewText}>
                  {currentLocation.address}
                </Text>
                <Text style={dynamicStyles.locationPreviewCoords}>
                  {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
                </Text>
              </View>
            )}

            {/* Instructions */}
            <View style={dynamicStyles.instructionsContainer}>
              <Text style={dynamicStyles.instructionsTitle}>Why do we need your address?</Text>
              <Text style={dynamicStyles.instructionsText}>
                We need your delivery address to ensure fresh milk reaches you at the right location and time. Your address helps us:
              </Text>
              <View style={dynamicStyles.benefitsList}>
                <Text style={dynamicStyles.benefitItem}>• Calculate accurate delivery times</Text>
                <Text style={dynamicStyles.benefitItem}>• Provide real-time delivery tracking</Text>
                <Text style={dynamicStyles.benefitItem}>• Ensure timely and fresh deliveries</Text>
                <Text style={dynamicStyles.benefitItem}>• Offer location-based services</Text>
              </View>
            </View>
          </View>

          {/* Complete Button */}
          <TouchableOpacity
            style={[dynamicStyles.completeButton, loading && dynamicStyles.completeButtonDisabled]}
            onPress={handleComplete}
            disabled={loading}
          >
            <Text style={dynamicStyles.completeButtonText}>
              {loading ? 'Completing Profile...' : 'Complete Profile'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 20,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
    flex: 1,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: colors.surface,
  },
  progressBar: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 32,
    lineHeight: 24,
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.input,
    paddingHorizontal: 16,
    height: 56,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    marginLeft: 12,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.input,
    paddingHorizontal: 16,
    height: 56,
  },
  selectButtonText: {
    flex: 1,
    fontSize: 16,
    color: colors.placeholder,
    marginLeft: 12,
  },
  selectButtonTextSelected: {
    color: colors.text,
  },
  completionMessage: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  completionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  completionDescription: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  navigationContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 12,
  },
  backButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  nextButton: {
    flex: 2,
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextButtonFull: {
    flex: 1,
  },
  nextButtonDisabled: {
    opacity: 0.6,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  addressSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 12,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.input,
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginLeft: 10,
  },
  locationPreview: {
    backgroundColor: colors.input,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationPreviewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 8,
  },
  locationPreviewText: {
    fontSize: 16,
    color: colors.text,
    marginBottom: 8,
  },
  locationPreviewCoords: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  instructionsContainer: {
    marginTop: 20,
    paddingHorizontal: 10,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  instructionsText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 22,
  },
  benefitsList: {
    paddingLeft: 15,
  },
  benefitItem: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  completeButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 20,
  },
  completeButtonDisabled: {
    opacity: 0.6,
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
  },
});