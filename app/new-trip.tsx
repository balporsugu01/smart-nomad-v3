import React, { useState, useContext, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Platform, KeyboardAvoidingView } from 'react-native';
import { useRouter } from 'expo-router';
import { TripContext } from '@/src/context/TripContext';
import { GooglePlacesService } from '@/src/services/GooglePlacesService';
import dayjs from 'dayjs';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import BottomSheet, { BottomSheetFlatList, BottomSheetBackdrop } from '@gorhom/bottom-sheet';

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'TRY', name: 'Turkish Lira' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CAD', name: 'Canadian Dollar' },
];

export default function NewTripScreen() {
  const router = useRouter();
  const tripContext = useContext(TripContext);
  
  const [title, setTitle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<any | null>(null);
  
  // Minimal manual date selection for demo purposes (can be replaced with datetimepicker)
  const [startDate, setStartDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [endDate, setEndDate] = useState(dayjs().add(3, 'day').format('YYYY-MM-DD'));
  
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [targetCurrency, setTargetCurrency] = useState('TRY');

  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['50%', '75%'], []);
  const [pickingCurrencyFor, setPickingCurrencyFor] = useState<'base' | 'target'>('base');

  const handleSearch = async () => {
    if (searchQuery.trim() === '') return;
    const results = await GooglePlacesService.searchLocation(searchQuery);
    setSearchResults(results);
  };

  const handleSave = async () => {
    if (!title || !selectedLocation || !tripContext) return;
    
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    await tripContext.addTrip({
      title,
      baseLocation: selectedLocation,
      startDate: dayjs(startDate).toISOString(),
      endDate: dayjs(endDate).toISOString(),
      baseCurrency,
      targetCurrency,
    });
    
    router.back();
  };

  const openCurrencyPicker = (type: 'base' | 'target') => {
    setPickingCurrencyFor(type);
    bottomSheetRef.current?.expand();
  };

  const renderBackdrop = (props: any) => (
    <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 100 }}>
        <Text style={styles.label}>Trip Title</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Summer in Tokyo"
          placeholderTextColor="#666"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Destination</Text>
        <View style={styles.searchRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            placeholder="Search city..."
            placeholderTextColor="#666"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
          />
          <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
            <Ionicons name="search" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {searchResults.length > 0 && !selectedLocation && (
          <View style={styles.resultsContainer}>
            {searchResults.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.resultItem}
                onPress={() => {
                  setSelectedLocation(item);
                  setSearchQuery(item.name);
                  setSearchResults([]);
                }}
              >
                <Text style={styles.resultText} numberOfLines={1}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={styles.label}>Start Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              value={startDate}
              onChangeText={setStartDate}
            />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>End Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              value={endDate}
              onChangeText={setEndDate}
            />
          </View>
        </View>

        <Text style={styles.label}>Currencies</Text>
        <View style={styles.currencyRow}>
           <TouchableOpacity style={styles.currencyBox} onPress={() => openCurrencyPicker('base')}>
              <Text style={styles.currencyLabel}>Base</Text>
              <Text style={styles.currencyValue}>{baseCurrency}</Text>
           </TouchableOpacity>
           <Ionicons name="arrow-forward" size={24} color="#888" />
           <TouchableOpacity style={styles.currencyBox} onPress={() => openCurrencyPicker('target')}>
              <Text style={styles.currencyLabel}>Target</Text>
              <Text style={styles.currencyValue}>{targetCurrency}</Text>
           </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.saveButton, (!title || !selectedLocation) && styles.saveButtonDisabled]} 
          onPress={handleSave}
          disabled={!title || !selectedLocation}
        >
          <Text style={styles.saveButtonText}>Create Trip</Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomSheet
        ref={bottomSheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: '#1e1e1e' }}
        handleIndicatorStyle={{ backgroundColor: '#fff' }}
      >
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Select Currency</Text>
        </View>
        <BottomSheetFlatList
          data={CURRENCIES}
          keyExtractor={(item) => item.code}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.currencyListItem}
              onPress={() => {
                if (pickingCurrencyFor === 'base') setBaseCurrency(item.code);
                else setTargetCurrency(item.code);
                bottomSheetRef.current?.close();
                Haptics.selectionAsync();
              }}
            >
              <Text style={styles.currencyListCode}>{item.code}</Text>
              <Text style={styles.currencyListName}>{item.name}</Text>
            </TouchableOpacity>
          )}
        />
      </BottomSheet>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 20,
  },
  label: {
    color: '#aaa',
    fontSize: 14,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#1e1e1e',
    color: '#fff',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 16,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  searchButton: {
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 8,
    marginLeft: 8,
  },
  resultsContainer: {
    backgroundColor: '#1e1e1e',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 16,
    marginTop: -8,
  },
  resultItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  resultText: {
    color: '#fff',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  half: {
    width: '48%',
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1e1e1e',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 24,
  },
  currencyBox: {
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    minWidth: 100,
  },
  currencyLabel: {
    color: '#aaa',
    fontSize: 12,
    marginBottom: 4,
  },
  currencyValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  saveButton: {
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonDisabled: {
    backgroundColor: '#333',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  sheetHeader: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    alignItems: 'center',
  },
  sheetTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  currencyListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  currencyListCode: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    width: 60,
  },
  currencyListName: {
    color: '#aaa',
    fontSize: 16,
  },
});
