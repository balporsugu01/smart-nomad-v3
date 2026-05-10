import React, { useContext, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Modal, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { TripContext } from '@/src/context/TripContext';
import { WeatherService } from '@/src/services/WeatherService';
import { GeminiService } from '@/src/services/GeminiService';

let MapView: any;
let Marker: any;
if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Marker = Maps.Marker;
}
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import * as Haptics from 'expo-haptics';
import { Weather } from '@/src/types';

const { width } = Dimensions.get('window');

export default function ItineraryScreen() {
  const tripContext = useContext(TripContext);
  
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [activeDayId, setActiveDayId] = useState<string | null>(null);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null);

  // Modals state
  const [isEditDayModalVisible, setIsEditDayModalVisible] = useState(false);
  const [editDayTitle, setEditDayTitle] = useState('');
  
  const [isAddItemModalVisible, setIsAddItemModalVisible] = useState(false);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemExpense, setNewItemExpense] = useState('');

  const mapRef = useRef<any>(null);

  useEffect(() => {
    if (tripContext?.trips.length && !activeTripId) {
      setActiveTripId(tripContext.trips[0].id);
    }
  }, [tripContext?.trips]);

  const activeTrip = tripContext?.trips.find(t => t.id === activeTripId);

  useEffect(() => {
    if (activeTrip && activeTrip.days.length > 0 && (!activeDayId || !activeTrip.days.find(d => d.id === activeDayId))) {
      setActiveDayId(activeTrip.days[0].id);
    }
  }, [activeTrip]);

  useEffect(() => {
    if (activeTrip) {
      fetchWeatherAndAI();
    }
  }, [activeTrip?.baseLocation.latitude, activeTrip?.baseLocation.longitude]);

  const fetchWeatherAndAI = async () => {
    if (!activeTrip) return;
    const w = await WeatherService.getLiveWeather(activeTrip.baseLocation.latitude, activeTrip.baseLocation.longitude);
    setWeather(w);
    setAiRecommendation(GeminiService.getSmartRecommendation(w));
  };

  if (!tripContext || !activeTrip || tripContext.trips.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No trips found. Create one from the Dashboard.</Text>
      </View>
    );
  }

  const activeDay = activeTrip.days.find(d => d.id === activeDayId) || activeTrip.days[0];
  
  // Calculate daily total
  const dailyTotal = activeDay.items.reduce((acc, item) => {
    if (item.expense) {
      return acc + item.expense.amount;
    }
    return acc;
  }, 0);

  const targetRate = tripContext.exchangeRates[activeTrip.targetCurrency] || 1;
  const convertedTotal = dailyTotal * targetRate;

  const handleSaveDayTitle = () => {
    if (activeTripId && activeDayId && editDayTitle) {
      tripContext.updateDayTitle(activeTripId, activeDayId, editDayTitle);
      setIsEditDayModalVisible(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleAddItem = () => {
     if (activeTripId && activeDayId && newItemTitle) {
       tripContext.addItineraryItem(activeTripId, activeDayId, {
         title: newItemTitle,
         type: 'activity',
         expense: newItemExpense ? { amount: parseFloat(newItemExpense), currency: activeTrip.baseCurrency } : undefined
       });
       setIsAddItemModalVisible(false);
       setNewItemTitle('');
       setNewItemExpense('');
       Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
     }
  };

  const handleDeleteItem = (itemId: string) => {
     Alert.alert('Delete Item', 'Are you sure?', [
       { text: 'Cancel', style: 'cancel' },
       { text: 'Delete', style: 'destructive', onPress: () => {
          if (activeTripId && activeDayId) {
            tripContext.deleteItineraryItem(activeTripId, activeDayId, itemId);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          }
       }}
     ]);
  };

  return (
    <View style={styles.container}>
      {/* Trip Switcher Header */}
      <View style={styles.tripSwitcherContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tripSwitcher}>
          {tripContext.trips.map(trip => (
            <TouchableOpacity 
              key={trip.id} 
              style={[styles.tripTab, activeTripId === trip.id && styles.tripTabActive]}
              onPress={() => {
                 setActiveTripId(trip.id);
                 Haptics.selectionAsync();
              }}
            >
              <Text style={[styles.tripTabText, activeTripId === trip.id && styles.tripTabTextActive]}>
                {trip.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Map View */}
      <View style={styles.mapContainer}>
        {Platform.OS === 'web' ? (
           <View style={{flex: 1, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center'}}>
             <Text style={{color: '#aaa'}}>Map view not supported on web</Text>
           </View>
        ) : (
          <MapView
            ref={mapRef}
            style={styles.map}
            userInterfaceStyle="dark"
            initialRegion={{
              latitude: activeTrip.baseLocation.latitude,
              longitude: activeTrip.baseLocation.longitude,
              latitudeDelta: 0.0922,
              longitudeDelta: 0.0421,
            }}
          >
            <Marker 
               coordinate={{ latitude: activeTrip.baseLocation.latitude, longitude: activeTrip.baseLocation.longitude }}
               title={activeTrip.baseLocation.name}
            />
            {/* Future: Map activeDay.items if they have coordinates */}
          </MapView>
        )}
      </View>

      {/* Daily Status Bar */}
      <View style={styles.statusBar}>
        <View style={styles.statusItem}>
          <Ionicons name={WeatherService.getWeatherIcon(weather?.weatherCode || 0) as any} size={20} color="#fff" />
          <Text style={styles.statusText}>{weather ? `${weather.temperature}°C` : '--'}</Text>
        </View>
        <View style={styles.statusItem}>
           <Text style={styles.statusLabel}>Rate:</Text>
           <Text style={styles.statusText}>{activeTrip.baseCurrency}/{activeTrip.targetCurrency} {(tripContext.exchangeRates[activeTrip.targetCurrency] || 1).toFixed(2)}</Text>
        </View>
        <View style={styles.statusItem}>
           <Text style={styles.statusLabel}>Total:</Text>
           <Text style={styles.statusText}>{convertedTotal.toFixed(2)} {activeTrip.targetCurrency}</Text>
        </View>
      </View>

      {/* AI Recommendation */}
      {aiRecommendation && (
        <View style={styles.aiBanner}>
          <Ionicons name="sparkles" size={16} color="#ffd700" />
          <Text style={styles.aiBannerText}>{aiRecommendation}</Text>
        </View>
      )}

      {/* Day Switcher */}
      <View style={styles.daySwitcherContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {activeTrip.days.map((day) => (
            <TouchableOpacity 
              key={day.id}
              style={[styles.dayTab, activeDayId === day.id && styles.dayTabActive]}
              onPress={() => {
                 setActiveDayId(day.id);
                 Haptics.selectionAsync();
              }}
              onLongPress={() => {
                 setEditDayTitle(day.title);
                 setIsEditDayModalVisible(true);
                 Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }}
            >
              <Text style={[styles.dayTabText, activeDayId === day.id && styles.dayTabTextActive]}>
                {day.title}
              </Text>
              <Text style={styles.dayDateText}>{dayjs(day.date).format('MMM D')}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Itinerary Items */}
      <ScrollView style={styles.itemsContainer}>
         {activeDay.items.length === 0 ? (
            <View style={styles.emptyItems}>
              <Text style={styles.emptyItemsText}>No items scheduled for this day.</Text>
            </View>
         ) : (
           activeDay.items.map((item) => (
             <View key={item.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <TouchableOpacity onPress={() => handleDeleteItem(item.id)}>
                    <Ionicons name="close-circle" size={24} color="#555" />
                  </TouchableOpacity>
                </View>
                {item.expense && (
                  <View style={styles.expenseBadge}>
                     <Text style={styles.expenseText}>{item.expense.amount} {item.expense.currency}</Text>
                  </View>
                )}
             </View>
           ))
         )}
         
         <TouchableOpacity 
           style={styles.addButton}
           onPress={() => setIsAddItemModalVisible(true)}
         >
           <Ionicons name="add" size={24} color="#0a7ea4" />
           <Text style={styles.addButtonText}>Add Activity / Expense</Text>
         </TouchableOpacity>
         <View style={{height: 100}} />
      </ScrollView>

      {/* Cross-Platform Edit Day Title Modal */}
      <Modal visible={isEditDayModalVisible} transparent animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
           <View style={styles.modalContent}>
             <Text style={styles.modalTitle}>Rename Day</Text>
             <TextInput 
               style={styles.modalInput}
               value={editDayTitle}
               onChangeText={setEditDayTitle}
               autoFocus
             />
             <View style={styles.modalActions}>
               <TouchableOpacity onPress={() => setIsEditDayModalVisible(false)} style={styles.modalButton}>
                 <Text style={styles.modalButtonText}>Cancel</Text>
               </TouchableOpacity>
               <TouchableOpacity onPress={handleSaveDayTitle} style={[styles.modalButton, { backgroundColor: '#0a7ea4' }]}>
                 <Text style={[styles.modalButtonText, { color: '#fff' }]}>Save</Text>
               </TouchableOpacity>
             </View>
           </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Cross-Platform Add Item Modal */}
      <Modal visible={isAddItemModalVisible} transparent animationType="slide">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
           <View style={styles.modalContent}>
             <Text style={styles.modalTitle}>Add to Itinerary</Text>
             
             <Text style={styles.modalLabel}>Title</Text>
             <TextInput 
               style={styles.modalInput}
               placeholder="e.g. Visit Museum"
               placeholderTextColor="#666"
               value={newItemTitle}
               onChangeText={setNewItemTitle}
             />

             <Text style={styles.modalLabel}>Expense (Optional in {activeTrip.baseCurrency})</Text>
             <TextInput 
               style={styles.modalInput}
               placeholder="e.g. 50"
               placeholderTextColor="#666"
               keyboardType="numeric"
               value={newItemExpense}
               onChangeText={setNewItemExpense}
             />

             <View style={styles.modalActions}>
               <TouchableOpacity onPress={() => setIsAddItemModalVisible(false)} style={styles.modalButton}>
                 <Text style={styles.modalButtonText}>Cancel</Text>
               </TouchableOpacity>
               <TouchableOpacity onPress={handleAddItem} style={[styles.modalButton, { backgroundColor: '#0a7ea4' }]}>
                 <Text style={[styles.modalButtonText, { color: '#fff' }]}>Add</Text>
               </TouchableOpacity>
             </View>
           </View>
        </KeyboardAvoidingView>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#121212',
  },
  emptyText: {
    color: '#aaa',
    fontSize: 16,
  },
  container: {
    flex: 1,
    backgroundColor: '#121212',
    paddingTop: 50,
  },
  tripSwitcherContainer: {
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  tripSwitcher: {
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  tripTab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginHorizontal: 5,
    borderRadius: 20,
    backgroundColor: '#1e1e1e',
  },
  tripTabActive: {
    backgroundColor: '#0a7ea4',
  },
  tripTabText: {
    color: '#aaa',
    fontWeight: '600',
  },
  tripTabTextActive: {
    color: '#fff',
  },
  mapContainer: {
    height: 200,
    width: '100%',
  },
  map: {
    flex: 1,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusLabel: {
    color: '#888',
    fontSize: 12,
    marginRight: 4,
  },
  statusText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 4,
  },
  aiBanner: {
    backgroundColor: '#2a2a0a',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#4a4a0a',
  },
  aiBannerText: {
    color: '#ffd700',
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
  },
  daySwitcherContainer: {
    backgroundColor: '#1e1e1e',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  dayTab: {
    paddingHorizontal: 20,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#333',
  },
  dayTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#0a7ea4',
  },
  dayTabText: {
    color: '#888',
    fontWeight: 'bold',
    fontSize: 16,
  },
  dayTabTextActive: {
    color: '#fff',
  },
  dayDateText: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
  },
  itemsContainer: {
    flex: 1,
    padding: 20,
  },
  emptyItems: {
    padding: 40,
    alignItems: 'center',
  },
  emptyItemsText: {
    color: '#666',
    fontStyle: 'italic',
  },
  itemCard: {
    backgroundColor: '#1e1e1e',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#0a7ea4',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  expenseBadge: {
    backgroundColor: '#2a2a2a',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 8,
  },
  expenseText: {
    color: '#4ade80',
    fontSize: 12,
    fontWeight: 'bold',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#333',
    borderStyle: 'dashed',
    borderRadius: 8,
    marginTop: 10,
  },
  addButtonText: {
    color: '#0a7ea4',
    marginLeft: 8,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalLabel: {
    color: '#aaa',
    fontSize: 12,
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: '#2a2a2a',
    color: '#fff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#444',
    marginBottom: 20,
    fontSize: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginLeft: 10,
  },
  modalButtonText: {
    color: '#aaa',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
