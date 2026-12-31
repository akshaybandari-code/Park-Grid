import { env, isProduction } from './env.js';

function normalizeOrigin(rawOrigin) {
  if (typeof rawOrigin !== 'string') return null;
  const trimmed = rawOrigin.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function buildAllowedOrigins() {
  const allowed = new Set();

  const rawList = [];
  if (env.clientUrl) {
    const clientParts = env.clientUrl.split(',');
    for (let i = 0; i < clientParts.length; i += 1) {
      rawList.push(clientParts[i]);
    }
  }
  if (env.allowedOrigins) {
    const extraParts = env.allowedOrigins.split(',');
    for (let i = 0; i < extraParts.length; i += 1) {
      rawList.push(extraParts[i]);
    }
  }
  if (env.appUrl) {
    rawList.push(env.appUrl);
  }

  if (!isProduction()) {
    rawList.push('http://localhost:3000');
    rawList.push('http://localhost:5173');
    rawList.push('http://127.0.0.1:3000');
    rawList.push('http://127.0.0.1:5173');
  }

  for (let i = 0; i < rawList.length; i += 1) {
    const normalized = normalizeOrigin(rawList[i]);
    if (normalized) {
      allowed.add(normalized);
    }
  }

  return Array.from(allowed);
}

export function isOriginAllowed(origin, requestHost) {
  // Non-browser requests (curl, Postman, server-to-server) omit Origin
  if (!origin) {
    return true;
  }

  const normalized = normalizeOrigin(origin);
  if (!normalized) {
    return false;
  }

  const allowedOrigins = buildAllowedOrigins();
  if (allowedOrigins.includes(normalized)) {
    return true;
  }

  // Permit exact same-host requests (for reverse proxies / preview iframes)
  if (typeof requestHost === 'string' && requestHost.trim().length > 0) {
    try {
      const originHost = new URL(normalized).host;
      const firstHost = requestHost.split(',')[0].trim();
      if (originHost === firstHost) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

export function createCorsError() {
  const err = new Error('Origin not allowed by CORS policy');
  err.statusCode = 403;
  err.code = 'CORS_ORIGIN_DENIED';
  return err;
}

export function expressCorsOptionsDelegate(req, callback) {
  const origin = req.headers.origin;
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || '';
  const allowed = isOriginAllowed(origin, hostHeader);

  if (!allowed) {
    callback(createCorsError());
    return;
  }

  callback(null, {
    origin: origin ? origin : false,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });
}

export function socketCorsOriginHandler(origin, callback) {
  const allowed = isOriginAllowed(origin, '');
  if (!allowed) {
    callback(createCorsError(), false);
    return;
  }
  callback(null, true);
}
