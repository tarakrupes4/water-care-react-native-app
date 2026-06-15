import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { addCustomer, updateCustomer } from '../database/db';
import DatePickerInput from '../components/DatePickerInput';

const MACHINE_TYPES = ['Water Softener', 'Water Purifier', 'Both', 'Other'];
const RECURRING_TYPES = ['None', 'Daily', 'Weekly', 'Monthly', 'Yearly'];

export default function AddCustomerScreen({ navigation, route }) {
  const editing = route.params?.customer;

  const [name, setName] = useState(editing?.name || '');
  const [phone, setPhone] = useState(editing?.phone || '');
  const [address, setAddress] = useState(editing?.address || '');
  const [machineType, setMachineType] = useState(editing?.machine_type || MACHINE_TYPES[0]);
  const [installDate, setInstallDate] = useState(editing?.installation_date || '');
  const [recurringType, setRecurringType] = useState(editing?.recurring_type || 'None');
  const [notes, setNotes] = useState(editing?.notes || '');

  useEffect(() => {
    navigation.setOptions({ title: editing ? 'Edit Customer' : 'Add Customer' });
  }, [editing]);

  const save = async () => {
    if (!name.trim()) { Alert.alert('Required', 'Please enter the customer name.'); return; }
    if (!phone.trim()) { Alert.alert('Required', 'Please enter a phone number.'); return; }

    const data = {
      name: name.trim(), phone: phone.trim(),
      address: address.trim(), machine_type: machineType,
      installation_date: installDate, recurring_type: recurringType,
      notes: notes.trim(),
    };

    if (editing) {
      await updateCustomer(editing.id, data);
    } else {
      await addCustomer(data);
    }
    navigation.goBack();
  };

  const ChipRow = ({ options, value, onSelect }) => (
    <View style={styles.chipRow}>
      {options.map(opt => (
        <TouchableOpacity
          key={opt}
          style={[styles.chip, value === opt && styles.chipSelected]}
          onPress={() => onSelect(opt)}
        >
          <Text style={[styles.chipText, value === opt && styles.chipTextSelected]}>{opt}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">

        <Text style={styles.label}>Customer Name *</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName}
          placeholder="e.g. Ramesh Sharma" placeholderTextColor="#aaa" />

        <Text style={styles.label}>Phone Number *</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone}
          placeholder="e.g. 9876543210" placeholderTextColor="#aaa" keyboardType="phone-pad" />

        <Text style={styles.label}>Address</Text>
        <TextInput style={[styles.input, styles.multiline]} value={address}
          onChangeText={setAddress} placeholder="House no, Street, Area..."
          placeholderTextColor="#aaa" multiline numberOfLines={3} />

        <Text style={styles.label}>Machine Type</Text>
        <ChipRow options={MACHINE_TYPES} value={machineType} onSelect={setMachineType} />

        <DatePickerInput
          label="Installation Date"
          value={installDate}
          onChange={setInstallDate}
        />

        <Text style={styles.label}>Service Schedule (Recurring)</Text>
        <Text style={styles.hint}>App will auto-schedule next service after each visit</Text>
        <ChipRow options={RECURRING_TYPES} value={recurringType} onSelect={setRecurringType} />

        <Text style={styles.label}>Notes</Text>
        <TextInput style={[styles.input, styles.multiline]} value={notes}
          onChangeText={setNotes} placeholder="Brand, model, any extra info..."
          placeholderTextColor="#aaa" multiline numberOfLines={3} />

        <TouchableOpacity style={styles.saveBtn} onPress={save}>
          <Text style={styles.saveBtnText}>{editing ? 'Save Changes' : 'Add Customer'}</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  label: { fontSize: 16, fontWeight: '600', color: '#444', marginTop: 16, marginBottom: 6 },
  hint: { fontSize: 12, color: '#888', marginBottom: 8, marginTop: -4 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 14, fontSize: 16, color: '#222', elevation: 1 },
  multiline: { height: 90, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 2, borderColor: '#1976d2', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  chipSelected: { backgroundColor: '#1976d2' },
  chipText: { fontSize: 14, color: '#1976d2', fontWeight: '600' },
  chipTextSelected: { color: '#fff' },
  saveBtn: { backgroundColor: '#1565c0', borderRadius: 12, padding: 18, alignItems: 'center', marginTop: 28 },
  saveBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
