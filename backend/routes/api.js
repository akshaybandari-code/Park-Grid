import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  connectDatabase,
  getDatabaseName,
  getDbError,
  isDbConnected,
} from '../../database/mongodb/connection.js';
import { isJwtConfigured } from '../config/env.js';
import { User } from '../models/index.js';
import { requireAuth, requireDb, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as authController from '../controllers/authController.js';
import * as vehicleController from '../controllers/vehicleController.js';
import * as parkingController from '../controllers/parkingController.js';
import * as staffController from '../controllers/staffController.js';
import * as adminController from '../controllers/adminController.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts, try again later' },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(apiLimiter);

// Health & bootstrap check (works even if MongoDB URI is not yet configured)
router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    if (!isDbConnected()) {
      await connectDatabase();
    }
    const connected = isDbConnected();
    let needsAdminSetup = false;
    if (connected) {
      try {
        const adminCount = await User.countDocuments({ role: 'admin' });
        needsAdminSetup = adminCount === 0;
      } catch {
        needsAdminSetup = false;
      }
    }
    res.json({
      success: true,
      status: 'ok',
      dbConnected: connected,
      databaseName: connected ? getDatabaseName() : 'parkgrid',
      dbError: connected ? null : getDbError(),
      jwtConfigured: isJwtConfigured(),
      needsAdminSetup: needsAdminSetup,
    });
  })
);

// Public live parking availability
router.get('/parking/slots', requireDb, asyncHandler(parkingController.listParkingSlots));

// Authentication
router.post('/auth/register', authLimiter, requireDb, asyncHandler(authController.register));
router.post(
  '/auth/setup-admin',
  authLimiter,
  requireDb,
  asyncHandler(authController.setupInitialAdmin)
);
router.post('/auth/login', authLimiter, requireDb, asyncHandler(authController.login));
router.post('/auth/logout', asyncHandler(authController.logout));
router.get('/auth/me', requireDb, requireAuth, asyncHandler(authController.getMe));
router.put('/auth/profile', requireDb, requireAuth, asyncHandler(authController.updateProfile));

// User Vehicles
router.get('/vehicles', requireDb, requireAuth, asyncHandler(vehicleController.listMyVehicles));
router.post('/vehicles', requireDb, requireAuth, asyncHandler(vehicleController.createVehicle));
router.put('/vehicles/:id', requireDb, requireAuth, asyncHandler(vehicleController.updateVehicle));
router.delete('/vehicles/:id', requireDb, requireAuth, asyncHandler(vehicleController.deleteVehicle));

// User Bookings
router.post('/bookings', requireDb, requireAuth, asyncHandler(parkingController.createBooking));
router.get('/bookings/my', requireDb, requireAuth, asyncHandler(parkingController.getMyBookings));
router.get('/bookings/:id', requireDb, requireAuth, asyncHandler(parkingController.getBookingById));
router.get(
  '/bookings/:id/receipt',
  requireDb,
  requireAuth,
  asyncHandler(parkingController.downloadBookingReceipt)
);
router.put(
  '/bookings/:id/cancel',
  requireDb,
  requireAuth,
  asyncHandler(parkingController.cancelBooking)
);
router.put(
  '/bookings/:id/extend',
  requireDb,
  requireAuth,
  asyncHandler(parkingController.extendBooking)
);

// User Payments & Notifications
router.get('/payments/my', requireDb, requireAuth, asyncHandler(parkingController.getMyPayments));
router.get(
  '/notifications/my',
  requireDb,
  requireAuth,
  asyncHandler(parkingController.getMyNotifications)
);
router.put(
  '/notifications/read-all',
  requireDb,
  requireAuth,
  asyncHandler(parkingController.markAllNotificationsRead)
);
router.put(
  '/notifications/:id/read',
  requireDb,
  requireAuth,
  asyncHandler(parkingController.markNotificationRead)
);

// Staff & Admin Verification / Walk-in Operations
router.post(
  '/staff/scan/entry',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.scanEntryQr)
);
router.post(
  '/staff/confirm-entry/:id',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.confirmEntryQr)
);
router.post(
  '/staff/scan/exit',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.scanExitQr)
);
router.post(
  '/staff/confirm-exit/:id',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.confirmExitQr)
);
router.post(
  '/staff/manual/search',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.manualSearch)
);
router.post(
  '/staff/manual/entry',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.manualEntry)
);
router.post(
  '/staff/manual/exit',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.manualExit)
);
router.post(
  '/staff/walk-in',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.createWalkIn)
);
router.get(
  '/staff/walk-in/active',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.listActiveWalkIns)
);
router.get(
  '/staff/active-sessions',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.listAllActiveSessions)
);
router.get(
  '/staff/activities',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.listStaffActivities)
);
router.post(
  '/staff/payments/record',
  requireDb,
  requireAuth,
  requireRole('staff', 'admin'),
  asyncHandler(staffController.recordPayment)
);

// Admin-Only Endpoints
router.get(
  '/admin/dashboard',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.getAdminDashboard)
);
router.post(
  '/admin/parking/slots',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.createParkingSlot)
);
router.put(
  '/admin/parking/slots/:id',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.updateParkingSlot)
);
router.delete(
  '/admin/parking/slots/:id',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.deleteParkingSlot)
);
router.get(
  '/admin/bookings',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.listAllBookings)
);
router.get(
  '/admin/vehicles',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.listAllVehicles)
);
router.get(
  '/admin/users',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.listUsers)
);
router.put(
  '/admin/users/:id/status',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.toggleUserStatus)
);
router.get(
  '/admin/users/:id/bookings',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.getUserBookingHistory)
);
router.get(
  '/admin/staff',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.listStaff)
);
router.post(
  '/admin/staff',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.createStaffAccount)
);
router.get(
  '/admin/payments',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.listAllPayments)
);
router.get(
  '/admin/pricing',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.getPricingSettings)
);
router.put(
  '/admin/pricing',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.updatePricingSettings)
);
router.get(
  '/admin/reports',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.getAdminReports)
);
router.get(
  '/admin/reports/files',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.listReportFilesAndLogSummary)
);
router.post(
  '/admin/reports/generate-csv',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.generateCsvReport)
);
router.get(
  '/admin/reports/download/:filename',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.downloadReportFile)
);
router.get(
  '/admin/sqlite-demo',
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.getSqliteDemo)
);
router.get(
  '/admin/native-mongo-demo',
  requireDb,
  requireAuth,
  requireRole('admin'),
  asyncHandler(adminController.getNativeMongoDemo)
);

export default router;
