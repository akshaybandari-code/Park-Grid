import { Types } from 'mongoose';
import {
  Booking,
  Notification,
  ParkingSession,
  ParkingSlot,
  Payment,
  PricingConfig,
  StaffActivity,
} from '../models/index.js';
import { calculateFinalCharges, DEFAULT_PRICING_RULES } from '../utils/pricing.js';
import {
  emitBookingUpdate,
  emitDashboardRefresh,
  emitPaymentUpdate,
  emitSessionUpdate,
  emitSlotUpdate,
  emitUserNotification,
} from '../sockets/socket.js';
import { appendActivityLog } from './reportFileService.js';

export async function getActivePricingConfig() {
  const doc = await PricingConfig.findOne({ key: 'default' }).lean();
  return doc || DEFAULT_PRICING_RULES;
}

export async function reconcileSlotStatusAfterExit(slotId) {
  const now = new Date();
  const soonWindow = new Date(now.getTime() + 60 * 60000);

  const nextReservation = await Booking.findOne({
    slotId,
    status: 'Confirmed',
    startTime: { $lte: soonWindow },
    expectedExitTime: { $gt: now },
  }).lean();

  const nextStatus = nextReservation ? 'Reserved' : 'Available';
  const updatedSlot = await ParkingSlot.findByIdAndUpdate(
    slotId,
    { status: nextStatus },
    { new: true }
  ).lean();

  if (updatedSlot) {
    emitSlotUpdate(updatedSlot);
  }
  return updatedSlot;
}

export async function executeEntryVerification(params) {
  const booking = await Booking.findById(params.bookingId).populate('slotId');
  if (!booking) {
    return { status: 404, error: 'Booking not found' };
  }

  const slot = await ParkingSlot.findById(booking.slotId._id || booking.slotId);
  if (!slot) {
    return { status: 404, error: 'Assigned parking slot no longer exists' };
  }

  if (params.decision === 'Rejected') {
    const reason = params.rejectionReason?.trim() || 'Vehicle details did not match booking';
    const activity = await StaffActivity.create({
      staffId: params.staffId,
      action: 'Entry Verification',
      bookingId: booking._id,
      bookingCode: booking.bookingId,
      vehicleNumber: booking.vehicleNumber,
      verificationMethod: params.method,
      decision: 'Rejected',
      rejectionReason: reason,
    });

    if (booking.userId) {
      const notif = await Notification.create({
        userId: booking.userId,
        bookingId: booking._id,
        notificationType: 'Rejection',
        message: `Entry verification rejected for booking ${booking.bookingId}: ${reason}`,
      });
      emitUserNotification(booking.userId.toString(), notif);
    }

    await appendActivityLog({
      action: 'Entry Verification',
      bookingCode: booking.bookingId,
      vehicleNumber: booking.vehicleNumber,
      method: params.method,
      decision: 'Rejected',
    });

    emitDashboardRefresh();
    return {
      status: 200,
      data: {
        decision: 'Rejected',
        booking: booking.toObject(),
        slot: slot.toObject(),
        activity,
      },
    };
  }

  if (booking.status !== 'Confirmed') {
    return {
      status: 409,
      error: `Cannot verify entry because booking is currently ${booking.status}`,
    };
  }

  if (slot.status === 'Maintenance') {
    return { status: 409, error: 'Assigned parking slot is under maintenance' };
  }

  const existingSlotSession = await ParkingSession.findOne({
    slotId: slot._id,
    status: { $in: ['Active', 'Overdue'] },
  }).lean();

  if (existingSlotSession) {
    return {
      status: 409,
      error: `Slot ${slot.slotNumber} already has an active vehicle (${existingSlotSession.vehicleNumber})`,
    };
  }

  const existingBookingSession = await ParkingSession.findOne({
    bookingId: booking._id,
  }).lean();
  if (existingBookingSession) {
    return { status: 409, error: 'A parking session already exists for this booking' };
  }

  const updatedSlot = await ParkingSlot.findOneAndUpdate(
    { _id: slot._id, status: { $in: ['Available', 'Reserved'] } },
    { status: 'Occupied' },
    { new: true }
  );
  if (!updatedSlot) {
    return { status: 409, error: 'Slot is no longer available for entry' };
  }

  const now = new Date();
  let session;
  try {
    session = await ParkingSession.create({
      bookingId: booking._id,
      vehicleId: booking.vehicleId || null,
      vehicleNumber: booking.vehicleNumber,
      slotId: slot._id,
      entryTime: now,
      expectedExitTime: booking.expectedExitTime,
      status: 'Active',
      entryVerifiedBy: params.staffId,
      entryMethod: params.method,
    });
  } catch (err) {
    await ParkingSlot.findByIdAndUpdate(slot._id, { status: 'Reserved' });
    throw err;
  }

  booking.status = 'Active';
  await booking.save();

  const activity = await StaffActivity.create({
    staffId: params.staffId,
    action: 'Entry Verification',
    bookingId: booking._id,
    bookingCode: booking.bookingId,
    vehicleNumber: booking.vehicleNumber,
    verificationMethod: params.method,
    decision: 'OK',
  });

  const uid = booking.userId ? booking.userId.toString() : null;
  if (booking.userId) {
    const notif = await Notification.create({
      userId: booking.userId,
      bookingId: booking._id,
      notificationType: 'Entry',
      message: `Entry confirmed for ${booking.vehicleNumber} at slot ${updatedSlot.slotNumber}.`,
    });
    emitUserNotification(uid, notif);
  }

  await appendActivityLog({
    action: 'Entry Verification',
    bookingCode: booking.bookingId,
    vehicleNumber: booking.vehicleNumber,
    method: params.method,
    decision: 'OK',
  });

  emitSlotUpdate(updatedSlot.toObject());
  emitBookingUpdate(uid, booking.toObject());
  emitSessionUpdate(uid, session.toObject());
  emitDashboardRefresh();

  return {
    status: 200,
    data: {
      decision: 'OK',
      booking: booking.toObject(),
      session: session.toObject(),
      slot: updatedSlot.toObject(),
      activity,
    },
  };
}

export async function executeExitVerification(params) {
  const booking = await Booking.findById(params.bookingId);
  if (!booking) {
    return { status: 404, error: 'Booking not found' };
  }

  const session = await ParkingSession.findOne({
    bookingId: booking._id,
    status: { $in: ['Active', 'Overdue'] },
  });

  if (!session) {
    return {
      status: 404,
      error: 'No active or overdue parking session found for this booking',
    };
  }

  const slot = await ParkingSlot.findById(session.slotId);

  if (params.decision === 'Rejected') {
    const reason =
      params.rejectionReason?.trim() || 'Exit verification failed physical vehicle check';
    const activity = await StaffActivity.create({
      staffId: params.staffId,
      action: 'Exit Verification',
      bookingId: booking._id,
      bookingCode: booking.bookingId,
      vehicleNumber: booking.vehicleNumber,
      verificationMethod: params.method,
      decision: 'Rejected',
      rejectionReason: reason,
    });

    if (booking.userId) {
      const notif = await Notification.create({
        userId: booking.userId,
        bookingId: booking._id,
        notificationType: 'Rejection',
        message: `Exit verification rejected for ${booking.bookingId}: ${reason}`,
      });
      emitUserNotification(booking.userId.toString(), notif);
    }

    await appendActivityLog({
      action: 'Exit Verification',
      bookingCode: booking.bookingId,
      vehicleNumber: booking.vehicleNumber,
      method: params.method,
      decision: 'Rejected',
    });

    emitDashboardRefresh();
    return {
      status: 200,
      data: {
        decision: 'Rejected',
        booking: booking.toObject(),
        session: session.toObject(),
        slot: slot?.toObject() || null,
        activity,
      },
    };
  }

  const actualExitTime = new Date();
  const pricing = await getActivePricingConfig();
  const charges = calculateFinalCharges({
    entryTime: session.entryTime,
    expectedExitTime: session.expectedExitTime,
    actualExitTime,
    slotHourlyRate: slot?.hourlyRate,
    pricing,
  });

  session.actualExitTime = actualExitTime;
  session.status = 'Completed';
  session.exitVerifiedBy = new Types.ObjectId(params.staffId);
  session.exitMethod = params.method;
  await session.save();

  booking.status = 'Completed';
  await booking.save();

  const payment = await Payment.create({
    sessionId: session._id,
    bookingId: booking._id,
    userId: booking.userId || null,
    baseAmount: charges.baseAmount,
    extraAmount: charges.extraAmount,
    totalAmount: charges.totalAmount,
    paymentStatus: params.paymentStatus || 'Paid',
    paymentMethod: params.paymentMethod || 'Cash',
    recordedBy: params.staffId,
  });

  const updatedSlot = await reconcileSlotStatusAfterExit(session.slotId);

  const activity = await StaffActivity.create({
    staffId: params.staffId,
    action: booking.bookingType === 'Walk-in' ? 'Walk-in Exit' : 'Exit Verification',
    bookingId: booking._id,
    bookingCode: booking.bookingId,
    vehicleNumber: booking.vehicleNumber,
    verificationMethod: params.method,
    decision: 'OK',
  });

  const uid = booking.userId ? booking.userId.toString() : null;
  if (booking.userId) {
    const extraNote =
      charges.extraAmount > 0
        ? ` Includes additional/overdue charge of ${pricing.currency} ${charges.extraAmount}.`
        : '';
    const notif = await Notification.create({
      userId: booking.userId,
      bookingId: booking._id,
      notificationType: 'Exit',
      message: `Exit confirmed for ${booking.vehicleNumber}. Total amount: ${pricing.currency} ${charges.totalAmount} (${payment.paymentStatus}).${extraNote}`,
    });
    emitUserNotification(uid, notif);
  }

  await appendActivityLog({
    action: booking.bookingType === 'Walk-in' ? 'Walk-in Exit' : 'Exit Verification',
    bookingCode: booking.bookingId,
    vehicleNumber: booking.vehicleNumber,
    method: params.method,
    decision: 'OK',
  });

  emitBookingUpdate(uid, booking.toObject());
  emitSessionUpdate(uid, session.toObject());
  emitPaymentUpdate(uid, payment.toObject());
  emitDashboardRefresh();

  return {
    status: 200,
    data: {
      decision: 'OK',
      booking: booking.toObject(),
      session: session.toObject(),
      slot: updatedSlot,
      payment: payment.toObject(),
      charges,
      activity,
    },
  };
}
