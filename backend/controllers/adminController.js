import fs from 'fs';
import bcrypt from 'bcryptjs';
import {
  Booking,
  ParkingSession,
  ParkingSlot,
  Payment,
  PricingConfig,
  StaffActivity,
  User,
  Vehicle,
} from '../models/index.js';
import {
  createStaffSchema,
  pricingUpdateSchema,
  slotCreateSchema,
  slotUpdateSchema,
} from '../validators/schemas.js';
import {
  emitDashboardRefresh,
  emitSlotCreated,
  emitSlotDeleted,
  emitSlotUpdate,
} from '../sockets/socket.js';
import { calculateFinalCharges } from '../utils/pricing.js';
import { getActivePricingConfig } from '../services/parkingService.js';
import {
  analyzeActivityLogWithStream,
  generateBookingsCsvReportViaStream,
  listGeneratedReportFiles,
  resolveSafeReportPath,
} from '../services/reportFileService.js';
import { runSqliteDemoQueries } from '../../database/sql/database.js';
import { runNativeMongoDemo } from '../examples/nativeMongoDemo.js';

export async function getAdminDashboard(_req, res) {
  const [
    totalSlots,
    availableSlots,
    reservedSlots,
    occupiedSlots,
    maintenanceSlots,
    activeSessionsCount,
    overdueSessionsCount,
    totalUsers,
    paidPayments,
    recentActivities,
    recentUsers,
    overdueSessions,
    allCompletedPayments,
    recentBookings,
    pricing,
  ] = await Promise.all([
    ParkingSlot.countDocuments(),
    ParkingSlot.countDocuments({ status: 'Available' }),
    ParkingSlot.countDocuments({ status: 'Reserved' }),
    ParkingSlot.countDocuments({ status: 'Occupied' }),
    ParkingSlot.countDocuments({ status: 'Maintenance' }),
    ParkingSession.countDocuments({ status: { $in: ['Active', 'Overdue'] } }),
    ParkingSession.countDocuments({ status: 'Overdue' }),
    User.countDocuments({ role: 'user' }),
    Payment.aggregate([
      { $match: { paymentStatus: { $in: ['Paid', 'Partially Paid'] } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    StaffActivity.find()
      .populate('staffId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    User.find({ role: 'user' })
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    ParkingSession.find({ status: 'Overdue' })
      .populate('slotId')
      .populate({
        path: 'bookingId',
        select: 'bookingId bookingType customerName customerPhone userId',
        populate: { path: 'userId', select: 'name phone email' },
      })
      .sort({ expectedExitTime: 1 })
      .lean(),
    Payment.find({ createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } })
      .select('totalAmount paymentStatus createdAt')
      .lean(),
    Booking.find({ createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } })
      .select('bookingType createdAt status')
      .lean(),
    getActivePricingConfig(),
  ]);

  const totalRevenue = paidPayments[0]?.total || 0;

  const dayBuckets = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    dayBuckets.push({ date: key, label, revenue: 0, bookings: 0, walkIns: 0 });
  }

  for (const p of allCompletedPayments) {
    if (!['Paid', 'Partially Paid'].includes(p.paymentStatus)) continue;
    const key = new Date(p.createdAt).toISOString().slice(0, 10);
    const bucket = dayBuckets.find((b) => b.date === key);
    if (bucket) bucket.revenue += p.totalAmount;
  }

  for (const b of recentBookings) {
    const key = new Date(b.createdAt).toISOString().slice(0, 10);
    const bucket = dayBuckets.find((d) => d.date === key);
    if (bucket) {
      bucket.bookings += 1;
      if (b.bookingType === 'Walk-in') bucket.walkIns += 1;
    }
  }

  const overdueEnriched = overdueSessions.map((s) => {
    const slot = s.slotId;
    return {
      ...s,
      liveCharges: calculateFinalCharges({
        entryTime: new Date(s.entryTime),
        expectedExitTime: new Date(s.expectedExitTime),
        actualExitTime: new Date(),
        slotHourlyRate: slot?.hourlyRate,
        pricing,
      }),
    };
  });

  res.json({
    success: true,
    stats: {
      totalSlots,
      availableSlots,
      reservedSlots,
      occupiedSlots,
      maintenanceSlots,
      activeSessions: activeSessionsCount,
      overdueVehicles: overdueSessionsCount,
      totalUsers,
      totalRevenue,
    },
    charts: {
      occupancy: [
        { name: 'Available', value: availableSlots, color: '#16A34A' },
        { name: 'Reserved', value: reservedSlots, color: '#2563EB' },
        { name: 'Occupied', value: occupiedSlots, color: '#DC2626' },
        { name: 'Maintenance', value: maintenanceSlots, color: '#64748B' },
      ],
      dailyTrends: dayBuckets,
    },
    recentActivities,
    recentUsers,
    overdueVehicles: overdueEnriched,
    currency: pricing.currency,
  });
}

export async function createParkingSlot(req, res) {
  const parsed = slotCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid parking slot details',
    });
    return;
  }

  const slotNumber = parsed.data.slotNumber.toUpperCase().trim();
  const exists = await ParkingSlot.findOne({ slotNumber }).lean();
  if (exists) {
    res.status(409).json({
      success: false,
      message: `Slot ${slotNumber} already exists`,
    });
    return;
  }

  const slot = await ParkingSlot.create({
    slotNumber,
    floor: parsed.data.floor,
    parkingType: parsed.data.parkingType,
    status: parsed.data.status || 'Available',
    hourlyRate: parsed.data.hourlyRate,
  });

  emitSlotCreated(slot.toObject());
  emitDashboardRefresh();

  res.status(201).json({ success: true, slot });
}

export async function updateParkingSlot(req, res) {
  const parsed = slotUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid slot update data',
    });
    return;
  }

  const slot = await ParkingSlot.findById(req.params.id);
  if (!slot) {
    res.status(404).json({ success: false, message: 'Parking slot not found' });
    return;
  }

  const activeSession = await ParkingSession.findOne({
    slotId: slot._id,
    status: { $in: ['Active', 'Overdue'] },
  }).lean();

  if (activeSession && parsed.data.status && parsed.data.status !== 'Occupied') {
    res.status(409).json({
      success: false,
      message: 'Cannot change slot status while an active parking session occupies this bay',
    });
    return;
  }

  if (parsed.data.status === 'Maintenance') {
    const confirmedBooking = await Booking.findOne({
      slotId: slot._id,
      status: { $in: ['Confirmed', 'Active', 'Overdue'] },
    }).lean();
    if (confirmedBooking) {
      res.status(409).json({
        success: false,
        message: 'Cannot place slot under maintenance while active or confirmed bookings exist',
      });
      return;
    }
  }

  if (parsed.data.slotNumber) {
    const normalized = parsed.data.slotNumber.toUpperCase().trim();
    if (normalized !== slot.slotNumber) {
      const dup = await ParkingSlot.findOne({ slotNumber: normalized }).lean();
      if (dup) {
        res.status(409).json({
          success: false,
          message: `Slot number ${normalized} is already assigned`,
        });
        return;
      }
      slot.slotNumber = normalized;
    }
  }

  if (parsed.data.floor) slot.floor = parsed.data.floor;
  if (parsed.data.parkingType) slot.parkingType = parsed.data.parkingType;
  if (parsed.data.status) slot.status = parsed.data.status;
  if (typeof parsed.data.hourlyRate === 'number') slot.hourlyRate = parsed.data.hourlyRate;

  await slot.save();
  emitSlotUpdate(slot.toObject());
  emitDashboardRefresh();

  res.json({ success: true, slot });
}

export async function deleteParkingSlot(req, res) {
  const slotId = String(req.params.id);
  const [activeSession, activeBooking] = await Promise.all([
    ParkingSession.findOne({
      slotId,
      status: { $in: ['Active', 'Overdue'] },
    }).lean(),
    Booking.findOne({
      slotId,
      status: { $in: ['Confirmed', 'Active', 'Overdue'] },
    }).lean(),
  ]);

  if (activeSession || activeBooking) {
    res.status(409).json({
      success: false,
      message: 'Cannot delete a slot with an active session or confirmed reservation',
    });
    return;
  }

  const deleted = await ParkingSlot.findByIdAndDelete(slotId);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Parking slot not found' });
    return;
  }

  emitSlotDeleted(slotId);
  emitDashboardRefresh();
  res.json({ success: true, message: 'Slot removed' });
}

export async function listUsers(req, res) {
  const filter = { role: 'user' };
  if (typeof req.query.status === 'string' && ['active', 'inactive'].includes(req.query.status)) {
    filter.accountStatus = req.query.status;
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const esc = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: esc, $options: 'i' } },
      { email: { $regex: esc, $options: 'i' } },
      { phone: { $regex: esc, $options: 'i' } },
    ];
  }

  const users = await User.find(filter)
    .select('-passwordHash')
    .sort({ createdAt: -1 })
    .lean();

  const userIds = users.map((u) => u._id);
  const bookingCounts = await Booking.aggregate([
    { $match: { userId: { $in: userIds } } },
    { $group: { _id: '$userId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(bookingCounts.map((c) => [c._id.toString(), c.count]));

  const enriched = users.map((u) => ({
    ...u,
    bookingCount: countMap.get(u._id.toString()) || 0,
  }));

  res.json({ success: true, users: enriched });
}

export async function toggleUserStatus(req, res) {
  const status = req.body?.accountStatus;
  if (!['active', 'inactive'].includes(status)) {
    res.status(400).json({ success: false, message: 'Invalid accountStatus' });
    return;
  }

  const updated = await User.findOneAndUpdate(
    { _id: req.params.id, role: { $in: ['user', 'staff'] } },
    { accountStatus: status },
    { new: true }
  )
    .select('-passwordHash')
    .lean();

  if (!updated) {
    res.status(404).json({ success: false, message: 'Account not found' });
    return;
  }

  res.json({ success: true, user: updated });
}

export async function getUserBookingHistory(req, res) {
  const bookings = await Booking.find({ userId: req.params.id })
    .populate('slotId')
    .select('-qrTokenHash -qrTokenEncrypted')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, bookings });
}

export async function listStaff(_req, res) {
  const staff = await User.find({ role: 'staff' })
    .select('-passwordHash')
    .sort({ createdAt: -1 })
    .lean();

  const staffIds = staff.map((s) => s._id);
  const activityCounts = await StaffActivity.aggregate([
    { $match: { staffId: { $in: staffIds } } },
    { $group: { _id: '$staffId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(activityCounts.map((c) => [c._id.toString(), c.count]));

  res.json({
    success: true,
    staff: staff.map((s) => ({
      ...s,
      activityCount: countMap.get(s._id.toString()) || 0,
    })),
  });
}

export async function createStaffAccount(req, res) {
  const parsed = createStaffSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid staff details',
    });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const exists = await User.findOne({ email }).lean();
  if (exists) {
    res.status(409).json({
      success: false,
      message: 'An account with this email already exists',
    });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const staff = await User.create({
    name: parsed.data.name,
    email,
    phone: parsed.data.phone,
    passwordHash,
    role: 'staff',
    accountStatus: 'active',
  });

  res.status(201).json({
    success: true,
    staff: {
      _id: staff._id,
      name: staff.name,
      email: staff.email,
      phone: staff.phone,
      role: staff.role,
      accountStatus: staff.accountStatus,
      createdAt: staff.createdAt,
      activityCount: 0,
    },
  });
}

export async function listAllBookings(req, res) {
  const filter = {};
  if (typeof req.query.status === 'string' && req.query.status !== 'All') {
    filter.status = req.query.status;
  }
  if (typeof req.query.bookingType === 'string' && req.query.bookingType !== 'All') {
    filter.bookingType = req.query.bookingType;
  }

  const bookings = await Booking.find(filter)
    .populate('slotId')
    .populate('userId', 'name email phone')
    .select('-qrTokenHash -qrTokenEncrypted')
    .sort({ createdAt: -1 })
    .limit(150)
    .lean();

  const bookingIds = bookings.map((b) => b._id);
  const [sessions, payments] = await Promise.all([
    ParkingSession.find({ bookingId: { $in: bookingIds } }).lean(),
    Payment.find({ bookingId: { $in: bookingIds } }).lean(),
  ]);
  const sessionMap = new Map(sessions.map((s) => [s.bookingId.toString(), s]));
  const paymentMap = new Map(payments.map((p) => [p.bookingId.toString(), p]));

  res.json({
    success: true,
    bookings: bookings.map((b) => ({
      ...b,
      session: sessionMap.get(b._id.toString()) || null,
      payment: paymentMap.get(b._id.toString()) || null,
    })),
  });
}

export async function listAllVehicles(_req, res) {
  const vehicles = await Vehicle.find()
    .populate('userId', 'name email phone')
    .sort({ createdAt: -1 })
    .limit(150)
    .lean();
  res.json({ success: true, vehicles });
}

export async function listAllPayments(_req, res) {
  const payments = await Payment.find()
    .populate({
      path: 'bookingId',
      select: 'bookingId vehicleNumber bookingType customerName slotId',
      populate: { path: 'slotId', select: 'slotNumber floor' },
    })
    .populate('userId', 'name email phone')
    .populate('sessionId', 'entryTime actualExitTime expectedExitTime status')
    .populate('recordedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(150)
    .lean();

  const pricing = await getActivePricingConfig();
  res.json({ success: true, payments, currency: pricing.currency });
}

export async function getPricingSettings(_req, res) {
  const pricing = await getActivePricingConfig();
  res.json({ success: true, pricing });
}

export async function updatePricingSettings(req, res) {
  const parsed = pricingUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid pricing configuration',
    });
    return;
  }

  const pricing = await PricingConfig.findOneAndUpdate(
    { key: 'default' },
    {
      ...parsed.data,
      updatedBy: req.user.id,
    },
    { upsert: true, new: true }
  ).lean();

  res.json({ success: true, pricing });
}

export async function getAdminReports(_req, res) {
  const [
    revenueByMethod,
    bookingsByType,
    bookingsByStatus,
    verificationsByDecision,
    slotUtilization,
    pricing,
  ] = await Promise.all([
    Payment.aggregate([
      { $match: { paymentStatus: { $in: ['Paid', 'Partially Paid'] } } },
      {
        $group: {
          _id: '$paymentMethod',
          amount: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Booking.aggregate([{ $group: { _id: '$bookingType', count: { $sum: 1 } } }]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    StaffActivity.aggregate([
      {
        $group: {
          _id: { method: '$verificationMethod', decision: '$decision' },
          count: { $sum: 1 },
        },
      },
    ]),
    ParkingSlot.aggregate([
      {
        $group: {
          _id: '$floor',
          total: { $sum: 1 },
          occupied: {
            $sum: { $cond: [{ $eq: ['$status', 'Occupied'] }, 1, 0] },
          },
          available: {
            $sum: { $cond: [{ $eq: ['$status', 'Available'] }, 1, 0] },
          },
        },
      },
    ]),
    getActivePricingConfig(),
  ]);

  res.json({
    success: true,
    reports: {
      revenueByMethod,
      bookingsByType,
      bookingsByStatus,
      verificationsByDecision,
      slotUtilization,
    },
    currency: pricing.currency,
  });
}

export async function getSqliteDemo(_req, res) {
  const demo = runSqliteDemoQueries();
  res.json({ success: true, demo });
}

export async function getNativeMongoDemo(_req, res) {
  const demo = await runNativeMongoDemo();
  res.json({ success: true, demo });
}

export async function listReportFilesAndLogSummary(_req, res) {
  const [files, logSummary] = await Promise.all([
    listGeneratedReportFiles(),
    analyzeActivityLogWithStream(),
  ]);
  res.json({ success: true, files, logSummary });
}

export async function generateCsvReport(_req, res) {
  const result = await generateBookingsCsvReportViaStream();
  res.status(201).json({ success: true, ...result });
}

export async function downloadReportFile(req, res) {
  try {
    const filename = String(req.params.filename || '');
    const targetPath = resolveSafeReportPath(filename);
    if (!fs.existsSync(targetPath)) {
      res.status(404).json({ success: false, message: 'Report file not found' });
      return;
    }
    res.setHeader(
      'Content-Type',
      filename.endsWith('.csv') ? 'text/csv; charset=utf-8' : 'text/plain; charset=utf-8'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${pathBasename(filename)}"`);
    const readStream = fs.createReadStream(targetPath);
    readStream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: 'Failed to stream report file' });
      }
    });
    readStream.pipe(res);
  } catch {
    res.status(400).json({ success: false, message: 'Invalid report filename' });
  }
}

function pathBasename(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '');
}
