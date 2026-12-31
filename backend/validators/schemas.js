import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
    email: z.string().trim().email('Valid email address is required').max(180),
    phone: z.string().trim().min(7, 'Valid phone number is required').max(24),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string().optional(),
  })
  .refine((d) => !d.confirmPassword || d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

export const vehicleSchema = z.object({
  vehicleNumber: z
    .string()
    .trim()
    .min(3, 'Vehicle registration number is required')
    .max(24),
  vehicleType: z.enum(['Car', 'Bike', 'SUV', 'EV', 'Other']),
  vehicleModel: z.string().trim().min(1, 'Vehicle model is required').max(80),
  vehicleColor: z.string().trim().min(1, 'Vehicle color is required').max(40),
});

export const slotCreateSchema = z.object({
  slotNumber: z.string().trim().min(2, 'Slot number is required').max(24),
  floor: z.string().trim().min(1, 'Floor is required').max(32),
  parkingType: z.enum(['Car', 'Bike', 'SUV', 'EV', 'General']),
  status: z.enum(['Available', 'Reserved', 'Occupied', 'Maintenance']).optional(),
  hourlyRate: z.number().min(0).max(10000),
});

export const slotUpdateSchema = slotCreateSchema.partial();

export const bookingCreateSchema = z.object({
  slotId: z.string().trim().min(10, 'Valid parking slot is required'),
  vehicleId: z.string().trim().min(10, 'Valid vehicle is required'),
  startTime: z.string().datetime({ message: 'Valid entry time is required' }),
  expectedExitTime: z.string().datetime({ message: 'Valid expected exit time is required' }),
});

export const bookingExtendSchema = z.object({
  newExpectedExitTime: z.string().datetime({ message: 'Valid exit time is required' }),
});

export const staffScanSchema = z.object({
  qrToken: z.string().trim().min(8, 'Valid QR token is required').max(256),
});

export const staffDecisionSchema = z.object({
  decision: z.enum(['OK', 'Rejected']),
  rejectionReason: z.string().trim().max(300).optional(),
  paymentStatus: z.enum(['Pending', 'Paid', 'Partially Paid', 'Refunded']).optional(),
  paymentMethod: z.string().trim().max(40).optional(),
  verificationMethod: z.enum(['QR', 'Manual']).optional(),
});

export const manualSearchSchema = z.object({
  query: z.string().trim().min(2, 'Search query is required').max(80),
});

export const manualActionSchema = z.object({
  bookingId: z.string().trim().min(10, 'Valid booking reference is required'),
  decision: z.enum(['OK', 'Rejected']),
  rejectionReason: z.string().trim().max(300).optional(),
  paymentStatus: z.enum(['Pending', 'Paid', 'Partially Paid', 'Refunded']).optional(),
  paymentMethod: z.string().trim().max(40).optional(),
});

export const walkInSchema = z.object({
  vehicleNumber: z.string().trim().min(3, 'Vehicle number is required').max(24),
  vehicleType: z.enum(['Car', 'Bike', 'SUV', 'EV', 'Other']),
  customerName: z.string().trim().min(2, 'Customer name is required').max(120),
  customerPhone: z.string().trim().min(7, 'Phone number is required').max(24),
  slotId: z.string().trim().min(10, 'Parking slot is required'),
  expectedExitTime: z.string().datetime().optional(),
});

export const createStaffSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().min(7).max(24),
  password: z.string().min(8).max(128),
});

export const pricingUpdateSchema = z.object({
  firstHourRate: z.number().min(0).max(10000),
  additionalHourRate: z.number().min(0).max(10000),
  gracePeriodMinutes: z.number().min(0).max(180),
  extraBlockMinutes: z.number().min(1).max(240),
  extraBlockRate: z.number().min(0).max(10000),
  currency: z.string().trim().min(1).max(8).default('INR'),
  reminderMinutesBefore: z.number().min(1).max(120).default(15),
});
