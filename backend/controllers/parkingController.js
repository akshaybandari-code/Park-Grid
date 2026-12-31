import mongoose from 'mongoose';
import {
  Booking,
  Notification,
  ParkingSession,
  ParkingSlot,
  Payment,
  Vehicle,
} from '../models/index.js';
import { bookingCreateSchema, bookingExtendSchema } from '../validators/schemas.js';
import {
  decryptQrToken,
  encryptQrToken,
  generateBookingCode,
  generateOpaqueQrToken,
  hashQrToken,
} from '../utils/crypto.js';
import { calculateEstimatedCharges } from '../utils/pricing.js';
import { getActivePricingConfig, reconcileSlotStatusAfterExit } from '../services/parkingService.js';
import { writeBookingReceiptFile } from '../services/reportFileService.js';
import {
  emitBookingUpdate,
  emitDashboardRefresh,
  emitSessionUpdate,
  emitSlotUpdate,
  emitUserNotification,
} from '../sockets/socket.js';

export async function listParkingSlots(req, res) {
  const filter = {};
  if (typeof req.query.status === 'string' && req.query.status !== 'All') {
    filter.status = req.query.status;
  }
  if (typeof req.query.parkingType === 'string' && req.query.parkingType !== 'All') {
    filter.parkingType = req.query.parkingType;
  }
  if (typeof req.query.floor === 'string' && req.query.floor !== 'All') {
    filter.floor = req.query.floor;
  }
  if (typeof req.query.maxPrice === 'string' && !Number.isNaN(Number(req.query.maxPrice))) {
    filter.hourlyRate = { $lte: Number(req.query.maxPrice) };
  }

  const [slots, pricing] = await Promise.all([
    ParkingSlot.find(filter).sort({ floor: 1, slotNumber: 1 }).lean(),
    getActivePricingConfig(),
  ]);

  res.json({ success: true, slots, pricing });
}

export async function createBooking(req, res) {
  const parsed = bookingCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid booking parameters',
    });
    return;
  }

  const startTime = new Date(parsed.data.startTime);
  const expectedExitTime = new Date(parsed.data.expectedExitTime);
  const now = new Date();

  if (expectedExitTime <= startTime) {
    res.status(400).json({
      success: false,
      message: 'Expected exit time must be after entry time',
    });
    return;
  }

  if (expectedExitTime <= now) {
    res.status(400).json({
      success: false,
      message: 'Expected exit time must be in the future',
    });
    return;
  }

  const [slot, vehicle, pricing] = await Promise.all([
    ParkingSlot.findById(parsed.data.slotId),
    Vehicle.findOne({ _id: parsed.data.vehicleId, userId: req.user.id }),
    getActivePricingConfig(),
  ]);

  if (!slot) {
    res.status(404).json({ success: false, message: 'Parking slot not found' });
    return;
  }
  if (!vehicle) {
    res.status(404).json({
      success: false,
      message: 'Selected vehicle not found in your account',
    });
    return;
  }
  if (slot.status === 'Maintenance') {
    res.status(409).json({
      success: false,
      message: `Slot ${slot.slotNumber} is currently under maintenance`,
    });
    return;
  }

  const qrToken = generateOpaqueQrToken();
  const qrTokenHash = hashQrToken(qrToken);
  const qrTokenEncrypted = encryptQrToken(qrToken);
  const { estimatedAmount } = calculateEstimatedCharges({
    startTime,
    expectedExitTime,
    slotHourlyRate: slot.hourlyRate,
    pricing,
  });

  const runReservation = async (session) => {
    const activeSession = await ParkingSession.findOne({
      slotId: slot._id,
      status: { $in: ['Active', 'Overdue'] },
    })
      .session(session || null)
      .lean();

    if (activeSession) {
      if (
        activeSession.status === 'Overdue' ||
        startTime <= new Date(activeSession.expectedExitTime)
      ) {
        return {
          conflict: `Slot ${slot.slotNumber} is currently occupied until at least ${new Date(
            activeSession.expectedExitTime
          ).toLocaleTimeString()}`,
        };
      }
    }

    const overlapping = await Booking.findOne({
      slotId: slot._id,
      status: { $in: ['Confirmed', 'Active', 'Overdue'] },
      startTime: { $lt: expectedExitTime },
      expectedExitTime: { $gt: startTime },
    })
      .session(session || null)
      .lean();

    if (overlapping) {
      return {
        conflict: `Slot ${slot.slotNumber} is already reserved during the selected time window`,
      };
    }

    const [created] = await Booking.create(
      [
        {
          bookingId: generateBookingCode(),
          userId: req.user.id,
          vehicleId: vehicle._id,
          vehicleNumber: vehicle.vehicleNumber,
          vehicleType: vehicle.vehicleType,
          slotId: slot._id,
          bookingType: 'Online',
          startTime,
          expectedExitTime,
          status: 'Confirmed',
          qrTokenHash,
          qrTokenEncrypted,
          estimatedAmount,
        },
      ],
      session ? { session } : undefined
    );

    let updatedSlot = slot.toObject();
    if (slot.status === 'Available') {
      const slotRes = await ParkingSlot.findOneAndUpdate(
        { _id: slot._id, status: 'Available' },
        { status: 'Reserved' },
        { new: true, session: session || undefined }
      ).lean();
      if (slotRes) updatedSlot = slotRes;
    }

    return { booking: created, updatedSlot };
  };

  let result;
  const mongoSession = await mongoose.startSession();
  try {
    let txResult;
    await mongoSession.withTransaction(async () => {
      txResult = await runReservation(mongoSession);
    });
    result = txResult;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (
      msg.includes('Transaction numbers are only allowed on a replica set') ||
      msg.includes('transactions are not supported')
    ) {
      result = await runReservation();
    } else {
      throw err;
    }
  } finally {
    await mongoSession.endSession();
  }

  if ('conflict' in result && result.conflict) {
    res.status(409).json({ success: false, message: result.conflict });
    return;
  }

  const booking = result.booking;
  const populated = await Booking.findById(booking._id)
    .populate('slotId')
    .populate('vehicleId')
    .select('-qrTokenHash -qrTokenEncrypted')
    .lean();

  const notif = await Notification.create({
    userId: req.user.id,
    bookingId: booking._id,
    notificationType: 'Booking',
    message: `Booking ${booking.bookingId} confirmed for slot ${slot.slotNumber} (${vehicle.vehicleNumber}).`,
  });

  emitSlotUpdate(result.updatedSlot);
  emitBookingUpdate(req.user.id, populated);
  emitUserNotification(req.user.id, notif);
  emitDashboardRefresh();

  res.status(201).json({
    success: true,
    booking: populated,
    qrToken,
  });
}

export async function getMyBookings(req, res) {
  const bookings = await Booking.find({ userId: req.user.id })
    .populate('slotId')
    .populate('vehicleId')
    .sort({ createdAt: -1 })
    .lean();

  const bookingIds = bookings.map((b) => b._id);
  const [sessions, payments] = await Promise.all([
    ParkingSession.find({ bookingId: { $in: bookingIds } }).lean(),
    Payment.find({ bookingId: { $in: bookingIds } }).lean(),
  ]);

  const sessionMap = new Map(sessions.map((s) => [s.bookingId.toString(), s]));
  const paymentMap = new Map(payments.map((p) => [p.bookingId.toString(), p]));

  const enriched = bookings.map((b) => {
    const { qrTokenHash: _h, qrTokenEncrypted, ...safe } = b;
    const qrToken = qrTokenEncrypted ? decryptQrToken(qrTokenEncrypted) : null;
    return {
      ...safe,
      qrToken,
      session: sessionMap.get(b._id.toString()) || null,
      payment: paymentMap.get(b._id.toString()) || null,
    };
  });

  res.json({ success: true, bookings: enriched });
}

export async function getBookingById(req, res) {
  const booking = await Booking.findById(req.params.id)
    .populate('slotId')
    .populate('vehicleId')
    .populate('userId', 'name email phone')
    .lean();

  if (!booking) {
    res.status(404).json({ success: false, message: 'Booking not found' });
    return;
  }

  const ownerId =
    booking.userId && typeof booking.userId === 'object' && '_id' in booking.userId
      ? booking.userId._id.toString()
      : booking.userId?.toString();

  if (req.user.role === 'user' && ownerId !== req.user.id) {
    res.status(403).json({ success: false, message: 'Access denied to this booking' });
    return;
  }

  const [session, payment] = await Promise.all([
    ParkingSession.findOne({ bookingId: booking._id }).lean(),
    Payment.findOne({ bookingId: booking._id }).lean(),
  ]);

  const { qrTokenHash: _h, qrTokenEncrypted, ...safe } = booking;
  const qrToken = qrTokenEncrypted ? decryptQrToken(qrTokenEncrypted) : null;

  res.json({
    success: true,
    booking: {
      ...safe,
      qrToken,
      session,
      payment,
    },
  });
}

export async function cancelBooking(req, res) {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404).json({ success: false, message: 'Booking not found' });
    return;
  }

  if (req.user.role === 'user' && booking.userId?.toString() !== req.user.id) {
    res.status(403).json({ success: false, message: 'Access denied' });
    return;
  }

  if (booking.status !== 'Confirmed') {
    res.status(409).json({
      success: false,
      message: `Cannot cancel a booking that is already ${booking.status}`,
    });
    return;
  }

  booking.status = 'Cancelled';
  await booking.save();

  const updatedSlot = await reconcileSlotStatusAfterExit(booking.slotId);
  const uid = booking.userId ? booking.userId.toString() : null;

  if (uid) {
    const notif = await Notification.create({
      userId: booking.userId,
      bookingId: booking._id,
      notificationType: 'Booking',
      message: `Booking ${booking.bookingId} has been cancelled.`,
    });
    emitUserNotification(uid, notif);
  }

  emitBookingUpdate(uid, booking.toObject());
  if (updatedSlot) emitSlotUpdate(updatedSlot);
  emitDashboardRefresh();

  res.json({ success: true, booking: booking.toObject() });
}

export async function extendBooking(req, res) {
  const parsed = bookingExtendSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid extension time',
    });
    return;
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404).json({ success: false, message: 'Booking not found' });
    return;
  }

  if (req.user.role === 'user' && booking.userId?.toString() !== req.user.id) {
    res.status(403).json({ success: false, message: 'Access denied' });
    return;
  }

  if (!['Confirmed', 'Active', 'Overdue'].includes(booking.status)) {
    res.status(409).json({
      success: false,
      message: `Cannot extend a ${booking.status} booking`,
    });
    return;
  }

  const newExit = new Date(parsed.data.newExpectedExitTime);
  if (newExit <= booking.expectedExitTime || newExit <= new Date()) {
    res.status(400).json({
      success: false,
      message: 'New expected exit time must be later than the current exit time and in the future',
    });
    return;
  }

  const conflict = await Booking.findOne({
    _id: { $ne: booking._id },
    slotId: booking.slotId,
    status: 'Confirmed',
    startTime: { $lt: newExit },
    expectedExitTime: { $gt: booking.expectedExitTime },
  }).lean();

  if (conflict) {
    res.status(409).json({
      success: false,
      message: `Extension rejected: another reservation (${conflict.bookingId}) is scheduled on this slot during that window`,
    });
    return;
  }

  const [slot, pricing] = await Promise.all([
    ParkingSlot.findById(booking.slotId).lean(),
    getActivePricingConfig(),
  ]);

  booking.expectedExitTime = newExit;
  if (booking.status === 'Overdue') {
    booking.status = 'Active';
  }
  const { estimatedAmount } = calculateEstimatedCharges({
    startTime: booking.startTime,
    expectedExitTime: newExit,
    slotHourlyRate: slot?.hourlyRate,
    pricing,
  });
  booking.estimatedAmount = estimatedAmount;
  await booking.save();

  const activeSession = await ParkingSession.findOne({
    bookingId: booking._id,
    status: { $in: ['Active', 'Overdue'] },
  });

  if (activeSession) {
    activeSession.expectedExitTime = newExit;
    activeSession.status = 'Active';
    activeSession.reminderSent = false;
    await activeSession.save();
    emitSessionUpdate(booking.userId?.toString() || null, activeSession.toObject());
  }

  const uid = booking.userId ? booking.userId.toString() : null;
  if (uid) {
    const notif = await Notification.create({
      userId: booking.userId,
      bookingId: booking._id,
      notificationType: 'Extension',
      message: `Booking ${booking.bookingId} extended until ${newExit.toLocaleString()}.`,
    });
    emitUserNotification(uid, notif);
  }

  emitBookingUpdate(uid, booking.toObject());
  emitDashboardRefresh();

  res.json({ success: true, booking: booking.toObject() });
}

export async function getMyPayments(req, res) {
  const payments = await Payment.find({ userId: req.user.id })
    .populate({
      path: 'bookingId',
      select: 'bookingId vehicleNumber startTime expectedExitTime bookingType slotId',
      populate: { path: 'slotId', select: 'slotNumber floor' },
    })
    .populate('sessionId', 'entryTime actualExitTime expectedExitTime status')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, payments });
}

export async function getMyNotifications(req, res) {
  const notifications = await Notification.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ success: true, notifications });
}

export async function markNotificationRead(req, res) {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { isRead: true }
  );
  res.json({ success: true });
}

export async function markAllNotificationsRead(req, res) {
  await Notification.updateMany({ userId: req.user.id, isRead: false }, { isRead: true });
  res.json({ success: true });
}

export async function downloadBookingReceipt(req, res) {
  const booking = await Booking.findById(req.params.id).populate('slotId').lean();
  if (!booking) {
    res.status(404).json({ success: false, message: 'Booking not found' });
    return;
  }

  if (req.user.role === 'user' && booking.userId?.toString() !== req.user.id) {
    res.status(403).json({ success: false, message: 'Access denied to this receipt' });
    return;
  }

  const [session, payment] = await Promise.all([
    ParkingSession.findOne({ bookingId: booking._id }).lean(),
    Payment.findOne({ bookingId: booking._id }).lean(),
  ]);

  const slot = booking.slotId;
  const { filename, content } = await writeBookingReceiptFile({
    bookingCode: booking.bookingId,
    vehicleNumber: booking.vehicleNumber,
    slotNumber: slot?.slotNumber || 'N/A',
    floor: slot?.floor || 'N/A',
    bookingType: booking.bookingType,
    status: booking.status,
    startTime: new Date(booking.startTime),
    expectedExitTime: new Date(booking.expectedExitTime),
    actualExitTime: session?.actualExitTime ? new Date(session.actualExitTime) : null,
    baseAmount: payment?.baseAmount ?? booking.estimatedAmount,
    extraAmount: payment?.extraAmount ?? 0,
    totalAmount: payment?.totalAmount ?? booking.estimatedAmount,
    paymentStatus: payment?.paymentStatus || 'Pending',
  });

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(content);
}
