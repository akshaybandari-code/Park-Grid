import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabaseSync } from 'node:sqlite';

const SQLITE_DIR = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(SQLITE_DIR, 'parking_demo.db');
const SCHEMA_PATH = path.join(SQLITE_DIR, 'schema.sql');

function getDemoDatabase() {
  if (!fs.existsSync(SQLITE_DIR)) {
    fs.mkdirSync(SQLITE_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  const userCountRow = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  const userCount = Number(userCountRow?.count || 0);

  if (userCount === 0) {
    const u1 = db
      .prepare('INSERT INTO users (name, email, phone, role) VALUES (?, ?, ?, ?)')
      .run('Ananya Rao', 'ananya.demo@parkgrid.local', '+919800000001', 'user');
    const u2 = db
      .prepare('INSERT INTO users (name, email, phone, role) VALUES (?, ?, ?, ?)')
      .run('Rohan Verma', 'rohan.demo@parkgrid.local', '+919800000002', 'user');

    const v1 = db
      .prepare(
        'INSERT INTO vehicles (user_id, vehicle_number, vehicle_type, vehicle_model, vehicle_color) VALUES (?, ?, ?, ?, ?)'
      )
      .run(u1.lastInsertRowid, 'KA01DEMO01', 'Car', 'Honda City', 'Silver');
    const v2 = db
      .prepare(
        'INSERT INTO vehicles (user_id, vehicle_number, vehicle_type, vehicle_model, vehicle_color) VALUES (?, ?, ?, ?, ?)'
      )
      .run(u2.lastInsertRowid, 'KA02DEMO02', 'EV', 'Tata Nexon EV', 'Blue');

    const s1 = db
      .prepare(
        'INSERT INTO parking_slots (slot_number, floor, parking_type, status, hourly_rate) VALUES (?, ?, ?, ?, ?)'
      )
      .run('SQL-A1', 'Ground', 'Car', 'Available', 30);
    const s2 = db
      .prepare(
        'INSERT INTO parking_slots (slot_number, floor, parking_type, status, hourly_rate) VALUES (?, ?, ?, ?, ?)'
      )
      .run('SQL-A2', 'Ground', 'EV', 'Occupied', 50);

    const b1 = db
      .prepare(
        'INSERT INTO bookings (booking_code, user_id, vehicle_id, slot_id, start_time, expected_exit_time, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        'SQL-BK-101',
        u1.lastInsertRowid,
        v1.lastInsertRowid,
        s1.lastInsertRowid,
        new Date(Date.now() - 7200000).toISOString(),
        new Date(Date.now() - 3600000).toISOString(),
        'Completed'
      );
    const b2 = db
      .prepare(
        'INSERT INTO bookings (booking_code, user_id, vehicle_id, slot_id, start_time, expected_exit_time, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        'SQL-BK-102',
        u2.lastInsertRowid,
        v2.lastInsertRowid,
        s2.lastInsertRowid,
        new Date().toISOString(),
        new Date(Date.now() + 7200000).toISOString(),
        'Active'
      );

    const sess1 = db
      .prepare(
        'INSERT INTO parking_sessions (booking_id, entry_time, actual_exit_time, session_status) VALUES (?, ?, ?, ?)'
      )
      .run(
        b1.lastInsertRowid,
        new Date(Date.now() - 7200000).toISOString(),
        new Date(Date.now() - 3600000).toISOString(),
        'Completed'
      );
    db.prepare(
      'INSERT INTO parking_sessions (booking_id, entry_time, actual_exit_time, session_status) VALUES (?, ?, ?, ?)'
    ).run(b2.lastInsertRowid, new Date().toISOString(), null, 'Active');

    db.prepare(
      'INSERT INTO payments (session_id, base_amount, extra_amount, total_amount, payment_status, paid_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(sess1.lastInsertRowid, 30, 0, 30, 'Paid', new Date().toISOString());
  }

  return db;
}

export function runSqliteDemoQueries() {
  const db = getDemoDatabase();
  try {
    const availableSlots = db
      .prepare(
        "SELECT id, slot_number, floor, parking_type, status, hourly_rate FROM parking_slots WHERE status = 'Available' ORDER BY slot_number"
      )
      .all();

    const vehiclesWithOwners = db
      .prepare(
        'SELECT v.vehicle_number, v.vehicle_type, v.vehicle_model, u.name AS owner_name, u.phone FROM vehicles v INNER JOIN users u ON v.user_id = u.id ORDER BY v.vehicle_number'
      )
      .all();

    const bookingPaymentJoin = db
      .prepare(
        'SELECT b.booking_code, u.name AS driver_name, v.vehicle_number, ps.slot_number, b.status AS booking_status, s.session_status, p.total_amount, p.payment_status FROM bookings b INNER JOIN users u ON b.user_id = u.id INNER JOIN vehicles v ON b.vehicle_id = v.id INNER JOIN parking_slots ps ON b.slot_id = ps.id LEFT JOIN parking_sessions s ON b.id = s.booking_id LEFT JOIN payments p ON s.id = p.session_id ORDER BY b.id DESC'
      )
      .all();

    const revenueSummary = db
      .prepare(
        "SELECT COUNT(*) AS paid_count, COALESCE(SUM(total_amount), 0) AS total_revenue FROM payments WHERE payment_status = 'Paid'"
      )
      .get();

    return {
      availableSlots,
      vehiclesWithOwners,
      bookingPaymentJoin,
      revenueSummary,
    };
  } finally {
    db.close();
  }
}
