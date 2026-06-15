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
  const [overdue, setOverdue] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [activeTab, setActiveTab] = useState('overdue');
  const [refreshing, setRefreshing] = useState(false);
  const [processingIds, setProcessingIds] = useState(new Set());

  const load = useCallback(async () => {
    const data = await getUpcomingServices();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const over = [], up = [];
    for (const item of data) {
      const diff = Math.ceil((new Date(item.next_due_date) - today) / (1000 * 60 * 60 * 24));
      if (diff <= 14) over.push({ ...item, diff });
      else up.push({ ...item, diff });
    }
    setOverdue(over);
    setUpcoming(up);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleExport = async () => {
    try { await exportToExcel(); }
    catch (e) { Alert.alert('Export Failed', e.message); }
  };

  const handleMarkDone = async (item) => {
    if (processingIds.has(item.id)) return;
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
            setProcessingIds(prev => new Set([...prev, item.id]));
            await markServiceDone(item, customer);
            await load();
            setProcessingIds(prev => { const s = new Set(prev); s.delete(item.id); return s; });
          },
        },
      ]
    );
  };

  const getDueColor = (diff) => {
    if (diff < 0) return '#e53935';
    if (diff <= 14) return '#f57c00';
    return '#388e3c';
  };

  const getDueLabel = (diff) => {
    if (diff < 0) return `${Math.abs(diff)} days overdue`;
    if (diff === 0) return 'Due today';
    return `Due in ${diff} days`;
  };

  const renderCard = ({ item }) => (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.cardMain}
        onPress={() => navigation.navigate('CustomerDetail', {
          customerId: item.customer_id, customerName: item.customer_name,
        })}
      >
        <View style={styles.cardLeft}>
          <Text style={styles.cardName}>{item.customer_name}</Text>
          <Text style={styles.cardService}>{item.service_type}</Text>
          <Text style={styles.cardPhone}>{item.customer_phone}</Text>
          {item.recurring_type && item.recurring_type !== 'None'
            ? <Text style={styles.cardRecurring}>🔁 {item.recurring_type}</Text> : null}
        </View>
        <View style={[styles.dueBadge, { backgroundColor: getDueColor(item.diff) }]}>
          <Text style={styles.dueDate}>{toDisplay(item.next_due_date)}</Text>
          <Text style={styles.dueLabel}>{getDueLabel(item.diff)}</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.doneBtn, processingIds.has(item.id) && styles.doneBtnDisabled]}
        onPress={() => handleMarkDone(item)}
        disabled={processingIds.has(item.id)}
      >
        <Text style={styles.doneBtnText}>
          {processingIds.has(item.id) ? '⏳  Processing...' : '✓  Mark Done'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const activeData = activeTab === 'overdue' ? overdue : upcoming;

  return (
    <View style={styles.container}>
      {/* Top action buttons */}
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.bigBtn} onPress={() => navigation.navigate('CustomerList')}>
          <Text style={styles.bigBtnText}>👥  Customers</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.bigBtn, styles.exportBtn]} onPress={handleExport}>
          <Text style={styles.bigBtnText}>📤  Export</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'overdue' && styles.tabActive]}
          onPress={() => setActiveTab('overdue')}
        >
          <Text style={[styles.tabText, activeTab === 'overdue' && styles.tabTextActive]}>
            ⚠️  Due / Overdue
          </Text>
          {overdue.length > 0 && (
            <View style={[styles.tabBadge, { backgroundColor: activeTab === 'overdue' ? '#fff' : '#e53935' }]}>
              <Text style={[styles.tabBadgeText, { color: activeTab === 'overdue' ? '#1565c0' : '#fff' }]}>
                {overdue.length}
              </Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'upcoming' && styles.tabActive]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' && styles.tabTextActive]}>
            📅  Upcoming
          </Text>
          {upcoming.length > 0 && (
            <View style={[styles.tabBadge, { backgroundColor: activeTab === 'upcoming' ? '#fff' : '#388e3c' }]}>
              <Text style={[styles.tabBadgeText, { color: activeTab === 'upcoming' ? '#1565c0' : '#fff' }]}>
                {upcoming.length}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* List */}
      <FlatList
        data={activeData}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderCard}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ padding: 12, paddingTop: 8 }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {activeTab === 'overdue' ? 'No overdue services. All clear! ✅' : 'No upcoming services scheduled.'}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  btnRow: { flexDirection: 'row', padding: 12, paddingBottom: 8, gap: 10 },
  bigBtn: { flex: 1, backgroundColor: '#1976d2', borderRadius: 12, padding: 14, alignItems: 'center' },
  exportBtn: { backgroundColor: '#2e7d32' },
  bigBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  tabBar: { flexDirection: 'row', marginHorizontal: 12, marginBottom: 4, borderRadius: 12, backgroundColor: '#e0e0e0', padding: 4, gap: 4 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 10, gap: 6 },
  tabActive: { backgroundColor: '#1565c0' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#555' },
  tabTextActive: { color: '#fff' },
  tabBadge: { borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, minWidth: 22, alignItems: 'center' },
  tabBadgeText: { fontSize: 12, fontWeight: '800' },

  emptyText: { textAlign: 'center', color: '#888', fontSize: 15, marginTop: 60 },
  card: { backgroundColor: '#fff', marginBottom: 10, borderRadius: 12, elevation: 2, overflow: 'hidden' },
  cardMain: { flexDirection: 'row', padding: 14, alignItems: 'center' },
  cardLeft: { flex: 1 },
  cardName: { fontSize: 18, fontWeight: '700', color: '#222' },
  cardService: { fontSize: 14, color: '#555', marginTop: 2 },
  cardPhone: { fontSize: 14, color: '#1976d2', marginTop: 4 },
  cardRecurring: { fontSize: 12, color: '#888', marginTop: 3 },
  dueBadge: { borderRadius: 8, padding: 8, alignItems: 'center', minWidth: 110, marginLeft: 8 },
  dueDate: { color: '#fff', fontSize: 13, fontWeight: '700' },
  dueLabel: { color: '#fff', fontSize: 11, marginTop: 2 },
  doneBtn: { backgroundColor: '#1565c0', padding: 12, alignItems: 'center' },
  doneBtnDisabled: { backgroundColor: '#90a4ae' },
  doneBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
