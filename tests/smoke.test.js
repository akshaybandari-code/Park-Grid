import assert from 'assert';
import path from 'path';
import { isOriginAllowed } from '../backend/config/cors.js';
import { calculateFinalCharges } from '../backend/utils/pricing.js';
import { resolveSafeReportPath, REPORTS_DIR } from '../backend/services/reportFileService.js';
import { runSqliteDemoQueries } from '../database/sql/database.js';
import {
  generateBookingCode,
  generateOpaqueQrToken,
  hashQrToken,
} from '../backend/utils/crypto.js';

function run() {
  // 1. CORS checks
  assert.strictEqual(isOriginAllowed('https://evil.example.com', 'localhost:3000'), false);
  assert.strictEqual(isOriginAllowed('http://localhost:3000', 'localhost:3000'), true);
  assert.strictEqual(isOriginAllowed(undefined, 'localhost:3000'), true);
  console.log('[PASS] CORS origin allow/deny checks');

  // 2. QR token & booking code format checks
  const code = generateBookingCode();
  assert.strictEqual(/^PKG-\d{6}-[A-F0-9]{6}$/.test(code), true);
  const qr = generateOpaqueQrToken();
  assert.strictEqual(qr.startsWith('PKG:'), true);
  assert.strictEqual(hashQrToken(qr).length, 64);
  console.log('[PASS] QR token hashing & PKG booking code format');

  // 3. Overdue pricing calculation check
  const now = Date.now();
  const bill = calculateFinalCharges({
    entryTime: new Date(now - 3 * 60 * 60 * 1000),
    expectedExitTime: new Date(now - 60 * 60 * 1000),
    actualExitTime: new Date(now),
    slotHourlyRate: 60,
    pricing: {
      firstHourRate: 60,
      additionalHourRate: 40,
      gracePeriodMinutes: 10,
      extraBlockMinutes: 30,
      extraBlockRate: 25,
      currency: 'INR',
      reminderMinutesBefore: 15,
    },
  });
  assert.strictEqual(bill.isOverdue, true);
  assert.strictEqual(bill.totalAmount, 150);
  console.log('[PASS] Pricing & overdue fee calculation');

  // 4. Report path traversal confinement check
  const safePath = resolveSafeReportPath('../package.json');
  assert.strictEqual(safePath.startsWith(REPORTS_DIR + path.sep), true);
  assert.strictEqual(path.basename(safePath), 'package.json');
  console.log('[PASS] Upload report path confinement');

  // 5. SQLite relational demo check
  const sqlResult = runSqliteDemoQueries();
  assert.strictEqual(Array.isArray(sqlResult.bookingPaymentJoin), true);
  assert.strictEqual(sqlResult.bookingPaymentJoin.length >= 2, true);
  assert.strictEqual(sqlResult.revenueSummary.paid_count >= 1, true);
  console.log('[PASS] SQLite relational joins & aggregates');

  console.log('\nAll 5 offline smoke checks passed.');
}

run();
