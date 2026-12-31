import mongoose from 'mongoose';
import {
  Booking,
  Notification,
  ParkingSession,
  ParkingSlot,
  Payment,
  StaffActivity,
  User,
} from '../models/index.js';
import {
  manualActionSchema,
  manualSearchSchema,
  staffDecisionSchema,
  staffScanSchema,
  walkInSchema,
} from '../validators/schemas.js';
import {
  encryptQrToken,
  generateBookingCode,
  generateOpaqueQrToken,
  hashQrToken,
} from '../utils/crypto.js';
import { calculateEstimatedCharges, calculateFinalCharges } from '../utils/pricing.js';
import {
  executeEntryVerification,
  executeExitVerification,
  getActivePricingConfig,
} from '../services/parkingService.js';
import {
  emitBookingUpdate,
  emitDashboardRefresh,
  emitPaymentUpdate,
  emitSessionUpdate,
  emitSlotUpdate,
  emitUserNotification,
} from '../sockets/socket.js';
import { appendActivityLog } from '../services/reportFileService.js';

async function findBookingByQrOrCode(rawInput, includeVehicle) {
  const trimmed = String(rawInput || '').trim();
  const tokenHash = hashQrToken(trimmed);

  let query = Booking.findOne({ qrTokenHash: tokenHash })
    .populate('slotId')
    .populate('userId', 'name email phone');
  if (includeVehicle) {
    query = query.populate('vehicleId');
  }
  const byToken = await query.select('-qrTokenHash -qrTokenEncrypted').lean();
  if (byToken) {
    return { booking: byToken, matchedBy: 'QR_TOKEN' };
  }

  const normalizedCode = trimmed.toUpperCase();
  if (normalizedCode.startsWith('PKG-')) {
    let codeQuery = Booking.findOne({ bookingId: normalizedCode })
      .populate('slotId')
      .populate('userId', 'name email phone');
    if (includeVehicle) {
      codeQuery = codeQuery.populate('vehicleId');
    }
    const byCode = await codeQuery.select('-qrTokenHash -qrTokenEncrypted').lean();
    if (byCode) {
      return { booking: byCode, matchedBy: 'BOOKING_ID' };
    }
  }

  return null;
}

export async function scanEntryQr(req, res) {
  const parsed = staffScanSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid QR payload',
    });
    return;
  }

  const found = await findBookingByQrOrCode(parsed.data.qrToken, true);
  if (!found) {
    res.status(404).json({
      success: false,
      message: 'No booking matches this QR token or PKG booking ID',
    });
    return;
  }

  const booking = found.booking;
  const existingSession = await ParkingSession.findOne({ bookingId: booking._id }).lean();

  res.json({
    success: true,
    booking,
    existingSession,
    matchedBy: found.matchedBy,
  });
}

export async function confirmEntryQr(req, res) {
  const parsed = staffDecisionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid verification decision',
    });
    return;
  }

  const method = parsed.data.verificationMethod || 'QR';
  const result = await executeEntryVerification({
    bookingId: String(req.params.id),
    staffId: req.user.id,
    method,
    decision: parsed.data.decision,
    rejectionReason: parsed.data.rejectionReason,
  });

  if (result.error) {
    res.status(result.status).json({ success: false, message: result.error });
    return;
  }
  res.json({ success: true, ...result.data });
}

export async function scanExitQr(req, res) {
  const parsed = staffScanSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid QR payload',
    });
    return;
  }

  const found = await findBookingByQrOrCode(parsed.data.qrToken, false);
  if (!found) {
    res.status(404).json({
      success: false,
      message: 'No booking matches this QR token or PKG booking ID',
    });
    return;
  }

  const booking = found.booking;
  const session = await ParkingSession.findOne({
    bookingId: booking._id,
    status: { $in: ['Active', 'Overdue'] },
  }).lean();

  if (!session) {
    res.status(404).json({
      success: false,
      message: `No active parking session found for booking ${booking.bookingId} (status: ${booking.status})`,
    });
    return;
  }

  const slot = booking.slotId;
  const pricing = await getActivePricingConfig();
  const charges = calculateFinalCharges({
    entryTime: new Date(session.entryTime),
    expectedExitTime: new Date(session.expectedExitTime),
    actualExitTime: new Date(),
    slotHourlyRate: slot?.hourlyRate,
    pricing,
  });

  res.json({
    success: true,
    booking,
    session,
    charges,
    currency: pricing.currency,
    matchedBy: found.matchedBy,
  });
}

export async function confirmExitQr(req, res) {
  const parsed = staffDecisionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid verification decision',
    });
    return;
  }

  const method = parsed.data.verificationMethod || 'QR';
  const result = await executeExitVerification({
    bookingId: String(req.params.id),
    staffId: req.user.id,
    method,
    decision: parsed.data.decision,
    rejectionReason: parsed.data.rejectionReason,
    paymentStatus: parsed.data.paymentStatus,
    paymentMethod: parsed.data.paymentMethod,
  });

  if (result.error) {
    res.status(result.status).json({ success: false, message: result.error });
    return;
  }
  res.json({ success: true, ...result.data });
}

export async function manualSearch(req, res) {
  const parsed = manualSearchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Enter vehicle number, booking ID, or phone',
    });
    return;
  }

  const q = parsed.data.query.trim();
  const normalizedUpper = q.toUpperCase().replace(/\s+/g, '');
  const escapedUpper = normalizedUpper.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const matchingUsers = await User.find({
    phone: { $regex: escaped, $options: 'i' },
  })
    .select('_id')
    .lean();
  const userIds = matchingUsers.map((u) => u._id);

  const orClauses = [
    { vehicleNumber: { $regex: escapedUpper, $options: 'i' } },
    { bookingId: { $regex: escaped, $options: 'i' } },
    { customerPhone: { $regex: escaped, $options: 'i' } },
  ];
  if (userIds.length > 0) {
    orClauses.push({ userId: { $in: userIds } });
  }

  const bookings = await Booking.find({ $or: orClauses })
    .populate('slotId')
    .populate('userId', 'name email phone')
    .populate('vehicleId')
    .select('-qrTokenHash -qrTokenEncrypted')
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  const pricing = await getActivePricingConfig();
  const bookingIds = bookings.map((b) => b._id);
  const sessions = await ParkingSession.find({ bookingId: { $in: bookingIds } }).lean();
  const sessionMap = new Map(sessions.map((s) => [s.bookingId.toString(), s]));

  const results = bookings.map((b) => {
    const session = sessionMap.get(b._id.toString()) || null;
    const slot = b.slotId;
    const charges =
      session && ['Active', 'Overdue'].includes(session.status)
        ? calculateFinalCharges({
            entryTime: new Date(session.entryTime),
            expectedExitTime: new Date(session.expectedExitTime),
            actualExitTime: new Date(),
            slotHourlyRate: slot?.hourlyRate,
            pricing,
          })
        : null;
    return {
      booking: b,
      session,
      charges,
      currency: pricing.currency,
    };
  });

  res.json({ success: true, results });
}

export async function manualEntry(req, res) {
  const parsed = manualActionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid manual entry payload',
    });
    return;
  }

  const result = await executeEntryVerification({
    bookingId: parsed.data.bookingId,
    staffId: req.user.id,
    method: 'Manual',
    decision: parsed.data.decision,
    rejectionReason: parsed.data.rejectionReason,
  });

  if (result.error) {
    res.status(result.status).json({ success: false, message: result.error });
    return;
  }
  res.json({ success: true, ...result.data });
}

export async function manualExit(req, res) {
  const parsed = manualActionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid manual exit payload',
    });
    return;
  }

  const result = await executeExitVerification({
    bookingId: parsed.data.bookingId,
    staffId: req.user.id,
    method: 'Manual',
    decision: parsed.data.decision,
    rejectionReason: parsed.data.rejectionReason,
    paymentStatus: parsed.data.paymentStatus,
    paymentMethod: parsed.data.paymentMethod,
  });

  if (result.error) {
    res.status(result.status).json({ success: false, message: result.error });
    return;
  }
  res.json({ success: true, ...result.data });
}

export async function createWalkIn(req, res) {
  const parsed = walkInSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid walk-in entry fields',
    });
    return;
  }

  const normalizedVehicle = parsed.data.vehicleNumber.toUpperCase().replace(/\s+/g, '');
  const now = new Date();
  const expectedExitTime = parsed.data.expectedExitTime
    ? new Date(parsed.data.expectedExitTime)
    : new Date(now.getTime() + 2 * 60 * 60000);

  if (expectedExitTime <= now) {
    res.status(400).json({
      success: false,
      message: 'Expected exit time must be in the future',
    });
    return;
  }

  const slot = await ParkingSlot.findById(parsed.data.slotId);
  if (!slot) {
    res.status(404).json({ success: false, message: 'Selected slot not found' });
    return;
  }
  if (slot.status !== 'Available') {
    res.status(409).json({
      success: false,
      message: `Slot ${slot.slotNumber} is currently ${slot.status} and cannot be assigned`,
    });
    return;
  }

  const overlapping = await Booking.findOne({
    slotId: slot._id,
    status: { $in: ['Confirmed', 'Active', 'Overdue'] },
    startTime: { $lt: expectedExitTime },
    expectedExitTime: { $gt: now },
  }).lean();

  if (overlapping) {
    res.status(409).json({
      success: false,
      message: `Slot ${slot.slotNumber} has a conflicting reservation (${overlapping.bookingId}) during this window`,
    });
    return;
  }

  const existingActiveVehicle = await ParkingSession.findOne({
    vehicleNumber: normalizedVehicle,
    status: { $in: ['Active', 'Overdue'] },
  }).lean();

  if (existingActiveVehicle) {
    res.status(409).json({
      success: false,
      message: `Vehicle ${normalizedVehicle} already has an active parking session`,
    });
    return;
  }

  const updatedSlot = await ParkingSlot.findOneAndUpdate(
    { _id: slot._id, status: 'Available' },
    { status: 'Occupied' },
    { new: true }
  );

  if (!updatedSlot) {
    res.status(409).json({
      success: false,
      message: `Slot ${slot.slotNumber} was just claimed by another request`,
    });
    return;
  }

  const pricing = await getActivePricingConfig();
  const { estimatedAmount } = calculateEstimatedCharges({
    startTime: now,
    expectedExitTime,
    slotHourlyRate: slot.hourlyRate,
    pricing,
  });

  const qrToken = generateOpaqueQrToken();
  const qrTokenHash = hashQrToken(qrToken);
  const qrTokenEncrypted = encryptQrToken(qrToken);

  const booking = await Booking.create({
    bookingId: generateBookingCode(),
    userId: null,
    customerName: parsed.data.customerName,
    customerPhone: parsed.data.customerPhone,
    vehicleNumber: normalizedVehicle,
    vehicleType: parsed.data.vehicleType,
    slotId: slot._id,
    bookingType: 'Walk-in',
    startTime: now,
    expectedExitTime,
    status: 'Active',
    qrTokenHash,
    qrTokenEncrypted,
    estimatedAmount,
  });

  let session;
  try {
    session = await ParkingSession.create({
      bookingId: booking._id,
      vehicleNumber: normalizedVehicle,
      slotId: slot._id,
      entryTime: now,
      expectedExitTime,
      status: 'Active',
      entryVerifiedBy: req.user.id,
      entryMethod: 'Walk-in',
    });
  } catch (err) {
    await Booking.findByIdAndDelete(booking._id);
    await ParkingSlot.findByIdAndUpdate(slot._id, { status: 'Available' });
    throw err;
  }

  await StaffActivity.create({
    staffId: req.user.id,
    action: 'Walk-in Entry',
    bookingId: booking._id,
    bookingCode: booking.bookingId,
    vehicleNumber: normalizedVehicle,
    verificationMethod: 'Walk-in',
    decision: 'OK',
  });

  await appendActivityLog({
    action: 'Walk-in Entry',
    bookingCode: booking.bookingId,
    vehicleNumber: normalizedVehicle,
    method: 'Walk-in',
    decision: 'OK',
  });

  const populatedBooking = await Booking.findById(booking._id)
    .populate('slotId')
    .select('-qrTokenHash -qrTokenEncrypted')
    .lean();

  emitSlotUpdate(updatedSlot.toObject());
  emitBookingUpdate(null, populatedBooking);
  emitSessionUpdate(null, session.toObject());
  emitDashboardRefresh();

  res.status(201).json({
    success: true,
    booking: populatedBooking,
    session: session.toObject(),
    slot: updatedSlot.toObject(),
    qrToken,
  });
}

export async function listActiveWalkIns(_req, res) {
  const sessions = await ParkingSession.find({
    status: { $in: ['Active', 'Overdue'] },
  })
    .populate({
      path: 'bookingId',
      select: 'bookingId bookingType customerName customerPhone vehicleNumber vehicleType startTime expectedExitTime estimatedAmount status',
    })
    .populate('slotId')
    .sort({ entryTime: -1 })
    .lean();

  const pricing = await getActivePricingConfig();
  const walkIns = sessions
    .filter((s) => s.bookingId?.bookingType === 'Walk-in')
    .map((s) => {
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

  res.json({ success: true, walkIns, currency: pricing.currency });
}

export async function listAllActiveSessions(_req, res) {
  const sessions = await ParkingSession.find({
    status: { $in: ['Active', 'Overdue'] },
  })
    .populate({
      path: 'bookingId',
      select: 'bookingId bookingType customerName customerPhone vehicleNumber vehicleType userId startTime expectedExitTime status',
      populate: { path: 'userId', select: 'name email phone' },
    })
    .populate('slotId')
    .populate('entryVerifiedBy', 'name email')
    .sort({ entryTime: -1 })
    .lean();

  const pricing = await getActivePricingConfig();
  const enriched = sessions.map((s) => {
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

  res.json({ success: true, sessions: enriched, currency: pricing.currency });
}

export async function listStaffActivities(req, res) {
  const filter = req.user.role === 'admin' ? {} : { staffId: req.user.id };
  const activities = await StaffActivity.find(filter)
    .populate('staffId', 'name email')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ success: true, activities });
}

export async function recordPayment(req, res) {
  const paymentId = typeof req.body?.paymentId === 'string' ? req.body.paymentId : '';
  const paymentStatus = req.body?.paymentStatus;
  const paymentMethod =
    typeof req.body?.paymentMethod === 'string' ? req.body.paymentMethod : 'Cash';
  const notes = typeof req.body?.notes === 'string' ? req.body.notes : '';

  if (
    !paymentId ||
    !mongoose.Types.ObjectId.isValid(paymentId) ||
    !['Pending', 'Paid', 'Partially Paid', 'Refunded'].includes(paymentStatus)
  ) {
    res.status(400).json({ success: false, message: 'Valid payment ID and status required' });
    return;
  }

  const payment = await Payment.findByIdAndUpdate(
    paymentId,
    {
      paymentStatus,
      paymentMethod,
      notes,
      recordedBy: req.user.id,
    },
    { new: true }
  );

  if (!payment) {
    res.status(404).json({ success: false, message: 'Payment record not found' });
    return;
  }

  if (payment.userId) {
    const paymentUid = payment.userId.toString();
    const paymentNotif = await Notification.create({
      userId: payment.userId,
      bookingId: payment.bookingId || null,
      notificationType: 'Payment',
      message: `Payment status updated to ${payment.paymentStatus} (${payment.paymentMethod}) for total amount ${payment.totalAmount}.`,
    });
    emitUserNotification(paymentUid, paymentNotif);
  }

  emitPaymentUpdate(payment.userId?.toString() || null, payment.toObject());
  emitDashboardRefresh();

  res.json({ success: true, payment });
}
