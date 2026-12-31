import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { Readable, Transform } from 'stream';
import { pipeline } from 'stream/promises';
import { Booking, ParkingSession, Payment } from '../models/index.js';

const SERVICE_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SERVICE_DIR, '..', '..');
export const REPORTS_DIR = path.join(PROJECT_ROOT, 'uploads', 'reports');
const ACTIVITY_LOG_FILE = path.join(REPORTS_DIR, 'activity.log');

async function ensureReportsDir() {
  await fsp.mkdir(REPORTS_DIR, { recursive: true });
}

export function resolveSafeReportPath(filename) {
  const safeBase = path.basename(filename);
  const resolved = path.resolve(REPORTS_DIR, safeBase);
  if (!resolved.startsWith(REPORTS_DIR + path.sep)) {
    throw new Error('Invalid report path');
  }
  return resolved;
}

export async function appendActivityLog(entry) {
  try {
    await ensureReportsDir();
    const line = `${new Date().toISOString()}|${entry.action}|${entry.bookingCode || 'N/A'}|${entry.vehicleNumber}|${entry.method}|${entry.decision}\n`;
    await fsp.appendFile(ACTIVITY_LOG_FILE, line, 'utf8');
  } catch (err) {
    console.error('[ReportFileService] Log append error:', err);
  }
}

export async function writeBookingReceiptFile(params) {
  await ensureReportsDir();
  const safeCode = params.bookingCode.replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `receipt-${safeCode}.txt`;
  const targetPath = resolveSafeReportPath(filename);

  const lines = [
    '==========================================',
    '        PARKGRID PARKING RECEIPT          ',
    '==========================================',
    `Booking ID       : ${params.bookingCode}`,
    `Booking Type     : ${params.bookingType}`,
    `Status           : ${params.status}`,
    `Vehicle Plate    : ${params.vehicleNumber}`,
    `Assigned Bay     : ${params.slotNumber} (${params.floor})`,
    `Scheduled Entry  : ${params.startTime.toISOString()}`,
    `Expected Exit    : ${params.expectedExitTime.toISOString()}`,
    `Actual Exit      : ${params.actualExitTime ? params.actualExitTime.toISOString() : 'Active / Pending'}`,
    '------------------------------------------',
    `Base Charges     : INR ${params.baseAmount}`,
    `Extra Charges    : INR ${params.extraAmount}`,
    `Total Amount     : INR ${params.totalAmount}`,
    `Payment Status   : ${params.paymentStatus}`,
    '==========================================',
    `Generated At     : ${new Date().toISOString()}`,
    '',
  ];
  const content = lines.join('\n');
  await fsp.writeFile(targetPath, content, 'utf8');
  return { filename, content };
}

export async function generateBookingsCsvReportViaStream() {
  await ensureReportsDir();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `parking-report-${stamp}.csv`;
  const targetPath = resolveSafeReportPath(filename);

  const bookings = await Booking.find()
    .populate('slotId', 'slotNumber floor')
    .sort({ createdAt: -1 })
    .lean();

  const bookingIds = bookings.map((b) => b._id);
  const [sessions, payments] = await Promise.all([
    ParkingSession.find({ bookingId: { $in: bookingIds } }).lean(),
    Payment.find({ bookingId: { $in: bookingIds } }).lean(),
  ]);

  const sessionMap = new Map(sessions.map((s) => [s.bookingId.toString(), s]));
  const paymentMap = new Map(payments.map((p) => [p.bookingId.toString(), p]));

  let rowCount = 0;
  let headerWritten = false;

  const csvTransform = new Transform({
    objectMode: true,
    transform(booking, _encoding, callback) {
      try {
        let out = '';
        if (!headerWritten) {
          out +=
            'BookingID,Type,VehicleNumber,Slot,Status,StartTime,ExpectedExit,ActualExit,BaseAmount,ExtraAmount,TotalAmount,PaymentStatus\n';
          headerWritten = true;
        }
        const sess = sessionMap.get(booking._id.toString());
        const pay = paymentMap.get(booking._id.toString());
        const slotObj = booking.slotId;
        const fields = [
          booking.bookingId,
          booking.bookingType,
          booking.vehicleNumber,
          slotObj?.slotNumber || 'N/A',
          booking.status,
          new Date(booking.startTime).toISOString(),
          new Date(booking.expectedExitTime).toISOString(),
          sess?.actualExitTime ? new Date(sess.actualExitTime).toISOString() : '',
          String(pay?.baseAmount ?? booking.estimatedAmount ?? 0),
          String(pay?.extraAmount ?? 0),
          String(pay?.totalAmount ?? booking.estimatedAmount ?? 0),
          pay?.paymentStatus || 'Pending',
        ].map((v) => `"${String(v).replace(/"/g, '""')}"`);

        rowCount += 1;
        out += `${fields.join(',')}\n`;
        callback(null, out);
      } catch (err) {
        callback(err instanceof Error ? err : new Error('CSV transform failed'));
      }
    },
  });

  if (bookings.length === 0) {
    await fsp.writeFile(
      targetPath,
      'BookingID,Type,VehicleNumber,Slot,Status,StartTime,ExpectedExit,ActualExit,BaseAmount,ExtraAmount,TotalAmount,PaymentStatus\n',
      'utf8'
    );
    return { filename, rowCount: 0 };
  }

  const sourceStream = Readable.from(bookings);
  const writeStream = fs.createWriteStream(targetPath, { encoding: 'utf8' });
  await pipeline(sourceStream, csvTransform, writeStream);
  return { filename, rowCount };
}

export async function analyzeActivityLogWithStream() {
  await ensureReportsDir();
  if (!fs.existsSync(ACTIVITY_LOG_FILE)) {
    return {
      totalLines: 0,
      entriesConfirmed: 0,
      exitsConfirmed: 0,
      walkIns: 0,
      rejections: 0,
      recentLines: [],
    };
  }

  let remainder = '';
  let totalLines = 0;
  let entriesConfirmed = 0;
  let exitsConfirmed = 0;
  let walkIns = 0;
  let rejections = 0;
  const recentLines = [];

  const lineCounterTransform = new Transform({
    transform(chunk, _encoding, callback) {
      const text = remainder + chunk.toString('utf8');
      const lines = text.split('\n');
      remainder = lines.pop() || '';
      for (const line of lines) {
        if (!line.trim()) continue;
        totalLines += 1;
        const parts = line.split('|');
        const action = parts[1] || '';
        const decision = parts[5] || '';
        if (decision === 'Rejected') rejections += 1;
        if (action === 'Entry Verification' && decision === 'OK') entriesConfirmed += 1;
        if (action.includes('Exit') && decision === 'OK') exitsConfirmed += 1;
        if (action === 'Walk-in Entry' && decision === 'OK') walkIns += 1;
        recentLines.push(line);
        if (recentLines.length > 15) recentLines.shift();
      }
      callback();
    },
    flush(callback) {
      if (remainder.trim()) {
        totalLines += 1;
        recentLines.push(remainder.trim());
        if (recentLines.length > 15) recentLines.shift();
      }
      callback();
    },
  });

  await pipeline(fs.createReadStream(ACTIVITY_LOG_FILE), lineCounterTransform);

  return {
    totalLines,
    entriesConfirmed,
    exitsConfirmed,
    walkIns,
    rejections,
    recentLines: recentLines.reverse(),
  };
}

export async function listGeneratedReportFiles() {
  await ensureReportsDir();
  const names = await fsp.readdir(REPORTS_DIR);
  const results = [];
  for (const name of names) {
    if (!name.endsWith('.csv') && !name.endsWith('.txt')) continue;
    const full = resolveSafeReportPath(name);
    const stat = await fsp.stat(full);
    results.push({
      filename: name,
      sizeBytes: stat.size,
      updatedAt: stat.mtime.toISOString(),
    });
  }
  return results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
