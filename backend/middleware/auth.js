import jwt from "jsonwebtoken";
import { getJwtSecret, isJwtConfigured } from "../config/env.js";
import {
  connectDatabase,
  isDbConnected,
  getDbError,
} from "../../database/mongodb/connection.js";
import { User } from "../models/index.js";

export const AUTH_COOKIE_NAME = "parkgrid_token";

export function signAuthToken(payload) {
  const secret = getJwtSecret();
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}

export function verifyAuthToken(token) {
  if (!isJwtConfigured()) {
    return null;
  }
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    partitioned: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    partitioned: true,
    path: "/",
  });
}

export async function requireDb(_req, res, next) {
  if (!isDbConnected()) {
    const ok = await connectDatabase();
    if (!ok) {
      res.status(503).json({
        success: false,
        code: "DB_UNAVAILABLE",
        message:
          getDbError() ||
          "Database unavailable. Configure MONGODB_URI in environment variables.",
      });
      return;
    }
  }
  next();
}

function extractTokenFromRequest(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  if (req.cookies && typeof req.cookies[AUTH_COOKIE_NAME] === "string") {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  return null;
}

export async function requireAuth(req, res, next) {
  try {
    if (!isJwtConfigured()) {
      res.status(503).json({
        success: false,
        code: "JWT_UNCONFIGURED",
        message:
          "JWT_SECRET is not configured in server environment variables.",
      });
      return;
    }

    const token = extractTokenFromRequest(req);
    if (!token) {
      res
        .status(401)
        .json({ success: false, message: "Authentication required" });
      return;
    }

    const decoded = verifyAuthToken(token);
    if (!decoded) {
      res
        .status(401)
        .json({ success: false, message: "Invalid or expired session token" });
      return;
    }

    // Verify CSRF origin/header when authenticated strictly via cookie on mutating requests
    const usingBearer = Boolean(
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer "),
    );
    if (
      !usingBearer &&
      ["POST", "PUT", "PATCH", "DELETE"].includes(req.method.toUpperCase())
    ) {
      const origin = req.headers.origin;
      const host = req.headers["x-forwarded-host"] || req.headers.host || "";
      const hasCustomHeader =
        req.headers["x-requested-with"] === "XMLHttpRequest";
      if (!hasCustomHeader && origin) {
        try {
          const originHost = new URL(origin).host;
          const expectedHost = String(host).split(",")[0].trim();
          if (expectedHost && originHost !== expectedHost) {
            res
              .status(403)
              .json({
                success: false,
                message: "Cross-origin request blocked",
              });
            return;
          }
        } catch {
          res
            .status(403)
            .json({ success: false, message: "Invalid origin header" });
          return;
        }
      }
    }

    const user = await User.findById(decoded.userId)
      .select("-passwordHash")
      .lean();
    if (!user) {
      res.status(401).json({ success: false, message: "Account not found" });
      return;
    }
    if (user.accountStatus !== "active") {
      res
        .status(403)
        .json({ success: false, message: "Account has been deactivated" });
      return;
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      accountStatus: user.accountStatus,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      res
        .status(401)
        .json({ success: false, message: "Authentication required" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action",
      });
      return;
    }
    next();
  };
}
