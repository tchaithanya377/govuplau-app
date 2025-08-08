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
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, MapPin, Plus, CreditCard as Edit, Trash2, Chrome as Home, Building, Star, X, Navigation } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { authService, Address } from '@/services/authService';
import { useApp } from '@/contexts/AppContext';
import LocationPicker, { AddressComponents } from '@/components/LocationPicker';

export default function AddressesScreen() {
  const { user, userProfile, refreshUserProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [formData, setFormData] = useState({
    label: '',
    address: '',
    isDefault: false,
    street: '',
    area: '',
    city: '',
    state: '',
    pincode: '',
    landmark: '',
    latitude: 0,
    longitude: 0,
  });

  const resetForm = () => {
    setFormData({
      label: '',
      address: '',
      isDefault: false,
      street: '',
      area: '',
      city: '',
      state: '',
      pincode: '',
      landmark: '',
      latitude: 0,
      longitude: 0,
    });
  };

  const handleAddAddress = () => {
    resetForm();
    setEditingAddress(null);
    setShowAddModal(true);
  };

  const handleEditAddress = (address: Address) => {
    setFormData({
      label: address.label,
      address: address.address,
      isDefault: address.isDefault,
      street: address.street || '',
      area: address.area || '',
      city: address.city || '',
      state: address.state || '',
      pincode: address.pincode || '',
      landmark: address.landmark || '',
      latitude: address.latitude || 0,
      longitude: address.longitude || 0,
    });
    setEditingAddress(address);
    setShowAddModal(true);
  };

  const handleLocationSelect = (addressComponents: AddressComponents) => {
    const fullAddress = [
      addressComponents.street,
      addressComponents.area,
      addressComponents.city,
      addressComponents.state,
      addressComponents.pincode
    ].filter(Boolean).join(', ');

    setFormData(prev => ({
      ...prev,
      street: addressComponents.street,
      area: addressComponents.area,
      city: addressComponents.city,
      state: addressComponents.state,
      pincode: addressComponents.pincode,
      landmark: addressComponents.landmark,
      address: fullAddress,
    }));
    setShowLocationPicker(false);
  };

  const handleSaveAddress = async () => {
    if (!user) return;

    if (!formData.label.trim() || !formData.address.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      if (editingAddress) {
        // Update existing address
        await authService.updateAddress(user.uid, editingAddress.id, formData);
        Alert.alert('Success', 'Address updated successfully');
      } else {
        // Add new address
        await authService.addAddress(user.uid, formData);
        Alert.alert('Success', 'Address added successfully');
      }
      
      await refreshUserProfile();
      setShowAddModal(false);
      resetForm();
    } catch (error) {
      console.error('Error saving address:', error);
      Alert.alert('Error', 'Failed to save address. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAddress = (address: Address) => {
    Alert.alert(
      'Delete Address',
      `Are you sure you want to delete "${address.label}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            
            try {
              setLoading(true);
              await authService.deleteAddress(user.uid, address.id);
              await refreshUserProfile();
              Alert.alert('Success', 'Address deleted successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete address');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const getAddressIcon = (label: string) => {
    const lowerLabel = label.toLowerCase();
    if (lowerLabel.includes('home')) return Home;
    if (lowerLabel.includes('office') || lowerLabel.includes('work')) return Building;
    return MapPin;
  };

  const dynamicStyles = createStyles(colors, isDarkMode);

  return (
    <View style={dynamicStyles.container}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <SafeAreaView style={dynamicStyles.safeArea}>
        {/* Header */}
        <View style={dynamicStyles.header}>
          <TouchableOpacity onPress={() => router.back()} style={dynamicStyles.backButton}>
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={dynamicStyles.headerTitle}>My Addresses</Text>
          <TouchableOpacity onPress={handleAddAddress} style={dynamicStyles.addButton}>
            <Plus size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={dynamicStyles.content} showsVerticalScrollIndicator={false}>
          {userProfile?.addresses?.length === 0 ? (
            <View style={dynamicStyles.emptyState}>
              <MapPin size={64} color={colors.textMuted} />
              <Text style={dynamicStyles.emptyTitle}>No Addresses Added</Text>
              <Text style={dynamicStyles.emptyDescription}>
                Add your delivery addresses to get started
              </Text>
              <TouchableOpacity style={dynamicStyles.addFirstButton} onPress={handleAddAddress}>
                <Text style={dynamicStyles.addFirstButtonText}>Add First Address</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={dynamicStyles.addressesList}>
              {userProfile?.addresses?.map((address) => {
                const IconComponent = getAddressIcon(address.label);
                
                return (
                  <View key={address.id} style={dynamicStyles.addressCard}>
                    <View style={dynamicStyles.addressHeader}>
                      <View style={dynamicStyles.addressLabelContainer}>
                        <IconComponent size={20} color={colors.primary} />
                        <Text style={dynamicStyles.addressLabel}>{address.label}</Text>
                        {address.isDefault ? (
                          <View style={dynamicStyles.defaultBadge}>
                            <Star size={12} color={colors.accent} fill={colors.accent} />
                            <Text style={dynamicStyles.defaultText}>Default</Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={dynamicStyles.addressActions}>
                        <TouchableOpacity 
                          style={dynamicStyles.actionButton}
                          onPress={() => handleEditAddress(address)}
                        >
                          <Edit size={16} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={dynamicStyles.actionButton}
                          onPress={() => handleDeleteAddress(address)}
                        >
                          <Trash2 size={16} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <Text style={dynamicStyles.addressText}>{address.address}</Text>
                    {address.street ? (
                      <View style={dynamicStyles.addressDetails}>
                        <Text style={dynamicStyles.addressDetailText}>
                          {address.street}{address.area ? `, ${address.area}` : null}
                        </Text>
                        <Text style={dynamicStyles.addressDetailText}>
                          {address.city}{address.state ? `, ${address.state}` : null} {address.pincode ? ` ${address.pincode}` : null}
                        </Text>
                        {address.landmark ? (
                          <Text style={dynamicStyles.landmarkText}>Near: {address.landmark}</Text>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        {/* Add/Edit Address Modal */}
        <Modal visible={showAddModal} animationType="slide" transparent>
          <View style={dynamicStyles.modalOverlay}>
            <SafeAreaView style={dynamicStyles.modalSafeArea}>
              <View style={dynamicStyles.modalContent}>
                <View style={dynamicStyles.modalHeader}>
                  <View style={dynamicStyles.modalHeaderContent}>
                    <Text style={dynamicStyles.modalTitle}>
                      {editingAddress ? 'Edit Address' : 'Add New Address'}
                    </Text>
                    <Text style={dynamicStyles.modalSubtitle}>
                      {editingAddress ? 'Update your address details' : 'Add a new delivery address'}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setShowAddModal(false)} style={dynamicStyles.closeButton}>
                    <X size={24} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={dynamicStyles.modalForm} showsVerticalScrollIndicator={false}>
                  {/* Simple Address Label */}
                  <View style={dynamicStyles.formSection}>
                    <Text style={dynamicStyles.sectionTitle}>Address Name</Text>
                    <Text style={dynamicStyles.sectionSubtitle}>Give your address a simple name</Text>
                    <TextInput
                      style={dynamicStyles.input}
                      placeholder="e.g., Home, Office, Work"
                      value={formData.label}
                      onChangeText={(value) => setFormData(prev => ({ ...prev, label: value }))}
                      placeholderTextColor={colors.placeholder}
                    />
                  </View>

                  {/* Location Button */}
                  <View style={dynamicStyles.formSection}>
                    <Text style={dynamicStyles.sectionTitle}>Your Location</Text>
                    <Text style={dynamicStyles.sectionSubtitle}>Tap to select your location</Text>
                    <TouchableOpacity 
                      style={dynamicStyles.locationButton}
                      onPress={() => setShowLocationPicker(true)}
                    >
                      <Navigation size={20} color={colors.primary} />
                      <Text style={dynamicStyles.locationButtonText}>
                        {formData.address ? 'Change Location' : 'Select My Location'}
                      </Text>
                    </TouchableOpacity>
                    {formData.address ? (
                      <View style={dynamicStyles.selectedAddressContainer}>
                        <MapPin size={16} color={colors.primary} />
                        <Text style={dynamicStyles.selectedAddress}>{formData.address}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Default Address Toggle */}
                  <View style={dynamicStyles.formSection}>
                    <TouchableOpacity 
                      style={dynamicStyles.defaultToggle}
                      onPress={() => setFormData(prev => ({ ...prev, isDefault: !prev.isDefault }))}
                    >
                      <View style={[
                        dynamicStyles.checkbox,
                        formData.isDefault ? dynamicStyles.checkboxActive : null
                      ]}>
                        {formData.isDefault ? <Star size={12} color="#FFFFFF" fill="#FFFFFF" /> : null}
                      </View>
                      <View style={dynamicStyles.defaultToggleContent}>
                        <Text style={dynamicStyles.defaultToggleText}>Make this my main address</Text>
                        <Text style={dynamicStyles.defaultToggleSubtext}>Use this address for most deliveries</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </ScrollView>

                <View style={dynamicStyles.modalActions}>
                  <TouchableOpacity 
                    style={dynamicStyles.cancelButton}
                    onPress={() => setShowAddModal(false)}
                  >
                    <Text style={dynamicStyles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[dynamicStyles.saveButton, loading ? dynamicStyles.saveButtonDisabled : null]}
                    onPress={handleSaveAddress}
                    disabled={loading}
                  >
                    <Text style={dynamicStyles.saveButtonText}>
                      {loading ? 'Saving...' : (editingAddress ? 'Update Address' : 'Add Address')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </SafeAreaView>
          </View>
        </Modal>

        {/* Location Picker Modal */}
        <Modal visible={showLocationPicker} animationType="slide">
          <LocationPicker
            onAddressSelect={handleLocationSelect}
            onClose={() => setShowLocationPicker(false)}
            initialAddress={formData.street ? {
              street: formData.street,
              area: formData.area,
              city: formData.city,
              state: formData.state,
              pincode: formData.pincode,
              landmark: formData.landmark,
              fullAddress: formData.address,
            } : undefined}
          />
        </Modal>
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
  addButton: {
    padding: 8,
  },
  content: {
    flex: 1,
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
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  addFirstButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  addFirstButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  addressesList: {
    padding: 20,
  },
  addressCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0.3 : 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addressLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  addressLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 8,
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDarkMode ? colors.border : '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
    gap: 4,
  },
  defaultText: {
    fontSize: 10,
    color: colors.accent,
    fontWeight: '600',
  },
  addressActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  addressText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  addressDetails: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  addressDetailText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  landmarkText: {
    fontSize: 12,
    color: colors.accent,
    fontStyle: 'italic',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalSafeArea: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 0,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    maxHeight: '90%',
    minHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalHeaderContent: {
    flex: 1,
  },
  modalSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  closeButton: {
    padding: 8,
    marginLeft: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  },
  modalForm: {
    flex: 1,
    padding: 20,
    paddingBottom: 0,
  },
  formSection: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.input,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.input,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  locationButtonText: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
  },
  selectedAddressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  selectedAddress: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  defaultToggle: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  defaultToggleContent: {
    flex: 1,
    marginLeft: 12,
  },
  defaultToggleSubtext: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  defaultToggleText: {
    fontSize: 16,
    color: colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 30,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 12,
    backgroundColor: colors.surface,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  saveButton: {
    flex: 2,
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});