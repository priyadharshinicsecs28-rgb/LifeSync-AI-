import { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function Notifications() {
  const [notifs, setNotifs] = useState([]);

  const loadNotifs = () => {
    apiRequest('/notifications').then(setNotifs).catch(() => {});
  };

  useEffect(() => {
    loadNotifs();
  }, []);

  const markRead = async (id) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'POST' });
    loadNotifs();
  };

  const requestBrowserPermission = async () => {
    if ('Notification' in window) {
      await Notification.requestPermission();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Notifications</h2>
          <p className="text-sm text-[#26354A]/65">
            Reminder history, schedule-change alerts, and browser notification status.
          </p>
        </div>
        <button
          onClick={requestBrowserPermission}
          className="px-4 py-2 rounded-xl bg-[#EDE9FE] hover:bg-[#E2DCFD] text-[#26354A] text-sm font-semibold"
        >
          Enable Browser Alerts
        </button>
      </div>

      <div className="card-pastel divide-y divide-[#EEF4FA]">
        {notifs.map((n) => (
          <div key={n.id} className={`p-4 flex items-start justify-between gap-4 ${n.is_read ? 'opacity-65' : 'bg-[#F3F8FC]/40'}`}>
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#E5EEF6]">
                <Bell className="w-4 h-4 text-[#8DB9E8]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-sm">{n.title}</h4>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#EDE9FE]">
                    {n.channel} • {n.notif_type}
                  </span>
                </div>
                <p className="text-xs text-[#26354A]/75 mt-0.5">{n.message}</p>
              </div>
            </div>
            {!n.is_read && (
              <button
                onClick={() => markRead(n.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F5EE] text-emerald-900 text-xs font-semibold shrink-0"
              >
                <Check className="w-3.5 h-3.5" /> Read
              </button>
            )}
          </div>
        ))}
        {notifs.length === 0 && (
          <p className="p-6 text-center text-sm text-[#26354A]/60">No notifications yet.</p>
        )}
      </div>
    </div>
  );
}
