-- Module 2: SQLite Relational Database Schema (CS210)
-- Demonstrates PRIMARY KEY, FOREIGN KEY, UNIQUE, and NOT NULL constraints

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  vehicle_number TEXT NOT NULL UNIQUE,
  vehicle_type TEXT NOT NULL,
  vehicle_model TEXT NOT NULL,
  vehicle_color TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS parking_slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slot_number TEXT NOT NULL UNIQUE,
  floor TEXT NOT NULL,
  parking_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Available',
  hourly_rate REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_code TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  vehicle_id INTEGER NOT NULL,
  slot_id INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  expected_exit_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Confirmed',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (slot_id) REFERENCES parking_slots(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS parking_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL UNIQUE,
  entry_time TEXT NOT NULL,
  actual_exit_time TEXT,
  session_status TEXT NOT NULL DEFAULT 'Active',
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL UNIQUE,
  base_amount REAL NOT NULL,
  extra_amount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Pending',
  paid_at TEXT,
  FOREIGN KEY (session_id) REFERENCES parking_sessions(id) ON DELETE CASCADE
);
