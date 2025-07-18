import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { User, Phone, Calendar, Briefcase, Clock, CircleCheck as CheckCircle, Camera } from 'lucide-react-native';
import { useAuth } from '@/hooks/useAuth';
import { authService } from '@/services/authService';
import { useApp } from '@/contexts/AppContext';

export default function CompleteProfileScreen() {
  const { user, userProfile, refreshUserProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    name: userProfile?.name || '',
    phone: userProfile?.phone || '',
    dateOfBirth: '',
    gender: '',
    occupation: '',
    preferredDeliveryTime: 'morning',
  });

  const totalSteps = 3;

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!formData.name.trim()) {
        Alert.alert('Required', 'Please enter your full name');
        return;
      }
      if (!formData.phone.trim()) {
        Alert.alert('Required', 'Please enter your phone number');
        return;
      }
    }

    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const updates = {
        ...formData,
        profileCompleted: true,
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

  const handleGenderSelect = () => {
    Alert.alert(
      'Select Gender',
      'Choose your gender',
      [
        { text: 'Male', onPress: () => updateFormData('gender', 'male') },
        { text: 'Female', onPress: () => updateFormData('gender', 'female') },
        { text: 'Other', onPress: () => updateFormData('gender', 'other') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleDeliveryTimeSelect = () => {
    Alert.alert(
      'Preferred Delivery Time',
      'When would you prefer your deliveries?',
      [
        { text: 'Morning (6-10 AM)', onPress: () => updateFormData('preferredDeliveryTime', 'morning') },
        { text: 'Evening (5-8 PM)', onPress: () => updateFormData('preferredDeliveryTime', 'evening') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const getGenderDisplayText = () => {
    switch (formData.gender) {
      case 'male': return 'Male';
      case 'female': return 'Female';
      case 'other': return 'Other';
      default: return 'Select Gender';
    }
  };

  const getDeliveryTimeDisplayText = () => {
    switch (formData.preferredDeliveryTime) {
      case 'morning': return 'Morning (6-10 AM)';
      case 'evening': return 'Evening (5-8 PM)';
      default: return 'Select Time';
    }
  };

  const dynamicStyles = createStyles(colors, isDarkMode);

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <View style={dynamicStyles.stepContent}>
            <Text style={dynamicStyles.stepTitle}>Basic Information</Text>
            <Text style={dynamicStyles.stepDescription}>
              Let's start with your basic details
            </Text>

            <View style={dynamicStyles.inputContainer}>
              <Text style={dynamicStyles.inputLabel}>Full Name *</Text>
              <View style={dynamicStyles.inputWrapper}>
                <User size={20} color={colors.textSecondary} />
                <TextInput
                  style={dynamicStyles.input}
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChangeText={(value) => updateFormData('name', value)}
                  placeholderTextColor={colors.placeholder}
                />
              </View>
            </View>

            <View style={dynamicStyles.inputContainer}>
              <Text style={dynamicStyles.inputLabel}>Phone Number *</Text>
              <View style={dynamicStyles.inputWrapper}>
                <Phone size={20} color={colors.textSecondary} />
                <TextInput
                  style={dynamicStyles.input}
                  placeholder="Enter your phone number"
                  value={formData.phone}
                  onChangeText={(value) => updateFormData('phone', value)}
                  keyboardType="phone-pad"
                  placeholderTextColor={colors.placeholder}
                />
              </View>
            </View>
          </View>
        );

      case 2:
        return (
          <View style={dynamicStyles.stepContent}>
            <Text style={dynamicStyles.stepTitle}>Personal Details</Text>
            <Text style={dynamicStyles.stepDescription}>
              Help us personalize your experience
            </Text>

            <View style={dynamicStyles.inputContainer}>
              <Text style={dynamicStyles.inputLabel}>Date of Birth</Text>
              <View style={dynamicStyles.inputWrapper}>
                <Calendar size={20} color={colors.textSecondary} />
                <TextInput
                  style={dynamicStyles.input}
                  placeholder="DD/MM/YYYY"
                  value={formData.dateOfBirth}
                  onChangeText={(value) => updateFormData('dateOfBirth', value)}
                  placeholderTextColor={colors.placeholder}
                />
              </View>
            </View>

            <View style={dynamicStyles.inputContainer}>
              <Text style={dynamicStyles.inputLabel}>Gender</Text>
              <TouchableOpacity style={dynamicStyles.selectButton} onPress={handleGenderSelect}>
                <User size={20} color={colors.textSecondary} />
                <Text style={[
                  dynamicStyles.selectButtonText,
                  formData.gender ? dynamicStyles.selectButtonTextSelected : {}
                ]}>
                  {getGenderDisplayText()}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={dynamicStyles.inputContainer}>
              <Text style={dynamicStyles.inputLabel}>Occupation</Text>
              <View style={dynamicStyles.inputWrapper}>
                <Briefcase size={20} color={colors.textSecondary} />
                <TextInput
                  style={dynamicStyles.input}
                  placeholder="Enter your occupation"
                  value={formData.occupation}
                  onChangeText={(value) => updateFormData('occupation', value)}
                  placeholderTextColor={colors.placeholder}
                />
              </View>
            </View>
          </View>
        );

      case 3:
        return (
          <View style={dynamicStyles.stepContent}>
            <Text style={dynamicStyles.stepTitle}>Delivery Preferences</Text>
            <Text style={dynamicStyles.stepDescription}>
              Set your delivery preferences
            </Text>

            <View style={dynamicStyles.inputContainer}>
              <Text style={dynamicStyles.inputLabel}>Preferred Delivery Time</Text>
              <TouchableOpacity style={dynamicStyles.selectButton} onPress={handleDeliveryTimeSelect}>
                <Clock size={20} color={colors.textSecondary} />
                <Text style={[
                  dynamicStyles.selectButtonText,
                  dynamicStyles.selectButtonTextSelected
                ]}>
                  {getDeliveryTimeDisplayText()}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={dynamicStyles.completionMessage}>
              <CheckCircle size={48} color={colors.success} />
              <Text style={dynamicStyles.completionTitle}>Almost Done!</Text>
              <Text style={dynamicStyles.completionDescription}>
                Complete your profile to start ordering fresh milk delivered to your doorstep.
              </Text>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <SafeAreaView style={dynamicStyles.safeArea}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={dynamicStyles.keyboardView}
        >
          {/* Header */}
          <View style={dynamicStyles.header}>
            <Text style={dynamicStyles.headerTitle}>Complete Your Profile</Text>
            <Text style={dynamicStyles.headerSubtitle}>
              Step {currentStep} of {totalSteps}
            </Text>
          </View>

          {/* Progress Bar */}
          <View style={dynamicStyles.progressContainer}>
            <View style={dynamicStyles.progressBar}>
              <View 
                style={[
                  dynamicStyles.progressFill, 
                  { width: `${(currentStep / totalSteps) * 100}%` }
                ]} 
              />
            </View>
          </View>

          <ScrollView style={dynamicStyles.content} showsVerticalScrollIndicator={false}>
            {renderStep()}
          </ScrollView>

          {/* Navigation Buttons */}
          <View style={dynamicStyles.navigationContainer}>
            {currentStep > 1 && (
              <TouchableOpacity style={dynamicStyles.backButton} onPress={handleBack}>
                <Text style={dynamicStyles.backButtonText}>Back</Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity 
              style={[
                dynamicStyles.nextButton, 
                currentStep === 1 ? dynamicStyles.nextButtonFull : {},
                loading && dynamicStyles.nextButtonDisabled
              ]}
              onPress={handleNext}
              disabled={loading}
            >
              <Text style={dynamicStyles.nextButtonText}>
                {loading ? 'Saving...' : currentStep === totalSteps ? 'Complete Profile' : 'Next'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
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
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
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
});