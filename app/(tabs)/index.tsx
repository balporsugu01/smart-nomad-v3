import React, { useContext } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { TripContext } from '@/src/context/TripContext';
import { Colors } from '@/constants/Colors';
import dayjs from 'dayjs';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

export default function DashboardScreen() {
  const tripContext = useContext(TripContext);
  const router = useRouter();

  if (!tripContext) return null;
  const { trips, deleteTrip } = tripContext;

  const handleDelete = (id: string) => {
    Alert.alert('Delete Trip', 'Are you sure you want to delete this trip?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          deleteTrip(id);
        },
      },
    ]);
  };

  const renderTrip = ({ item }: { item: any }) => {
    const daysUntil = dayjs(item.startDate).diff(dayjs(), 'day');
    return (
      <TouchableOpacity 
        style={styles.tripCard}
        onPress={() => {
           Haptics.selectionAsync();
           router.push('/itinerary');
        }}
      >
        <View style={styles.tripHeader}>
          <Text style={styles.tripTitle}>{item.title}</Text>
          <TouchableOpacity onPress={() => handleDelete(item.id)}>
            <Ionicons name="trash-outline" size={20} color="#ff4444" />
          </TouchableOpacity>
        </View>
        <Text style={styles.tripLocation}>
          <Ionicons name="location-outline" size={14} color="#aaa" /> {item.baseLocation.name}
        </Text>
        <Text style={styles.tripDates}>
          {dayjs(item.startDate).format('MMM D, YYYY')} - {dayjs(item.endDate).format('MMM D, YYYY')}
        </Text>
        {daysUntil > 0 && (
          <Text style={styles.countdown}>{daysUntil} days left!</Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>SmartNomad</Text>

      {trips.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="airplane-outline" size={80} color="#555" />
          <Text style={styles.emptyStateTitle}>No Trips Yet</Text>
          <Text style={styles.emptyStateDesc}>Tap the + button below to start your next adventure!</Text>
        </View>
      ) : (
        <FlatList
          data={trips}
          keyExtractor={(item) => item.id}
          renderItem={renderTrip}
          contentContainerStyle={styles.listContainer}
        />
      )}

      <Link href="/new-trip" asChild>
        <TouchableOpacity 
          style={styles.fab}
          onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}
        >
          <Ionicons name="add" size={32} color="#fff" />
        </TouchableOpacity>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    paddingTop: 60,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  tripCard: {
    backgroundColor: '#1e1e1e',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tripTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  tripLocation: {
    fontSize: 14,
    color: '#aaa',
    marginBottom: 8,
  },
  tripDates: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  countdown: {
    fontSize: 14,
    color: '#4ade80',
    fontWeight: 'bold',
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    backgroundColor: '#0a7ea4',
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
    marginBottom: 10,
  },
  emptyStateDesc: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 24,
  },
});
