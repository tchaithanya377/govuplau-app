import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Calendar, Clock, X, Check } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';

interface ScheduleModalProps {
  visible: boolean;
  onClose: () => void;
  onSchedule: (schedule: ScheduleData) => void;
}

interface ScheduleData {
  type: 'one-time' | 'subscription';
  date: string;
  time: string;
  frequency?: 'daily' | 'weekly' | 'monthly';
}

export default function ScheduleModal({ visible, onClose, onSchedule }: ScheduleModalProps) {
  const [selectedType, setSelectedType] = useState<'one-time' | 'subscription'>('one-time');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('6:00 AM');
  const [selectedFrequency, setSelectedFrequency] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const timeSlots = [
    '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM',
    '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM'
  ];

  const frequencies = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
  ];

  const handleSchedule = () => {
    const scheduleData: ScheduleData = {
      type: selectedType,
      date: selectedDate,
      time: selectedTime,
      frequency: selectedType === 'subscription' ? selectedFrequency : undefined,
    };
    onSchedule(scheduleData);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <StatusBar style="light" />
      <View style={styles.modalOverlay}>
        <SafeAreaView style={styles.modalSafeArea}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Schedule Delivery</Text>
              <TouchableOpacity onPress={onClose}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* Delivery Type */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Delivery Type</Text>
              <View style={styles.typeContainer}>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    selectedType === 'one-time' && styles.typeButtonActive
                  ]}
                  onPress={() => setSelectedType('one-time')}
                >
                  <Text style={[
                    styles.typeButtonText,
                    selectedType === 'one-time' && styles.typeButtonTextActive
                  ]}>
                    One-time
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    selectedType === 'subscription' && styles.typeButtonActive
                  ]}
                  onPress={() => setSelectedType('subscription')}
                >
                  <Text style={[
                    styles.typeButtonText,
                    selectedType === 'subscription' && styles.typeButtonTextActive
                  ]}>
                    Subscription
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Date Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Date</Text>
              <TouchableOpacity style={styles.dateButton}>
                <Calendar size={20} color="#6B7280" />
                <Text style={styles.dateButtonText}>
                  {selectedDate || 'Choose date'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Time Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Time</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {timeSlots.map((time) => (
                  <TouchableOpacity
                    key={time}
                    style={[
                      styles.timeSlot,
                      selectedTime === time && styles.timeSlotActive
                    ]}
                    onPress={() => setSelectedTime(time)}
                  >
                    <Text style={[
                      styles.timeSlotText,
                      selectedTime === time && styles.timeSlotTextActive
                    ]}>
                      {time}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Frequency Selection (for subscription) */}
            {selectedType === 'subscription' && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Frequency</Text>
                <View style={styles.frequencyContainer}>
                  {frequencies.map((freq) => (
                    <TouchableOpacity
                      key={freq.value}
                      style={[
                        styles.frequencyButton,
                        selectedFrequency === freq.value && styles.frequencyButtonActive
                      ]}
                      onPress={() => setSelectedFrequency(freq.value as any)}
                    >
                      <Text style={[
                        styles.frequencyButtonText,
                        selectedFrequency === freq.value && styles.frequencyButtonTextActive
                      ]}>
                        {freq.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
            </ScrollView>

            <TouchableOpacity style={styles.scheduleButton} onPress={handleSchedule}>
              <Check size={20} color="#FFFFFF" />
              <Text style={styles.scheduleButtonText}>Schedule Delivery</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 20,
    maxHeight: '80%',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  typeButtonText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
  },
  typeButtonTextActive: {
    color: '#FFFFFF',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    gap: 8,
  },
  dateButtonText: {
    fontSize: 16,
    color: '#374151',
  },
  timeSlot: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#F3F4F6',
  },
  timeSlotActive: {
    backgroundColor: '#2563EB',
  },
  timeSlotText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  timeSlotTextActive: {
    color: '#FFFFFF',
  },
  frequencyContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  frequencyButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  frequencyButtonActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  frequencyButtonText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
  },
  frequencyButtonTextActive: {
    color: '#FFFFFF',
  },
  scheduleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 20,
    gap: 8,
  },
  scheduleButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});