import { Server as SocketIOServer } from 'socket.io';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../middleware/auth.js';
import { createCorsError, isOriginAllowed, socketCorsOriginHandler } from '../config/cors.js';

let ioInstance = null;

export function initSocketIO(httpServer) {
  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: socketCorsOriginHandler,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;
      const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || '';
      if (!isOriginAllowed(origin, hostHeader)) {
        callback(createCorsError().message, false);
        return;
      }
      callback(null, true);
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance.on('connection', (socket) => {
    socket.join('parking:public');

    let token =
      typeof socket.handshake.auth?.token === 'string'
        ? socket.handshake.auth.token
        : undefined;

    if (!token && socket.handshake.headers.cookie) {
      const parsed = parseCookies(socket.handshake.headers.cookie);
      token = parsed[AUTH_COOKIE_NAME];
    }

    if (token) {
      const decoded = verifyAuthToken(token);
      if (decoded) {
        socket.data.user = decoded;
        socket.join('user:' + decoded.userId);
        if (decoded.role === 'admin') {
          socket.join('role:admin');
          socket.join('role:staff');
        } else if (decoded.role === 'staff') {
          socket.join('role:staff');
        }
      }
    }

    socket.on('auth:sync', (newToken) => {
      if (typeof newToken !== 'string') return;
      const decoded = verifyAuthToken(newToken);
      if (!decoded) return;
      socket.data.user = decoded;
      socket.join('user:' + decoded.userId);
      if (decoded.role === 'admin') {
        socket.join('role:admin');
        socket.join('role:staff');
      } else if (decoded.role === 'staff') {
        socket.join('role:staff');
      }
    });
  });

  return ioInstance;
}

function parseCookies(cookieHeader) {
  const out = {};
  const parts = cookieHeader.split(';');
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  }
  return out;
}

export function emitSlotUpdate(slot) {
  if (ioInstance) ioInstance.to('parking:public').emit('slot:updated', slot);
}

export function emitSlotCreated(slot) {
  if (ioInstance) ioInstance.to('parking:public').emit('slot:created', slot);
}

export function emitSlotDeleted(slotId) {
  if (ioInstance) ioInstance.to('parking:public').emit('slot:deleted', { _id: slotId });
}

export function emitDashboardRefresh() {
  if (ioInstance) {
    ioInstance.to('role:admin').emit('dashboard:refresh');
    ioInstance.to('role:staff').emit('dashboard:refresh');
  }
}

export function emitUserNotification(userId, notification) {
  if (ioInstance) ioInstance.to('user:' + userId).emit('notification:new', notification);
}

export function emitBookingUpdate(userId, booking) {
  if (ioInstance) {
    if (userId) {
      ioInstance.to('user:' + userId).emit('booking:updated', booking);
    }
    ioInstance.to('role:staff').emit('booking:updated', booking);
  }
}

export function emitSessionUpdate(userId, session) {
  if (ioInstance) {
    if (userId) {
      ioInstance.to('user:' + userId).emit('session:updated', session);
    }
    ioInstance.to('role:staff').emit('session:updated', session);
  }
}

export function emitPaymentUpdate(userId, payment) {
  if (ioInstance) {
    if (userId) {
      ioInstance.to('user:' + userId).emit('payment:updated', payment);
    }
    ioInstance.to('role:admin').emit('payment:updated', payment);
  }
}
