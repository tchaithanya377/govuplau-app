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
import { ArrowLeft, MapPin, Plus, CreditCard as Edit, Trash2, Chrome as Home, Building, Star, X } from 'lucide-react-native';
import { useAuth } from '@/hooks/useAuth';
import { authService, Address } from '@/services/authService';
import { useApp } from '@/contexts/AppContext';

export default function AddressesScreen() {
  const { user, userProfile, refreshUserProfile } = useAuth();
  const { t, colors, isDarkMode } = useApp();
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [formData, setFormData] = useState({
    label: '',
    address: '',
    isDefault: false,
  });

  const resetForm = () => {
    setFormData({
      label: '',
      address: '',
      isDefault: false,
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
    });
    setEditingAddress(address);
    setShowAddModal(true);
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
                        {address.isDefault && (
                          <View style={dynamicStyles.defaultBadge}>
                            <Star size={12} color={colors.accent} fill={colors.accent} />
                            <Text style={dynamicStyles.defaultText}>Default</Text>
                          </View>
                        )}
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
                  <Text style={dynamicStyles.modalTitle}>
                    {editingAddress ? 'Edit Address' : 'Add New Address'}
                  </Text>
                  <TouchableOpacity onPress={() => setShowAddModal(false)}>
                    <X size={24} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={dynamicStyles.modalForm}>
                  <View style={dynamicStyles.inputContainer}>
                    <Text style={dynamicStyles.inputLabel}>Address Label *</Text>
                    <TextInput
                      style={dynamicStyles.input}
                      placeholder="e.g., Home, Office, etc."
                      value={formData.label}
                      onChangeText={(value) => setFormData(prev => ({ ...prev, label: value }))}
                      placeholderTextColor={colors.placeholder}
                    />
                  </View>

                  <View style={dynamicStyles.inputContainer}>
                    <Text style={dynamicStyles.inputLabel}>Full Address *</Text>
                    <TextInput
                      style={[dynamicStyles.input, dynamicStyles.textArea]}
                      placeholder="Enter complete address with landmarks"
                      value={formData.address}
                      onChangeText={(value) => setFormData(prev => ({ ...prev, address: value }))}
                      multiline
                      numberOfLines={4}
                      placeholderTextColor={colors.placeholder}
                    />
                  </View>

                  <TouchableOpacity 
                    style={dynamicStyles.defaultToggle}
                    onPress={() => setFormData(prev => ({ ...prev, isDefault: !prev.isDefault }))}
                  >
                    <View style={[
                      dynamicStyles.checkbox,
                      formData.isDefault && dynamicStyles.checkboxActive
                    ]}>
                      {formData.isDefault && <Star size={12} color="#FFFFFF" fill="#FFFFFF" />}
                    </View>
                    <Text style={dynamicStyles.defaultToggleText}>Set as default address</Text>
                  </TouchableOpacity>
                </ScrollView>

                <View style={dynamicStyles.modalActions}>
                  <TouchableOpacity 
                    style={dynamicStyles.cancelButton}
                    onPress={() => setShowAddModal(false)}
                  >
                    <Text style={dynamicStyles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[dynamicStyles.saveButton, loading && dynamicStyles.saveButtonDisabled]}
                    onPress={handleSaveAddress}
                    disabled={loading}
                  >
                    <Text style={dynamicStyles.saveButtonText}>
                      {loading ? 'Saving...' : editingAddress ? 'Update' : 'Add Address'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </SafeAreaView>
          </View>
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSafeArea: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  },
  modalForm: {
    flex: 1,
    padding: 20,
  },
  inputContainer: {
    marginBottom: 20,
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
  defaultToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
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
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    height: 48,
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
    height: 48,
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