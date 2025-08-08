import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  SafeAreaView,
  Alert,
  Dimensions,
} from 'react-native';
import { Calendar, Clock, X, Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { subscriptionService, ScheduleData } from '@/services/subscriptionService';

interface ScheduleModalProps {
  visible: boolean;
  onClose: () => void;
  onSchedule: (schedule: ScheduleData) => void;
  productId?: string;
  productName?: string;
  productPrice?: number;
}

const { width } = Dimensions.get('window');

export default function ScheduleModal({ 
  visible, 
  onClose, 
  onSchedule, 
  productId,
  productName,
  productPrice 
}: ScheduleModalProps) {
  const [selectedType, setSelectedType] = useState<'one-time' | 'subscription'>('one-time');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('6:00 AM');
  const [selectedFrequency, setSelectedFrequency] = useState<'daily' | 'weekly' | 'monthly' | '6-month'>('daily');
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [monthlyDate, setMonthlyDate] = useState<number>(1);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showFrequencyDetails, setShowFrequencyDetails] = useState(false);

  const timeSlots = subscriptionService.getDeliveryTimeSlots();
  const frequencies = subscriptionService.getFrequencies();
  const weekDays = subscriptionService.getWeekDays();

  // Set default date to tomorrow
  useEffect(() => {
    if (!selectedDate) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setSelectedDate(tomorrow.toISOString().split('T')[0]);
    }
  }, []);

  const handleDateSelect = (date: string) => {
    setSelectedDate(date);
    setShowDatePicker(false);
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
    setShowTimePicker(false);
  };

  const toggleDaySelection = (day: string) => {
    setSelectedDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day)
        : [...prev, day]
    );
  };

  const handleSchedule = () => {
    const scheduleData: ScheduleData = {
      type: selectedType,
      date: selectedDate,
      time: selectedTime,
      frequency: selectedType === 'subscription' ? selectedFrequency : undefined,
      selectedDays: selectedType === 'subscription' && selectedFrequency === 'weekly' ? selectedDays : undefined,
      monthlyDate: selectedType === 'subscription' && selectedFrequency === 'monthly' ? monthlyDate : undefined,
    };

    const validation = subscriptionService.validateScheduleData(scheduleData);
    if (!validation.isValid) {
      Alert.alert('Validation Error', validation.errors.join('\n'));
      return;
    }

    onSchedule(scheduleData);
    onClose();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const getDiscountInfo = () => {
    if (selectedType === 'subscription') {
      const discount = subscriptionService.getSubscriptionDiscount(selectedFrequency);
      return discount > 0 ? `${(discount * 100).toFixed(0)}% discount` : 'No discount';
    }
    return null;
  };

  const getPriceInfo = () => {
    if (!productPrice) return null;
    
    if (selectedType === 'one-time') {
      return {
        originalPrice: productPrice,
        finalPrice: productPrice,
        discount: 0
      };
    } else {
      const discount = subscriptionService.getSubscriptionDiscount(selectedFrequency);
      const discountAmount = productPrice * discount;
      const finalPrice = productPrice - discountAmount;
      
      return {
        originalPrice: productPrice,
        finalPrice: finalPrice,
        discount: discount
      };
    }
  };

  const generateDateOptions = () => {
    const options = [];
    const today = new Date();
    
    for (let i = 1; i <= 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dateString = date.toISOString().split('T')[0];
      const formattedDate = date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
      });
      options.push({ value: dateString, label: formattedDate });
    }
    
    return options;
  };

  const renderFrequencyDetails = () => {
    if (selectedFrequency === 'weekly') {
      return (
        <View style={styles.frequencyDetails}>
          <Text style={styles.frequencyDetailsTitle}>Select Delivery Days</Text>
          <View style={styles.daysContainer}>
            {weekDays.map((day) => (
              <TouchableOpacity
                key={day.value}
                style={[
                  styles.dayButton,
                  selectedDays.includes(day.value) && styles.dayButtonActive
                ]}
                onPress={() => toggleDaySelection(day.value)}
              >
                <Text style={[
                  styles.dayButtonText,
                  selectedDays.includes(day.value) && styles.dayButtonTextActive
                ]}>
                  {day.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {selectedDays.length > 0 && (
            <Text style={styles.selectedDaysText}>
              Selected: {selectedDays.join(', ')}
            </Text>
          )}
        </View>
      );
    }

    if (selectedFrequency === 'monthly') {
      return (
        <View style={styles.frequencyDetails}>
          <Text style={styles.frequencyDetailsTitle}>Select Monthly Date</Text>
          <View style={styles.monthlyDateContainer}>
            {[1, 5, 10, 15, 20, 25, 30].map((date) => (
              <TouchableOpacity
                key={date}
                style={[
                  styles.monthlyDateButton,
                  monthlyDate === date && styles.monthlyDateButtonActive
                ]}
                onPress={() => setMonthlyDate(date)}
              >
                <Text style={[
                  styles.monthlyDateButtonText,
                  monthlyDate === date && styles.monthlyDateButtonTextActive
                ]}>
                  {date}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.monthlyDateText}>
            Delivery on {monthlyDate}{getOrdinalSuffix(monthlyDate)} of each month
          </Text>
        </View>
      );
    }

    return null;
  };

  const getOrdinalSuffix = (num: number) => {
    const j = num % 10;
    const k = num % 100;
    if (j === 1 && k !== 11) return 'st';
    if (j === 2 && k !== 12) return 'nd';
    if (j === 3 && k !== 13) return 'rd';
    return 'th';
  };

  const dateOptions = generateDateOptions();

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <StatusBar style="light" />
      <View style={styles.modalOverlay}>
        <SafeAreaView style={styles.modalSafeArea}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add to Cart</Text>
              <TouchableOpacity onPress={onClose}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {productName && (
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{productName}</Text>
                {productPrice && (
                  <View style={styles.priceContainer}>
                    <Text style={styles.productPrice}>₹{productPrice}</Text>
                    {selectedType === 'subscription' && (
                      <View style={styles.discountBadge}>
                        <Text style={styles.discountBadgeText}>
                          {getDiscountInfo()}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            )}

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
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
                <TouchableOpacity 
                  style={styles.dateButton}
                  onPress={() => setShowDatePicker(!showDatePicker)}
                >
                  <Calendar size={20} color="#6B7280" />
                  <Text style={styles.dateButtonText}>
                    {selectedDate ? formatDate(selectedDate) : 'Choose date'}
                  </Text>
                  {showDatePicker ? <ChevronUp size={16} color="#6B7280" /> : <ChevronDown size={16} color="#6B7280" />}
                </TouchableOpacity>
                
                {showDatePicker && (
                  <View style={styles.datePickerContainer}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {dateOptions.map((option) => (
                        <TouchableOpacity
                          key={option.value}
                          style={[
                            styles.dateOption,
                            selectedDate === option.value && styles.dateOptionActive
                          ]}
                          onPress={() => handleDateSelect(option.value)}
                        >
                          <Text style={[
                            styles.dateOptionText,
                            selectedDate === option.value && styles.dateOptionTextActive
                          ]}>
                            {option.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Time Selection */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Select Time</Text>
                <TouchableOpacity 
                  style={styles.timeButton}
                  onPress={() => setShowTimePicker(!showTimePicker)}
                >
                  <Clock size={20} color="#6B7280" />
                  <Text style={styles.timeButtonText}>
                    {selectedTime}
                  </Text>
                  {showTimePicker ? <ChevronUp size={16} color="#6B7280" /> : <ChevronDown size={16} color="#6B7280" />}
                </TouchableOpacity>
                
                {showTimePicker && (
                  <View style={styles.timePickerContainer}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {timeSlots.map((time) => (
                        <TouchableOpacity
                          key={time}
                          style={[
                            styles.timeSlot,
                            selectedTime === time && styles.timeSlotActive
                          ]}
                          onPress={() => handleTimeSelect(time)}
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
                )}
              </View>

              {/* Frequency Selection (for subscription) */}
              {selectedType === 'subscription' && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Frequency</Text>
                  <View style={styles.frequencyContainer}>
                    {frequencies.map((freq) => {
                      const discount = subscriptionService.getSubscriptionDiscount(freq.value);
                      const discountAmount = productPrice ? productPrice * discount : 0;
                      const finalPrice = productPrice ? productPrice - discountAmount : 0;
                      
                      return (
                        <TouchableOpacity
                          key={freq.value}
                          style={[
                            styles.frequencyButton,
                            selectedFrequency === freq.value && styles.frequencyButtonActive
                          ]}
                          onPress={() => setSelectedFrequency(freq.value as any)}
                        >
                          <View style={styles.frequencyButtonHeader}>
                            <Text style={[
                              styles.frequencyButtonText,
                              selectedFrequency === freq.value && styles.frequencyButtonTextActive
                            ]}>
                              {freq.label}
                            </Text>
                            {productPrice && discount > 0 && (
                              <View style={[
                                styles.frequencyDiscountBadge,
                                selectedFrequency === freq.value && styles.frequencyDiscountBadgeActive
                              ]}>
                                <Text style={[
                                  styles.frequencyDiscountBadgeText,
                                  selectedFrequency === freq.value && styles.frequencyDiscountBadgeTextActive
                                ]}>
                                  Save ₹{discountAmount.toFixed(2)}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={[
                            styles.frequencyDescription,
                            selectedFrequency === freq.value && styles.frequencyDescriptionActive
                          ]}>
                            {freq.description}
                          </Text>
                          {productPrice && (
                            <Text style={[
                              styles.frequencyPrice,
                              selectedFrequency === freq.value && styles.frequencyPriceActive
                            ]}>
                              ₹{finalPrice.toFixed(2)} per delivery
                            </Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  
                  {/* Frequency Details */}
                  {(selectedFrequency === 'weekly' || selectedFrequency === 'monthly') && (
                    <TouchableOpacity
                      style={styles.frequencyDetailsToggle}
                      onPress={() => setShowFrequencyDetails(!showFrequencyDetails)}
                    >
                      <Text style={styles.frequencyDetailsToggleText}>
                        Configure {selectedFrequency} delivery
                      </Text>
                      {showFrequencyDetails ? <ChevronUp size={16} color="#2563EB" /> : <ChevronDown size={16} color="#2563EB" />}
                    </TouchableOpacity>
                  )}
                  
                  {showFrequencyDetails && renderFrequencyDetails()}
                  
                  {/* Discount Info */}
                  {getDiscountInfo() && (
                    <View style={styles.discountInfo}>
                      <Text style={styles.discountText}>{getDiscountInfo()}</Text>
                    </View>
                  )}
                </View>
              )}

              {/* Summary */}
              <View style={styles.summarySection}>
                <Text style={styles.summaryTitle}>Order Summary</Text>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Type:</Text>
                  <Text style={styles.summaryValue}>
                    {selectedType === 'one-time' ? 'One-time delivery' : `${selectedFrequency} subscription`}
                  </Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Date:</Text>
                  <Text style={styles.summaryValue}>{formatDate(selectedDate)}</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Time:</Text>
                  <Text style={styles.summaryValue}>{selectedTime}</Text>
                </View>
                {selectedType === 'subscription' && selectedFrequency === 'weekly' && selectedDays.length > 0 && (
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Days:</Text>
                    <Text style={styles.summaryValue}>{selectedDays.join(', ')}</Text>
                  </View>
                )}
                {selectedType === 'subscription' && selectedFrequency === 'monthly' && (
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Monthly:</Text>
                    <Text style={styles.summaryValue}>{monthlyDate}{getOrdinalSuffix(monthlyDate)} of each month</Text>
                  </View>
                )}
                
                {/* Price Information */}
                {getPriceInfo() && (
                  <>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>Price:</Text>
                      <Text style={styles.summaryValue}>₹{getPriceInfo()?.originalPrice}</Text>
                    </View>
                    {selectedType === 'subscription' && getPriceInfo()?.discount > 0 && (
                      <>
                        <View style={styles.summaryItem}>
                          <Text style={styles.summaryLabel}>Discount:</Text>
                          <Text style={[styles.summaryValue, styles.discountValue]}>
                            -₹{(getPriceInfo()?.originalPrice! * getPriceInfo()?.discount!).toFixed(2)}
                          </Text>
                        </View>
                        <View style={styles.summaryItem}>
                          <Text style={styles.summaryLabel}>Final Price:</Text>
                          <Text style={[styles.summaryValue, styles.finalPriceValue]}>
                            ₹{getPriceInfo()?.finalPrice.toFixed(2)}
                          </Text>
                        </View>
                      </>
                    )}
                  </>
                )}
              </View>
            </ScrollView>

            <TouchableOpacity style={styles.scheduleButton} onPress={handleSchedule}>
              <Check size={20} color="#FFFFFF" />
              <View style={styles.scheduleButtonContent}>
                <Text style={styles.scheduleButtonText}>
                  {selectedType === 'one-time' ? 'Add to Cart' : 'Add Subscription to Cart'}
                </Text>
                {getPriceInfo() && (
                  <Text style={styles.scheduleButtonPrice}>
                    ₹{getPriceInfo()?.finalPrice.toFixed(2)}
                  </Text>
                )}
              </View>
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
    maxHeight: '90%',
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
  productInfo: {
    backgroundColor: '#F3F4F6',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#059669',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  discountBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  discountBadgeText: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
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
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  dateButtonText: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
    marginLeft: 8,
  },
  datePickerContainer: {
    marginTop: 12,
    paddingVertical: 12,
  },
  dateOption: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dateOptionActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  dateOptionText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  dateOptionTextActive: {
    color: '#FFFFFF',
  },
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  timeButtonText: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
    marginLeft: 8,
  },
  timePickerContainer: {
    marginTop: 12,
    paddingVertical: 12,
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
    gap: 8,
  },
  frequencyButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  frequencyButtonActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  frequencyButtonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  frequencyButtonText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
  },
  frequencyButtonTextActive: {
    color: '#FFFFFF',
  },
  frequencyDiscountBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  frequencyDiscountBadgeActive: {
    backgroundColor: '#FFFFFF',
  },
  frequencyDiscountBadgeText: {
    fontSize: 10,
    color: '#059669',
    fontWeight: '600',
  },
  frequencyDiscountBadgeTextActive: {
    color: '#2563EB',
  },
  frequencyDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  frequencyDescriptionActive: {
    color: '#FFFFFF',
    opacity: 0.8,
  },
  frequencyPrice: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '600',
    marginTop: 4,
  },
  frequencyPriceActive: {
    color: '#FFFFFF',
    opacity: 0.9,
  },
  frequencyDetailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#EBF8FF',
    borderRadius: 8,
    marginTop: 12,
  },
  frequencyDetailsToggleText: {
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '500',
  },
  frequencyDetails: {
    marginTop: 12,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  frequencyDetailsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  daysContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  dayButtonActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  dayButtonText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  dayButtonTextActive: {
    color: '#FFFFFF',
  },
  selectedDaysText: {
    fontSize: 12,
    color: '#059669',
    marginTop: 8,
    fontWeight: '500',
  },
  monthlyDateContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthlyDateButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthlyDateButtonActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  monthlyDateButtonText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  monthlyDateButtonTextActive: {
    color: '#FFFFFF',
  },
  monthlyDateText: {
    fontSize: 12,
    color: '#059669',
    marginTop: 8,
    fontWeight: '500',
  },
  discountInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#D1FAE5',
    borderRadius: 8,
  },
  discountText: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '600',
    textAlign: 'center',
  },
  summarySection: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  discountValue: {
    color: '#DC2626',
    fontWeight: '600',
  },
  finalPriceValue: {
    color: '#059669',
    fontWeight: '700',
    fontSize: 16,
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
  scheduleButtonContent: {
    flex: 1,
    alignItems: 'center',
  },
  scheduleButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  scheduleButtonPrice: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
    marginTop: 2,
    opacity: 0.9,
  },
});