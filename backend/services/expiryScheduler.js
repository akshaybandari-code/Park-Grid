import { isDbConnected } from '../../database/mongodb/connection.js';
import { Booking, Notification, ParkingSession, PricingConfig } from '../models/index.js';
import {
  emitBookingUpdate,
  emitDashboardRefresh,
  emitSessionUpdate,
  emitUserNotification,
} from '../sockets/socket.js';

let schedulerHandle = null;

async function runExpirySweep() {
  if (!isDbConnected()) return;

  try {
    const now = new Date();
    const config = await PricingConfig.findOne({ key: 'default' }).lean();
    const reminderMinutes = config?.reminderMinutesBefore ?? 15;
    const reminderThreshold = new Date(now.getTime() + reminderMinutes * 60000);

    // 1. Send pre-expiry in-app reminders (MongoDB + Socket.IO) for active sessions nearing expected exit time
    const upcomingExits = await ParkingSession.find({
      status: 'Active',
      reminderSent: false,
      expectedExitTime: { $gt: now, $lte: reminderThreshold },
    })
      .populate({
        path: 'bookingId',
        populate: { path: 'userId', select: 'name phone email' },
      })
      .populate('slotId', 'slotNumber');

    for (const session of upcomingExits) {
      session.reminderSent = true;
      await session.save();

      const booking = session.bookingId;
      const minsLeft = Math.max(
        1,
        Math.ceil((new Date(session.expectedExitTime).getTime() - now.getTime()) / 60000)
      );

      if (booking?.userId?._id) {
        const uid = booking.userId._id.toString();
        const notif = await Notification.create({
          userId: booking.userId._id,
          bookingId: booking._id,
          notificationType: 'Reminder',
          message: `Your parking session (${booking.bookingId || session.vehicleNumber}) expires in ~${minsLeft} minutes. Extend your booking or proceed to exit.`,
        });
        emitUserNotification(uid, notif);
      }
    }

    // 2. Mark expired Active sessions as Overdue (NEVER release occupied slots automatically)
    const expiredSessions = await ParkingSession.find({
      status: 'Active',
      expectedExitTime: { $lt: now },
    })
      .populate({
        path: 'bookingId',
        populate: { path: 'userId', select: 'name phone email' },
      })
      .populate('slotId', 'slotNumber');

    if (expiredSessions.length > 0) {
      for (const session of expiredSessions) {
        session.status = 'Overdue';
        await session.save();

        const bookingRefId =
          session.bookingId && typeof session.bookingId === 'object' && '_id' in session.bookingId
            ? session.bookingId._id
            : session.bookingId;

        const booking = await Booking.findByIdAndUpdate(
          bookingRefId,
          { status: 'Overdue' },
          { new: true }
        )
          .populate('userId', 'name phone email')
          .lean();

        const userObj = booking?.userId;
        const uid = userObj?._id ? userObj._id.toString() : null;

        if (!session.overdueNotified) {
          session.overdueNotified = true;
          await session.save();

          if (uid && booking) {
            const notif = await Notification.create({
              userId: userObj._id,
              bookingId: booking._id,
              notificationType: 'Overdue',
              message: `Vehicle ${session.vehicleNumber} is now overdue for booking ${booking.bookingId}. Additional charges may apply until staff confirms exit.`,
            });
            emitUserNotification(uid, notif);
          }
        }

        emitSessionUpdate(uid, session.toObject());
        if (booking) emitBookingUpdate(uid, booking);
      }
      emitDashboardRefresh();
    }
  } catch (err) {
    console.error('[ExpiryScheduler] Sweep error:', err);
  }
}

export function startExpiryScheduler() {
  if (schedulerHandle) return;
  schedulerHandle = setInterval(() => {
    void runExpirySweep();
  }, 30000);
}
