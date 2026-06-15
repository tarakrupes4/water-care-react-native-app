import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, TextInput, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllCustomers, deleteCustomer } from '../database/db';

export default function CustomerListScreen({ navigation }) {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const data = await getAllCustomers();
    setCustomers(data);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  );

  const confirmDelete = (customer) => {
    Alert.alert(
      'Delete Customer',
      `Delete ${customer.name}? All their service records will also be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            await deleteCustomer(customer.id);
            load();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.search}
        placeholder="Search by name or phone..."
        placeholderTextColor="#999"
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {search ? 'No customers found.' : 'No customers yet. Tap + to add one.'}
          </Text>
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
              <Text style={styles.cardMachine}>{item.machine_type}</Text>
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
  search: {
    backgroundColor: '#fff', margin: 12, borderRadius: 10,
    padding: 12, fontSize: 16, elevation: 1,
  },
  emptyText: { textAlign: 'center', color: '#888', fontSize: 16, marginTop: 40 },
  card: {
    backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 10,
    borderRadius: 12, padding: 16, flexDirection: 'row',
    alignItems: 'center', elevation: 2,
  },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 19, fontWeight: '700', color: '#222' },
  cardPhone: { fontSize: 15, color: '#1976d2', marginTop: 3 },
  cardMachine: { fontSize: 14, color: '#555', marginTop: 2 },
  cardAddress: { fontSize: 13, color: '#888', marginTop: 2 },
  arrow: { fontSize: 28, color: '#bbb', marginLeft: 8 },
  fab: {
    backgroundColor: '#1565c0', margin: 16, borderRadius: 12,
    padding: 16, alignItems: 'center', elevation: 4,
  },
  fabText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
