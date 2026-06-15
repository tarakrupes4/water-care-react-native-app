import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getUpcomingServices, markServiceDone, getAllCustomers } from '../database/db';
import { exportToExcel } from '../utils/exportExcel';
import { toDisplay } from '../utils/dateUtils';

export default function HomeScreen({ navigation }) {
  const [upcoming, setUpcoming] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await getUpcomingServices();
    setUpcoming(data);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleExport = async () => {
    try {
      await exportToExcel();
    } catch (e) {
      Alert.alert('Export Failed', e.message);
    }
  };

  const handleMarkDone = async (item) => {
    const customers = await getAllCustomers();
    const customer = customers.find(c => c.id === item.customer_id);
    const recurringLabel = customer?.recurring_type && customer.recurring_type !== 'None'
      ? `Next service will be auto-scheduled (${customer.recurring_type}).`
      : 'No recurring schedule set.';

    Alert.alert(
      'Mark as Done',
      `Mark service for ${item.customer_name} as completed today?\n\n${recurringLabel}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Done', onPress: async () => {
            await markServiceDone(item, customer);
            load();
          },
        },
      ]
    );
  };

  const getDueColor = (dateStr) => {
    if (!dateStr) return '#888';
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = new Date(dateStr);
    const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    if (diff < 0) return '#e53935';
    if (diff <= 14) return '#f57c00';
    return '#388e3c';
  };

  const getDueLabel = (dateStr) => {
    if (!dateStr) return '';
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = new Date(dateStr);
    const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    if (diff < 0) return `${Math.abs(diff)} days overdue`;
    if (diff === 0) return 'Due today';
    return `Due in ${diff} days`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Water Care</Text>
      </View>

      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.bigBtn} onPress={() => navigation.navigate('CustomerList')}>
          <Text style={styles.bigBtnText}>👥  Customers</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.bigBtn, styles.exportBtn]} onPress={handleExport}>
          <Text style={styles.bigBtnText}>📤  Export</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Upcoming / Overdue Services</Text>

      {upcoming.length === 0 ? (
        <Text style={styles.emptyText}>No upcoming services. All clear!</Text>
      ) : (
        <FlatList
          data={upcoming}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <TouchableOpacity
                style={styles.cardMain}
                onPress={() => navigation.navigate('CustomerDetail', { customerId: item.customer_id, customerName: item.customer_name })}
              >
                <View style={styles.cardLeft}>
                  <Text style={styles.cardName}>{item.customer_name}</Text>
                  <Text style={styles.cardService}>{item.service_type}</Text>
                  <Text style={styles.cardPhone}>{item.customer_phone}</Text>
                  {item.recurring_type && item.recurring_type !== 'None'
                    ? <Text style={styles.cardRecurring}>🔁 {item.recurring_type}</Text>
                    : null}
                </View>
                <View style={[styles.dueBadge, { backgroundColor: getDueColor(item.next_due_date) }]}>
                  <Text style={styles.dueDate}>{toDisplay(item.next_due_date)}</Text>
                  <Text style={styles.dueLabel}>{getDueLabel(item.next_due_date)}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={styles.doneBtn} onPress={() => handleMarkDone(item)}>
                <Text style={styles.doneBtnText}>✓ Mark Done</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#1565c0', padding: 20, paddingTop: 50 },
  title: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  btnRow: { flexDirection: 'row', padding: 12, gap: 10 },
  bigBtn: { flex: 1, backgroundColor: '#1976d2', borderRadius: 12, padding: 16, alignItems: 'center' },
  exportBtn: { backgroundColor: '#2e7d32' },
  bigBtnText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#333', paddingHorizontal: 12, paddingBottom: 6 },
  emptyText: { textAlign: 'center', color: '#888', fontSize: 16, marginTop: 40 },
  card: {
    backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 10,
    borderRadius: 12, elevation: 2, overflow: 'hidden',
  },
  cardMain: { flexDirection: 'row', padding: 14, alignItems: 'center' },
  cardLeft: { flex: 1 },
  cardName: { fontSize: 18, fontWeight: '700', color: '#222' },
  cardService: { fontSize: 14, color: '#555', marginTop: 2 },
  cardPhone: { fontSize: 14, color: '#1976d2', marginTop: 4 },
  cardRecurring: { fontSize: 12, color: '#888', marginTop: 3 },
  dueBadge: { borderRadius: 8, padding: 8, alignItems: 'center', minWidth: 110, marginLeft: 8 },
  dueDate: { color: '#fff', fontSize: 13, fontWeight: '700' },
  dueLabel: { color: '#fff', fontSize: 11, marginTop: 2 },
  doneBtn: {
    backgroundColor: '#e8f5e9', padding: 10, alignItems: 'center',
    borderTopWidth: 1, borderTopColor: '#c8e6c9',
  },
  doneBtnText: { color: '#2e7d32', fontSize: 15, fontWeight: '700' },
});
