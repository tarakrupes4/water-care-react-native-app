import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getAllDataForExport } from '../database/db';
import { toDisplay } from './dateUtils';

function buildCSV(headers, rows) {
  const escape = (v) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(',')];
  for (const row of rows) lines.push(row.map(escape).join(','));
  return lines.join('\n');
}

export async function exportToExcel() {
  const { customers, services } = await getAllDataForExport();

  const custCSV = buildCSV(
    ['Name', 'Phone', 'Address', 'Machine Type', 'Recurring', 'Installation Date', 'Notes'],
    customers.map(c => [
      c.name, c.phone, c.address || '',
      c.machine_type, c.recurring_type || 'None',
      toDisplay(c.installation_date), c.notes || '',
    ])
  );

  const svcCSV = buildCSV(
    ['Customer', 'Service Date', 'Service Type', 'Amount (Rs)', 'Next Due', 'Notes'],
    services.map(s => [
      s.customer_name, toDisplay(s.service_date),
      s.service_type, s.amount || 0,
      toDisplay(s.next_due_date), s.notes || '',
    ])
  );

  const today = new Date().toISOString().slice(0, 10);
  const combined = `CUSTOMERS\n${custCSV}\n\nSERVICE RECORDS\n${svcCSV}`;
  const fileUri = FileSystem.documentDirectory + `WaterCare_Backup_${today}.csv`;

  await FileSystem.writeAsStringAsync(fileUri, combined, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  await Sharing.shareAsync(fileUri, {
    mimeType: 'text/csv',
    dialogTitle: 'Save or share your backup',
    UTI: 'public.comma-separated-values-text',
  });
}
