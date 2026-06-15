import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { toDisplay, toISO } from '../utils/dateUtils';

export default function DatePickerInput({ label, value, onChange, style }) {
  const [show, setShow] = useState(false);

  const dateObj = value ? new Date(value) : new Date();

  const onPickerChange = (event, selected) => {
    setShow(false);
    if (event.type === 'dismissed') return;
    if (selected) {
      onChange(selected.toISOString().slice(0, 10));
    }
  };

  return (
    <View style={style}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity style={styles.input} onPress={() => setShow(true)}>
        <Text style={[styles.inputText, !value && styles.placeholder]}>
          {value ? toDisplay(value) : 'Select date...'}
        </Text>
        <Text style={styles.icon}>📅</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={dateObj}
          mode="date"
          display="default"
          onChange={onPickerChange}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 16, fontWeight: '600', color: '#444', marginTop: 16, marginBottom: 6 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 14,
    fontSize: 16, elevation: 1, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  inputText: { fontSize: 16, color: '#222' },
  placeholder: { color: '#aaa' },
  icon: { fontSize: 18 },
});
