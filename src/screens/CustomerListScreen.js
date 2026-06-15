import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, TextInput, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllCustomers, deleteCustomer } from '../database/db';
import { exportToExcel } from '../utils/exportExcel';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'scheduled', label: '🔁 Has Schedule' },
  { key: 'unscheduled', label: '⚠️ No Schedule' },
];

export default function CustomerListScreen({ navigation }) {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    setCustomers(await getAllCustomers());
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = customers.filter(c => {
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search);
    const matchFilter =
      filter === 'all' ||
      (filter === 'scheduled' && c.recurring_type && c.recurring_type !== 'None') ||
      (filter === 'unscheduled' && (!c.recurring_type || c.recurring_type === 'None'));
    return matchSearch && matchFilter;
  });

  const confirmDelete = (customer) => {
    Alert.alert(
      'Delete Customer',
      `Delete ${customer.name}? All their service records will also be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => { await deleteCustomer(customer.id); load(); },
        },
      ]
    );
  };

  const handleExport = async () => {
    try { await exportToExcel(); }
    catch (e) { Alert.alert('Export Failed', e.message); }
  };

  const unscheduledCount = customers.filter(c => !c.recurring_type || c.recurring_type === 'None').length;

  return (
    <View style={styles.container}>
      {/* Search + Export */}
      <View style={styles.topRow}>
        <TextInput
          style={styles.search}
          placeholder="Search by name or phone..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
        />
        <TouchableOpacity style={styles.exportBtn} onPress={handleExport}>
          <Text style={styles.exportBtnText}>📤 Export</Text>
        </TouchableOpacity>
      </View>

      {/* Filter chips */}
      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.filterChipText, filter === f.key && styles.filterChipTextActive]}>
              {f.label}
              {f.key === 'unscheduled' && unscheduledCount > 0 ? `  ${unscheduledCount}` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {filter === 'unscheduled'
                ? 'All customers have a recurring schedule set! ✅'
                : search ? 'No customers found.'
                : 'No customers yet. Tap + to add one.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('CustomerDetail', { customerId: item.id, customerName: item.name })}
            onLongPress={() => confirmDelete(item)}
          >
            <View style={styles.cardInfo}>
              <Text style={styles.cardName}>{item.name}</Text>
              <Text style={styles.cardPhone}>{item.phone}</Text>
              <View style={styles.cardTagRow}>
                <View style={styles.machineTag}>
                  <Text style={styles.machineTagText}>{item.machine_type}</Text>
                </View>
                {item.recurring_type && item.recurring_type !== 'None' ? (
                  <View style={styles.recurringTag}>
                    <Text style={styles.recurringTagText}>🔁 {item.recurring_type}</Text>
                  </View>
                ) : (
                  <View style={styles.noScheduleTag}>
                    <Text style={styles.noScheduleTagText}>No Schedule</Text>
                  </View>
                )}
              </View>
              {item.address ? <Text style={styles.cardAddress}>{item.address}</Text> : null}
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddCustomer')}
      >
        <Text style={styles.fabText}>+ Add Customer</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  topRow: { flexDirection: 'row', margin: 12, marginBottom: 8, gap: 8, alignItems: 'center' },
  search: {
    flex: 1, backgroundColor: '#fff', borderRadius: 10,
    padding: 12, fontSize: 16, elevation: 1,
  },
  exportBtn: {
    backgroundColor: '#2e7d32', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12, elevation: 1,
  },
  exportBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 12, marginBottom: 8, gap: 8 },
  filterChip: {
    borderWidth: 1.5, borderColor: '#1976d2', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7, backgroundColor: '#fff',
  },
  filterChipActive: { backgroundColor: '#1565c0', borderColor: '#1565c0' },
  filterChipText: { fontSize: 13, color: '#1976d2', fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },
  emptyContainer: { paddingTop: 40, paddingHorizontal: 20 },
  emptyText: { textAlign: 'center', color: '#888', fontSize: 15 },
  card: {
    backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 10,
    borderRadius: 12, padding: 16, flexDirection: 'row',
    alignItems: 'center', elevation: 2,
  },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 19, fontWeight: '700', color: '#222' },
  cardPhone: { fontSize: 15, color: '#1976d2', marginTop: 3 },
  cardTagRow: { flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' },
  machineTag: { backgroundColor: '#e3f2fd', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  machineTagText: { fontSize: 12, color: '#1565c0', fontWeight: '600' },
  recurringTag: { backgroundColor: '#e8f5e9', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  recurringTagText: { fontSize: 12, color: '#2e7d32', fontWeight: '600' },
  noScheduleTag: { backgroundColor: '#fff3e0', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  noScheduleTagText: { fontSize: 12, color: '#e65100', fontWeight: '600' },
  cardAddress: { fontSize: 13, color: '#888', marginTop: 4 },
  arrow: { fontSize: 28, color: '#bbb', marginLeft: 8 },
  fab: {
    position: 'absolute', bottom: 16, left: 16, right: 16,
    backgroundColor: '#1565c0', borderRadius: 12,
    padding: 16, alignItems: 'center', elevation: 4,
  },
  fabText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
