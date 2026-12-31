-- Module 2: SQLite Relational Queries (CS210)
-- Demonstrates SELECT, INSERT, UPDATE, DELETE, INNER JOIN, LEFT JOIN, COUNT, SUM

-- 1. Display all available parking slots
SELECT id, slot_number, floor, parking_type, hourly_rate
FROM parking_slots
WHERE status = 'Available'
ORDER BY floor, slot_number;

-- 2. Display vehicles with their owners (INNER JOIN)
SELECT v.vehicle_number, v.vehicle_type, v.vehicle_model, u.name AS owner_name, u.phone
FROM vehicles v
INNER JOIN users u ON v.user_id = u.id
ORDER BY v.vehicle_number;

-- 3. Display bookings belonging to a user with slot and vehicle info (INNER JOIN)
SELECT b.booking_code, u.name AS driver_name, v.vehicle_number, ps.slot_number, b.status, b.start_time
FROM bookings b
INNER JOIN users u ON b.user_id = u.id
INNER JOIN vehicles v ON b.vehicle_id = v.id
INNER JOIN parking_slots ps ON b.slot_id = ps.id
ORDER BY b.id DESC;

-- 4. Display booking and payment information using LEFT JOIN
SELECT b.booking_code, b.status AS booking_status, s.session_status, p.total_amount, p.payment_status
FROM bookings b
LEFT JOIN parking_sessions s ON b.id = s.booking_id
LEFT JOIN payments p ON s.id = p.session_id
ORDER BY b.id DESC;

-- 5. Aggregate queries using COUNT and SUM
SELECT
  COUNT(*) AS total_paid_transactions,
  COALESCE(SUM(total_amount), 0) AS total_revenue
FROM payments
WHERE payment_status = 'Paid';

-- 6. UPDATE example
UPDATE parking_slots SET status = 'Reserved' WHERE slot_number = 'B1-01';

-- 7. DELETE example
DELETE FROM bookings WHERE status = 'Cancelled';
