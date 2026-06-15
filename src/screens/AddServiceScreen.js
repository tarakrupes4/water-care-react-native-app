import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { addService, updateService } from '../database/db';
import { todayISO, calculateNextDue } from '../utils/dateUtils';
import DatePickerInput from '../components/DatePickerInput';

const SERVICE_TYPES = [
  'Filter Change', 'Salt Regeneration', 'Annual Maintenance',
  'Repair', 'Installation', 'Inspection', 'Other',
];

export default function AddServiceScreen({ navigation, route }) {
  const { customerId, customerName, service, recurringType } = route.params;
  const editing = !!service;

  const [serviceType, setServiceType] = useState(service?.service_type || SERVICE_TYPES[0]);
  const [serviceDate, setServiceDate] = useState(service?.service_date || todayISO());
  const [amount, setAmount] = useState(service?.amount ? String(service.amount) : '');
  const [nextDue, setNextDue] = useState(service?.next_due_date || '');
  const [notes, setNotes] = useState(service?.notes || '');

  useEffect(() => {
    navigation.setOptions({ title: editing ? `Edit Service — ${customerName}` : `Service — ${customerName}` });
  }, [customerName, editing]);

  // When service date changes, auto-fill next due based on recurring type
  const onServiceDateChange = (date) => {
    setServiceDate(date);
    if (recurringType && recurringType !== 'None' && !editing) {
      const auto = calculateNextDue(date, recurringType);
      if (auto) setNextDue(auto);
    }
  };

  const save = async () => {
    if (!serviceDate) { Alert.alert('Required', 'Please select the service date.'); return; }

    const data = {
      customer_id: customerId,
      service_type: serviceType,
      service_date: serviceDate,
      amount: parseInt(amount) || 0,
      notes: notes.trim(),
      next_due_date: nextDue || null,
    };

    if (editing) {
      await updateService(service.id, data);
    } else {
      await addService(data);
    }
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">

        <Text style={styles.label}>Service Type</Text>
        <View style={styles.chipRow}>
          {SERVICE_TYPES.map(type => (
            <TouchableOpacity
              key={type}
              style={[styles.chip, serviceType === type && styles.chipSelected]}
              onPress={() => setServiceType(type)}
            >
              <Text style={[styles.chipText, serviceType === type && styles.chipTextSelected]}>{type}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <DatePickerInput label="Service Date *" value={serviceDate} onChange={onServiceDateChange} />

        <Text style={styles.label}>Amount Charged (₹)</Text>
        <TextInput style={styles.input} value={amount} onChangeText={setAmount}
          placeholder="e.g. 500" placeholderTextColor="#aaa" keyboardType="numeric" />

        <DatePickerInput
          label={`Next Service Due${recurringType && recurringType !== 'None' ? ` (auto: ${recurringType})` : ''}`}
          value={nextDue}
          onChange={setNextDue}
        />

        <Text style={styles.label}>Notes</Text>
        <TextInput style={[styles.input, styles.multiline]} value={notes}
          onChangeText={setNotes} placeholder="What was done, parts replaced, etc."
          placeholderTextColor="#aaa" multiline numberOfLines={4} />

        <TouchableOpacity style={styles.saveBtn} onPress={save}>
          <Text style={styles.saveBtnText}>{editing ? 'Save Changes' : 'Save Service Record'}</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  label: { fontSize: 16, fontWeight: '600', color: '#444', marginTop: 16, marginBottom: 8 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 14, fontSize: 16, color: '#222', elevation: 1 },
  multiline: { height: 100, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 2, borderColor: '#1976d2', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  chipSelected: { backgroundColor: '#1976d2' },
  chipText: { fontSize: 14, color: '#1976d2', fontWeight: '600' },
  chipTextSelected: { color: '#fff' },
  saveBtn: { backgroundColor: '#1565c0', borderRadius: 12, padding: 18, alignItems: 'center', marginTop: 28 },
  saveBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
