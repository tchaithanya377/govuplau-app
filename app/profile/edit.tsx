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
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Calendar,
  Briefcase,
  Clock,
  Save,
  Camera,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/services/authService';
import { useApp } from '@/contexts/AppContext';

export default function EditProfileScreen() {
  const { user, userProfile, refreshUserProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    occupation: '',
    preferredDeliveryTime: 'morning',
  });

  useEffect(() => {
    if (userProfile) {
      setFormData({
        name: userProfile.name || '',
        phone: userProfile.phone || '',
        dateOfBirth: userProfile.dateOfBirth || '',
        gender: userProfile.gender || '',
        occupation: userProfile.occupation || '',
        preferredDeliveryTime: userProfile.preferredDeliveryTime || 'morning',
      });
    }
  }, [userProfile]);

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!user) return;

    if (!formData.name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }

    if (!formData.phone.trim()) {
      Alert.alert('Error', 'Phone number is required');
      return;
    }

    setLoading(true);
    try {
      const updates = {
        ...formData,
        profileCompleted: true,
      };

      await authService.updateUserProfile(user.uid, updates);
      await refreshUserProfile();
      
      Alert.alert(
        'Profile Updated!',
        'Your profile has been updated successfully.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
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
            <TouchableOpacity onPress={() => router.back()} style={dynamicStyles.backButton}>
              <ArrowLeft size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={dynamicStyles.headerTitle}>Edit Profile</Text>
            <TouchableOpacity 
              onPress={handleSave} 
              style={[dynamicStyles.saveButton, loading && dynamicStyles.saveButtonDisabled]}
              disabled={loading}
            >
              <Save size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={dynamicStyles.content} showsVerticalScrollIndicator={false}>
            {/* Profile Picture */}
            <View style={dynamicStyles.avatarSection}>
              <View style={dynamicStyles.avatarContainer}>
                <Image 
                  source={{ 
                    uri: user?.photoURL || 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400' 
                  }} 
                  style={dynamicStyles.avatar} 
                />
                <TouchableOpacity style={dynamicStyles.cameraButton}>
                  <Camera size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <Text style={dynamicStyles.avatarText}>Tap to change photo</Text>
            </View>

            {/* Form Fields */}
            <View style={dynamicStyles.form}>
              {/* Name */}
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

              {/* Phone */}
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

              {/* Email (Read-only) */}
              <View style={dynamicStyles.inputContainer}>
                <Text style={dynamicStyles.inputLabel}>Email Address</Text>
                <View style={[dynamicStyles.inputWrapper, dynamicStyles.inputDisabled]}>
                  <Mail size={20} color={colors.textMuted} />
                  <TextInput
                    style={[dynamicStyles.input, dynamicStyles.inputTextDisabled]}
                    value={user?.email || ''}
                    editable={false}
                    placeholderTextColor={colors.placeholder}
                  />
                </View>
                <Text style={dynamicStyles.inputNote}>Email cannot be changed</Text>
              </View>

              {/* Date of Birth */}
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

              {/* Gender */}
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

              {/* Occupation */}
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

              {/* Preferred Delivery Time */}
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
            </View>

            {/* Save Button */}
            <View style={dynamicStyles.saveSection}>
              <TouchableOpacity 
                style={[dynamicStyles.saveButtonLarge, loading && dynamicStyles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={loading}
              >
                <Text style={dynamicStyles.saveButtonText}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  },
  saveButton: {
    padding: 8,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  content: {
    flex: 1,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.surface,
  },
  avatarText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  form: {
    padding: 20,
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
  inputDisabled: {
    backgroundColor: colors.border,
    opacity: 0.6,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    marginLeft: 12,
  },
  inputTextDisabled: {
    color: colors.textMuted,
  },
  inputNote: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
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
  saveSection: {
    padding: 20,
    paddingBottom: 40,
  },
  saveButtonLarge: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});