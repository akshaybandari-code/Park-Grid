import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { UserShell } from '../../layouts/UserShell';
import { api } from '../../services/api';
import { useSocket } from '../../context/SocketContext';

export function NotificationsPage() {
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/notifications/my')
      .then(({ data }) => {
        if (data.success) setNotifications(data.notifications);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onNew = (n) => {
      setNotifications((prev) => [n, ...prev]);
    };
    socket.on('notification:new', onNew);
    return () => {
      socket.off('notification:new', onNew);
    };
  }, [socket]);

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
  };

  const markAll = async () => {
    await api.put('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <UserShell pageTitle="Notifications">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Real-time in-app alerts delivered via Socket.IO while connected and saved in MongoDB for bookings, exit reminders, overdue warnings, and payment updates.
          </p>
          <button
            type="button"
            onClick={() => void markAll()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </button>
        </div>

        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading notifications...</div>
          ) : notifications.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              <Bell className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2">You are all caught up.</p>
            </div>
          ) : (
            notifications.map((n) => (
                <div
                  key={n._id}
                  className={`flex items-start justify-between gap-4 p-4 ${
                    n.isRead ? 'opacity-75' : 'bg-blue-50/40 dark:bg-blue-950/20'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {n.notificationType}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                      {n.message}
                    </p>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => void markRead(n._id)}
                      className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 whitespace-nowrap"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))
          )}
        </div>
      </div>
    </UserShell>
  );
}
