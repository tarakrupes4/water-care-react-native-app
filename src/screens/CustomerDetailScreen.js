import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Linking, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllCustomers, getServicesForCustomer, deleteService } from '../database/db';
import { toDisplay } from '../utils/dateUtils';

export default function CustomerDetailScreen({ navigation, route }) {
  const { customerId, customerName } = route.params;
  const [customer, setCustomer] = useState(null);
  const [services, setServices] = useState([]);

  const load = useCallback(async () => {
    const all = await getAllCustomers();
    setCustomer(all.find(x => x.id === customerId));
    setServices(await getServicesForCustomer(customerId));
  }, [customerId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    if (customer) navigation.setOptions({ title: customer.name });
  }, [customer]);

  const callCustomer = () => {
    if (customer?.phone) Linking.openURL(`tel:${customer.phone}`);
  };

  const whatsappCustomer = () => {
    if (!customer?.phone) return;
    const phone = customer.phone.replace(/\D/g, '');
    const number = phone.startsWith('91') ? phone : `91${phone}`;
    Linking.openURL(`https://wa.me/${number}`).catch(() =>
      Alert.alert('WhatsApp not installed', 'WhatsApp is not installed on this device.')
    );
  };

  const confirmDeleteService = (service) => {
    Alert.alert('Delete Record', 'Delete this service record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => { await deleteService(service.id); load(); },
      },
    ]);
  };

  if (!customer) return null;

  return (
    <View style={styles.container}>
      <View style={styles.infoCard}>
        <Text style={styles.custName}>{customer.name}</Text>
        <Text style={styles.custMachine}>
          {customer.machine_type}
          {customer.recurring_type && customer.recurring_type !== 'None'
            ? `  •  🔁 ${customer.recurring_type}` : ''}
        </Text>
        {customer.address ? <Text style={styles.custAddress}>{customer.address}</Text> : null}
        {customer.installation_date
          ? <Text style={styles.custMeta}>Installed: {toDisplay(customer.installation_date)}</Text>
          : null}
        {customer.notes ? <Text style={styles.custMeta}>Note: {customer.notes}</Text> : null}

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={callCustomer}>
            <Text style={styles.actionBtnText}>📞  Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.waBtn]} onPress={whatsappCustomer}>
            <Text style={styles.waBtnText}>💬  WhatsApp</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.editBtn]}
            onPress={() => navigation.navigate('AddCustomer', { customer })}>
            <Text style={styles.actionBtnText}>✏️  Edit</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Service History</Text>

      <FlatList
        data={services}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={<Text style={styles.emptyText}>No service records yet.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.serviceCard}
            onPress={() => navigation.navigate('AddService', {
              customerId, customerName: customer.name,
              service: item, recurringType: customer.recurring_type,
            })}
            onLongPress={() => confirmDeleteService(item)}
          >
            <View style={styles.serviceTop}>
              <Text style={styles.serviceType}>{item.service_type}</Text>
              <Text style={styles.serviceDate}>{toDisplay(item.service_date)}</Text>
            </View>
            {item.amount > 0
              ? <Text style={styles.serviceAmount}>Amount: ₹{item.amount}</Text> : null}
            {item.next_due_date
              ? <Text style={styles.serviceNext}>Next due: {toDisplay(item.next_due_date)}</Text> : null}
            {item.notes ? <Text style={styles.serviceNotes}>{item.notes}</Text> : null}
            <Text style={styles.tapHint}>Tap to edit  •  Long press to delete</Text>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddService', {
          customerId, customerName: customer.name,
          recurringType: customer.recurring_type,
        })}
      >
        <Text style={styles.fabText}>+ Add Service Record</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  infoCard: { backgroundColor: '#1565c0', padding: 18, margin: 12, borderRadius: 14, elevation: 3 },
  custName: { color: '#fff', fontSize: 22, fontWeight: '800' },
  custMachine: { color: '#bbdefb', fontSize: 15, marginTop: 4 },
  custAddress: { color: '#e3f2fd', fontSize: 13, marginTop: 4 },
  custMeta: { color: '#bbdefb', fontSize: 13, marginTop: 4 },
  actionRow: { flexDirection: 'row', marginTop: 14, gap: 8 },
  actionBtn: { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, flex: 1, alignItems: 'center' },
  waBtn: { backgroundColor: '#25D366' },
  editBtn: { backgroundColor: 'rgba(255,255,255,0.25)' },
  actionBtnText: { color: '#1565c0', fontSize: 13, fontWeight: '700' },
  waBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#333', paddingHorizontal: 12, paddingBottom: 6 },
  emptyText: { textAlign: 'center', color: '#888', fontSize: 16, marginTop: 20 },
  serviceCard: { backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 10, borderRadius: 12, padding: 14, elevation: 2 },
  serviceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  serviceType: { fontSize: 17, fontWeight: '700', color: '#222', flex: 1 },
  serviceDate: { fontSize: 14, color: '#1976d2', fontWeight: '600' },
  serviceAmount: { fontSize: 14, color: '#2e7d32', marginTop: 4, fontWeight: '600' },
  serviceNext: { fontSize: 13, color: '#f57c00', marginTop: 4 },
  serviceNotes: { fontSize: 13, color: '#666', marginTop: 4 },
  tapHint: { fontSize: 11, color: '#ccc', marginTop: 6 },
  fab: { backgroundColor: '#1565c0', margin: 12, borderRadius: 12, padding: 16, alignItems: 'center', elevation: 4 },
  fabText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
