import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import * as Location from 'expo-location';
import { MapPin, Navigation, Crosshair, X, Home, Building, CheckCircle } from 'lucide-react-native';

export interface AddressComponents {
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  landmark: string;
  fullAddress: string;
}

interface LocationPickerProps {
  onAddressSelect: (address: AddressComponents) => void;
  onClose: () => void;
  initialAddress?: AddressComponents;
}

export default function LocationPicker({ onAddressSelect, onClose, initialAddress }: LocationPickerProps) {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [address, setAddress] = useState<AddressComponents>({
    street: '',
    area: '',
    city: '',
    state: '',
    pincode: '',
    landmark: '',
    fullAddress: '',
  });
  const [loading, setLoading] = useState(false);
  const [addressType, setAddressType] = useState<'home' | 'office'>('home');

  useEffect(() => {
    if (initialAddress) {
      setAddress(initialAddress);
    }
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location Permission', 'Please allow location access to automatically fill your address');
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setLocation(currentLocation);
      await reverseGeocode(currentLocation.coords.latitude, currentLocation.coords.longitude);
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Could not get your location. Please fill address manually.');
    } finally {
      setLoading(false);
    }
  };

  const reverseGeocode = async (latitude: number, longitude: number) => {
    try {
      const results = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (results.length > 0) {
        const result = results[0];
        const newAddress: AddressComponents = {
          street: result.street || 'Unknown Street',
          area: result.district || result.subregion || 'Unknown Area',
          city: result.city || 'Unknown City',
          state: result.region || 'Unknown State',
          pincode: result.postalCode || '',
          landmark: '',
          fullAddress: `${result.street || 'Unknown Street'}, ${result.district || 'Unknown Area'}, ${result.city || 'Unknown City'}, ${result.region || 'Unknown State'} ${result.postalCode || ''}`.trim(),
        };
        setAddress(newAddress);
      }
    } catch (error) {
      console.error('Error reverse geocoding:', error);
    }
  };

  const handleSaveAddress = () => {
    if (!address.street || !address.city) {
      Alert.alert('Missing Information', 'Please fill in at least Street and City');
      return;
    }
    onAddressSelect(address);
  };

  const updateFullAddress = () => {
    const parts = [
      address.street,
      address.area,
      address.city,
      address.state,
      address.pincode
    ].filter(Boolean);
    
    const fullAddress = parts.join(', ');
    setAddress(prev => ({ ...prev, fullAddress }));
  };

  useEffect(() => {
    updateFullAddress();
  }, [address.street, address.area, address.city, address.state, address.pincode]);

  return (
    <View style={styles.container}>
      {/* Simple Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <X size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Your Address</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Location Status */}
        <View style={styles.locationSection}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>Getting your location...</Text>
            </View>
          ) : location ? (
            <View style={styles.successContainer}>
              <CheckCircle size={24} color="#34C759" />
              <Text style={styles.successText}>Location found! Address filled automatically</Text>
            </View>
          ) : (
            <View style={styles.locationButtonContainer}>
              <TouchableOpacity style={styles.locationButton} onPress={getCurrentLocation}>
                <Crosshair size={24} color="#007AFF" />
                <Text style={styles.locationButtonText}>Use My Current Location</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Address Type */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What type of address is this?</Text>
          <View style={styles.typeButtons}>
            <TouchableOpacity 
              style={[styles.typeButton, addressType === 'home' ? styles.typeButtonActive : null]}
              onPress={() => setAddressType('home')}
            >
              <Home size={24} color={addressType === 'home' ? '#007AFF' : '#666'} />
              <Text style={[styles.typeButtonText, addressType === 'home' ? styles.typeButtonTextActive : null]}>
                Home
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.typeButton, addressType === 'office' ? styles.typeButtonActive : null]}
              onPress={() => setAddressType('office')}
            >
              <Building size={24} color={addressType === 'office' ? '#007AFF' : '#666'} />
              <Text style={[styles.typeButtonText, addressType === 'office' ? styles.typeButtonTextActive : null]}>
                Office
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Simple Address Form */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Address Details</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Street Name *</Text>
            <TextInput
              style={styles.input}
              value={address.street}
              onChangeText={(text) => setAddress(prev => ({ ...prev, street: text }))}
              placeholder="Enter your street name"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Area/Locality</Text>
            <TextInput
              style={styles.input}
              value={address.area}
              onChangeText={(text) => setAddress(prev => ({ ...prev, area: text }))}
              placeholder="Enter your area or locality"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>City *</Text>
            <TextInput
              style={styles.input}
              value={address.city}
              onChangeText={(text) => setAddress(prev => ({ ...prev, city: text }))}
              placeholder="Enter your city name"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>State</Text>
            <TextInput
              style={styles.input}
              value={address.state}
              onChangeText={(text) => setAddress(prev => ({ ...prev, state: text }))}
              placeholder="Enter your state"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Pincode</Text>
            <TextInput
              style={styles.input}
              value={address.pincode}
              onChangeText={(text) => setAddress(prev => ({ ...prev, pincode: text }))}
              placeholder="Enter 6-digit pincode"
              keyboardType="numeric"
              maxLength={6}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Landmark (Optional)</Text>
            <TextInput
              style={styles.input}
              value={address.landmark}
              onChangeText={(text) => setAddress(prev => ({ ...prev, landmark: text }))}
              placeholder="e.g., Near temple, Behind mall"
            />
          </View>
        </View>

        {/* Address Preview */}
        {address.fullAddress ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Complete Address</Text>
            <View style={styles.addressPreview}>
              <MapPin size={20} color="#007AFF" />
              <Text style={styles.addressPreviewText}>{address.fullAddress}</Text>
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Simple Save Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.saveButton}
          onPress={handleSaveAddress}
        >
          <Text style={styles.saveButtonText}>Save Address</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  locationSection: {
    paddingVertical: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  successContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  successText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  locationButtonContainer: {
    alignItems: 'center',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 12,
  },
  locationButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  typeButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 2,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    gap: 8,
  },
  typeButtonActive: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#666',
  },
  typeButtonTextActive: {
    color: '#007AFF',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
  },
  addressPreview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    gap: 12,
  },
  addressPreviewText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 30,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    backgroundColor: '#FFF',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
  },
}); 