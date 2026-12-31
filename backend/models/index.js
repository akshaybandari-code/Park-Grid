import mongoose, { Schema } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 24 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'staff', 'admin'], default: 'user', index: true },
    accountStatus: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
  },
  { timestamps: true }
);

const vehicleSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    vehicleNumber: { type: String, required: true, uppercase: true, trim: true, index: true },
    vehicleType: { type: String, enum: ['Car', 'Bike', 'SUV', 'EV', 'Other'], default: 'Car' },
    vehicleModel: { type: String, trim: true, default: 'Standard' },
    vehicleColor: { type: String, trim: true, default: 'Unspecified' },
  },
  { timestamps: true }
);

const parkingSlotSchema = new Schema(
  {
    slotNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    floor: { type: String, required: true, trim: true, index: true },
    parkingType: {
      type: String,
      enum: ['Car', 'Bike', 'SUV', 'EV', 'General'],
      default: 'Car',
      index: true,
    },
    status: {
      type: String,
      enum: ['Available', 'Reserved', 'Occupied', 'Maintenance'],
      default: 'Available',
      index: true,
    },
    hourlyRate: { type: Number, required: true, min: 0, default: 30 },
  },
  { timestamps: true }
);

const bookingSchema = new Schema(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    customerName: { type: String, trim: true },
    customerPhone: { type: String, trim: true, index: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    vehicleNumber: { type: String, required: true, uppercase: true, trim: true, index: true },
    vehicleType: { type: String, enum: ['Car', 'Bike', 'SUV', 'EV', 'Other'], default: 'Car' },
    slotId: { type: Schema.Types.ObjectId, ref: 'ParkingSlot', required: true, index: true },
    bookingType: { type: String, enum: ['Online', 'Walk-in'], default: 'Online', index: true },
    startTime: { type: Date, required: true, index: true },
    expectedExitTime: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ['Confirmed', 'Active', 'Overdue', 'Completed', 'Cancelled', 'Rejected'],
      default: 'Confirmed',
      index: true,
    },
    qrTokenHash: { type: String, required: true, unique: true, index: true },
    qrTokenEncrypted: { type: String },
    estimatedAmount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

bookingSchema.index({ slotId: 1, status: 1, startTime: 1, expectedExitTime: 1 });

const parkingSessionSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    vehicleNumber: { type: String, required: true, uppercase: true, trim: true, index: true },
    slotId: { type: Schema.Types.ObjectId, ref: 'ParkingSlot', required: true, index: true },
    entryTime: { type: Date, required: true, default: Date.now },
    expectedExitTime: { type: Date, required: true, index: true },
    actualExitTime: { type: Date, default: null },
    status: {
      type: String,
      enum: ['Active', 'Overdue', 'Completed'],
      default: 'Active',
      index: true,
    },
    entryVerifiedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    exitVerifiedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    entryMethod: { type: String, enum: ['QR', 'Manual', 'Walk-in'], required: true },
    exitMethod: { type: String, enum: ['QR', 'Manual'], default: null },
    reminderSent: { type: Boolean, default: false },
    overdueNotified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent duplicate active/overdue sessions on the same physical parking slot
parkingSessionSchema.index(
  { slotId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['Active', 'Overdue'] } },
    name: 'unique_active_session_per_slot',
  }
);

const paymentSchema = new Schema(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'ParkingSession', required: true, unique: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    baseAmount: { type: Number, required: true, min: 0 },
    extraAmount: { type: Number, required: true, min: 0, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Partially Paid', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    paymentMethod: { type: String, default: 'Cash' },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    notificationType: {
      type: String,
      enum: [
        'Account',
        'Booking',
        'Entry',
        'Exit',
        'Reminder',
        'Overdue',
        'Extension',
        'Payment',
        'Rejection',
      ],
      required: true,
    },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

const staffActivitySchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    bookingCode: { type: String },
    vehicleNumber: { type: String, required: true, uppercase: true, trim: true },
    verificationMethod: { type: String, enum: ['QR', 'Manual', 'Walk-in'], required: true },
    decision: { type: String, enum: ['OK', 'Rejected'], required: true },
    rejectionReason: { type: String, trim: true },
  },
  { timestamps: true }
);

const pricingConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    firstHourRate: { type: Number, required: true, default: 30, min: 0 },
    additionalHourRate: { type: Number, required: true, default: 20, min: 0 },
    gracePeriodMinutes: { type: Number, required: true, default: 10, min: 0 },
    extraBlockMinutes: { type: Number, required: true, default: 30, min: 1 },
    extraBlockRate: { type: Number, required: true, default: 10, min: 0 },
    currency: { type: String, default: 'INR' },
    reminderMinutesBefore: { type: Number, default: 15, min: 1 },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Vehicle = mongoose.models.Vehicle || mongoose.model('Vehicle', vehicleSchema);
export const ParkingSlot =
  mongoose.models.ParkingSlot || mongoose.model('ParkingSlot', parkingSlotSchema);
export const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
export const ParkingSession =
  mongoose.models.ParkingSession || mongoose.model('ParkingSession', parkingSessionSchema);
export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export const StaffActivity =
  mongoose.models.StaffActivity || mongoose.model('StaffActivity', staffActivitySchema);
export const PricingConfig =
  mongoose.models.PricingConfig || mongoose.model('PricingConfig', pricingConfigSchema);
