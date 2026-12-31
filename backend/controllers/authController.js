import bcrypt from "bcryptjs";
import { isJwtConfigured } from "../config/env.js";
import { Notification, User } from "../models/index.js";
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from "../middleware/auth.js";
import { emitUserNotification } from "../sockets/socket.js";
import { loginSchema, registerSchema } from "../validators/schemas.js";

const fail = (res, status, message, extra) => {
  res.status(status).json({ success: false, ...extra, message });
};

const toUser = ({ _id, name, email, phone, role, accountStatus }) => ({
  id: _id.toString(),
  name,
  email,
  phone,
  role,
  accountStatus,
});

// Validates the body and checks JWT setup. Returns null if a response was already sent.
function validate(req, res, schema) {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    fail(res, 400, parsed.error.issues[0]?.message);
    return null;
  }
  if (!isJwtConfigured()) {
    fail(
      res,
      503,
      "JWT_SECRET is not configured in server environment variables.",
      { code: "JWT_UNCONFIGURED" },
    );
    return null;
  }
  return parsed.data;
}

async function createAccount(
  { name, email, phone, password },
  role,
  res,
  takenMessage,
) {
  const normalizedEmail = email.toLowerCase();
  if (await User.findOne({ email: normalizedEmail }).lean()) {
    fail(res, 409, takenMessage);
    return null;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  return User.create({
    name,
    email: normalizedEmail,
    phone,
    passwordHash,
    role,
    accountStatus: "active",
  });
}

function startSession(res, user) {
  const token = signAuthToken({
    userId: user._id.toString(),
    role: user.role,
    email: user.email,
  });
  setAuthCookie(res, token);
  return token;
}

export async function register(req, res) {
  const data = validate(req, res, registerSchema);
  if (!data) return;

  const user = await createAccount(
    data,
    "user",
    res,
    "An account with this email address already exists",
  );
  if (!user) return;
  const token = startSession(res, user);

  const notification = await Notification.create({
    userId: user._id,
    bookingId: null,
    notificationType: "Account",
    message: `Welcome to ParkGrid, ${user.name}! Your account is ready. Add a vehicle and reserve a parking bay anytime.`,
  });
  emitUserNotification(user._id.toString(), notification);

  res.status(201).json({ success: true, token, user: toUser(user) });
}

export async function setupInitialAdmin(req, res) {
  if ((await User.countDocuments({ role: "admin" })) > 0) {
    return fail(
      res,
      403,
      "Initial admin setup is already locked because an admin exists.",
    );
  }

  const data = validate(req, res, registerSchema);
  if (!data) return;

  const admin = await createAccount(
    data,
    "admin",
    res,
    "This email is already registered.",
  );
  if (!admin) return;

  res.status(201).json({
    success: true,
    token: startSession(res, admin),
    user: toUser(admin),
  });
}

export async function login(req, res) {
  const data = validate(req, res, loginSchema);
  if (!data) return;

  const user = await User.findOne({ email: data.email.toLowerCase() });
  if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
    return fail(res, 401, "Invalid email or password");
  }
  if (user.accountStatus !== "active") {
    return fail(
      res,
      403,
      "Your account has been deactivated. Contact facility administration.",
    );
  }

  res.json({
    success: true,
    token: startSession(res, user),
    user: toUser(user),
  });
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ success: true, message: "Logged out successfully" });
}

export async function getMe(req, res) {
  res.json({ success: true, user: req.user });
}

export async function updateProfile(req, res) {
  const clean = (value) => (typeof value === "string" ? value.trim() : "");
  const name = clean(req.body?.name);
  const phone = clean(req.body?.phone);
  if (name.length < 2 || phone.length < 7) {
    return fail(res, 400, "Valid name and phone number are required");
  }

  const updated = await User.findByIdAndUpdate(
    req.user.id,
    { name, phone },
    { new: true },
  )
    .select("-passwordHash")
    .lean();
  if (!updated) return fail(res, 404, "User not found");

  res.json({ success: true, user: toUser(updated) });
}
