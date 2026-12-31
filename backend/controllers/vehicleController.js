import { Booking, Vehicle } from '../models/index.js';
import { vehicleSchema } from '../validators/schemas.js';

export async function listMyVehicles(req, res) {
  const vehicles = await Vehicle.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, vehicles });
}

export async function createVehicle(req, res) {
  const parsed = vehicleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid vehicle details',
    });
    return;
  }

  const normalizedNumber = parsed.data.vehicleNumber.toUpperCase().replace(/\s+/g, '');
  const duplicate = await Vehicle.findOne({
    userId: req.user.id,
    vehicleNumber: normalizedNumber,
  }).lean();

  if (duplicate) {
    res.status(409).json({
      success: false,
      message: 'This vehicle registration number is already saved to your profile',
    });
    return;
  }

  const vehicle = await Vehicle.create({
    userId: req.user.id,
    vehicleNumber: normalizedNumber,
    vehicleType: parsed.data.vehicleType,
    vehicleModel: parsed.data.vehicleModel,
    vehicleColor: parsed.data.vehicleColor,
  });

  res.status(201).json({ success: true, vehicle });
}

export async function updateVehicle(req, res) {
  const parsed = vehicleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0] ? parsed.error.issues[0].message : 'Invalid vehicle details',
    });
    return;
  }

  const normalizedNumber = parsed.data.vehicleNumber.toUpperCase().replace(/\s+/g, '');
  const duplicate = await Vehicle.findOne({
    _id: { $ne: req.params.id },
    userId: req.user.id,
    vehicleNumber: normalizedNumber,
  }).lean();

  if (duplicate) {
    res.status(409).json({
      success: false,
      message: 'Another vehicle with this registration number is already saved to your profile',
    });
    return;
  }

  const vehicle = await Vehicle.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    {
      vehicleNumber: normalizedNumber,
      vehicleType: parsed.data.vehicleType,
      vehicleModel: parsed.data.vehicleModel,
      vehicleColor: parsed.data.vehicleColor,
    },
    { new: true }
  );

  if (!vehicle) {
    res.status(404).json({ success: false, message: 'Vehicle not found' });
    return;
  }

  res.json({ success: true, vehicle });
}

export async function deleteVehicle(req, res) {
  const activeBooking = await Booking.findOne({
    vehicleId: req.params.id,
    userId: req.user.id,
    status: { $in: ['Confirmed', 'Active', 'Overdue'] },
  }).lean();

  if (activeBooking) {
    res.status(409).json({
      success: false,
      message: 'Cannot remove a vehicle with an active or upcoming reservation',
    });
    return;
  }

  const deleted = await Vehicle.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!deleted) {
    res.status(404).json({ success: false, message: 'Vehicle not found' });
    return;
  }

  res.json({ success: true, message: 'Vehicle removed' });
}
