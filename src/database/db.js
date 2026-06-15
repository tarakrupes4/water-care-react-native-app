import * as SQLite from 'expo-sqlite';

let db;

export async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('watercare.db');
  }
  return db;
}

export async function initDb() {
  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT,
      machine_type TEXT NOT NULL,
      installation_date TEXT,
      recurring_type TEXT DEFAULT 'None',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      service_date TEXT NOT NULL,
      service_type TEXT NOT NULL,
      amount INTEGER DEFAULT 0,
      notes TEXT,
      next_due_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );
  `);

  // migrate: add recurring_type if missing
  try {
    await db.execAsync(`ALTER TABLE customers ADD COLUMN recurring_type TEXT DEFAULT 'None'`);
  } catch (_) {}
}

// ── Customers ──────────────────────────────────────────────

export async function getAllCustomers() {
  const db = await getDb();
  return await db.getAllAsync('SELECT * FROM customers ORDER BY name ASC');
}

export async function addCustomer(data) {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO customers (name, phone, address, machine_type, installation_date, recurring_type, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.name, data.phone, data.address, data.machine_type, data.installation_date, data.recurring_type, data.notes]
  );
  const customerId = result.lastInsertRowId;

  // Auto-schedule first service if recurring type is set
  if (data.recurring_type && data.recurring_type !== 'None') {
    const { calculateNextDue, todayISO } = require('../utils/dateUtils');
    const fromDate = data.installation_date || todayISO();
    const nextDue = calculateNextDue(fromDate, data.recurring_type);
    if (nextDue) {
      await db.runAsync(
        `INSERT INTO services (customer_id, service_date, service_type, amount, notes, next_due_date)
         VALUES (?, ?, 'First Service Scheduled', 0, 'Auto-scheduled on customer creation', ?)`,
        [customerId, fromDate, nextDue]
      );
    }
  }
  return customerId;
}

export async function updateCustomer(id, data) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE customers SET name=?, phone=?, address=?, machine_type=?, installation_date=?, recurring_type=?, notes=? WHERE id=?`,
    [data.name, data.phone, data.address, data.machine_type, data.installation_date, data.recurring_type, data.notes, id]
  );
}

export async function deleteCustomer(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM services WHERE customer_id=?', [id]);
  await db.runAsync('DELETE FROM customers WHERE id=?', [id]);
}

// ── Services ───────────────────────────────────────────────

export async function getServicesForCustomer(customerId) {
  const db = await getDb();
  return await db.getAllAsync(
    'SELECT * FROM services WHERE customer_id=? ORDER BY service_date DESC',
    [customerId]
  );
}

export async function addService(data) {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO services (customer_id, service_date, service_type, amount, notes, next_due_date)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.customer_id, data.service_date, data.service_type, data.amount, data.notes, data.next_due_date]
  );
}

export async function updateService(id, data) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE services SET service_date=?, service_type=?, amount=?, notes=?, next_due_date=? WHERE id=?`,
    [data.service_date, data.service_type, data.amount, data.notes, data.next_due_date, id]
  );
}

export async function deleteService(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM services WHERE id=?', [id]);
}

// Mark a service as done from the dashboard — creates a new service record with next due auto-calculated
export async function markServiceDone(service, customer) {
  const db = await getDb();
  const today = new Date().toISOString().slice(0, 10);
  const { calculateNextDue } = require('../utils/dateUtils');
  const nextDue = customer?.recurring_type ? calculateNextDue(today, customer.recurring_type) : null;

  await db.runAsync(
    `INSERT INTO services (customer_id, service_date, service_type, amount, notes, next_due_date)
     VALUES (?, ?, ?, 0, 'Marked done from dashboard', ?)`,
    [service.customer_id, today, service.service_type, nextDue]
  );
}

// ── Dashboard: upcoming due ────────────────────────────────

export async function getUpcomingServices() {
  const db = await getDb();
  return await db.getAllAsync(`
    SELECT s.*, c.name as customer_name, c.phone as customer_phone, c.recurring_type
    FROM services s
    JOIN customers c ON s.customer_id = c.id
    WHERE s.next_due_date IS NOT NULL
      AND s.next_due_date != ''
      AND s.id IN (
        SELECT MAX(id) FROM services WHERE next_due_date IS NOT NULL AND next_due_date != '' GROUP BY customer_id
      )
    ORDER BY s.next_due_date ASC
  `);
}

// ── Seed demo data ─────────────────────────────────────────

export async function seedDemoData() {
  const db = await getDb();
  const existing = await db.getFirstAsync('SELECT COUNT(*) as count FROM customers');
  if (existing.count > 0) return;

  await db.runAsync(
    `INSERT INTO customers (name, phone, address, machine_type, installation_date, recurring_type, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['Ramesh Kumar', '9876543210', '12-3-45, Gandhi Nagar, Hyderabad', 'Water Softener', '2023-03-15', 'Monthly', 'Kent brand, model RO+UV']
  );
  await db.runAsync(
    `INSERT INTO customers (name, phone, address, machine_type, installation_date, recurring_type, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['Sunita Devi', '9123456780', '7-1-22, Dilsukhnagar, Hyderabad', 'Water Purifier', '2024-08-10', 'Yearly', 'Aquaguard model']
  );
  await db.runAsync(
    `INSERT INTO customers (name, phone, address, machine_type, installation_date, recurring_type, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['Venkat Rao', '9988776655', '3-4-67, Kukatpally, Hyderabad', 'Both', '2024-01-20', 'Monthly', '']
  );

  const pastDate = (daysAgo) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };
  const futureDate = (daysAhead) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().slice(0, 10);
  };

  await db.runAsync(
    `INSERT INTO services (customer_id, service_date, service_type, amount, notes, next_due_date)
     VALUES (1, ?, 'Filter Change', 800, 'Replaced sediment and carbon filters', ?)`,
    [pastDate(25), futureDate(5)]
  );
  await db.runAsync(
    `INSERT INTO services (customer_id, service_date, service_type, amount, notes, next_due_date)
     VALUES (2, ?, 'Annual Maintenance', 1200, 'Full service, UV lamp replaced', ?)`,
    [pastDate(95), pastDate(5)]
  );
  await db.runAsync(
    `INSERT INTO services (customer_id, service_date, service_type, amount, notes, next_due_date)
     VALUES (3, ?, 'Salt Regeneration', 300, 'Added 2 bags of salt', ?)`,
    [pastDate(10), futureDate(20)]
  );
}

// ── Export ─────────────────────────────────────────────────

export async function getAllDataForExport() {
  const db = await getDb();
  const customers = await db.getAllAsync('SELECT * FROM customers ORDER BY name ASC');
  const services = await db.getAllAsync(
    'SELECT s.*, c.name as customer_name FROM services s JOIN customers c ON s.customer_id = c.id ORDER BY s.service_date DESC'
  );
  return { customers, services };
}
