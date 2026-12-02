import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function Settings() {
  const [form, setForm] = useState({
    browser_notifications: true,
    email_reminders: true,
    advance_minutes: 15,
    quiet_start: '22:00',
    quiet_end: '07:00',
    weekend_pause: true,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiRequest('/settings')
      .then((res) =>
        setForm({
          browser_notifications: Boolean(res.browser_notifications),
          email_reminders: Boolean(res.email_reminders),
          advance_minutes: res.advance_minutes,
          quiet_start: res.quiet_start,
          quiet_end: res.quiet_end,
          weekend_pause: Boolean(res.weekend_pause),
        })
      )
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    await apiRequest('/settings', {
      method: 'PUT',
      body: JSON.stringify(form),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-sm text-[#26354A]/65">
          Customize reminders, advance notice, quiet hours, and weekend pause.
        </p>
      </div>

      <form onSubmit={handleSave} className="card-pastel p-6 space-y-5">
        {saved && (
          <div className="p-3 rounded-xl bg-[#E8F5EE] text-emerald-900 text-xs font-semibold flex items-center gap-2">
            <Check className="w-4 h-4" /> Settings saved.
          </div>
        )}

        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <p className="font-semibold text-sm">Browser Notifications</p>
            <p className="text-xs text-[#26354A]/60">Receive desktop alerts for upcoming routines</p>
          </div>
          <input
            type="checkbox"
            checked={form.browser_notifications}
            onChange={(e) => setForm({ ...form, browser_notifications: e.target.checked })}
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <p className="font-semibold text-sm">Email Reminders</p>
            <p className="text-xs text-[#26354A]/60">Send schedule summaries and missed-activity alerts</p>
          </div>
          <input
            type="checkbox"
            checked={form.email_reminders}
            onChange={(e) => setForm({ ...form, email_reminders: e.target.checked })}
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <p className="font-semibold text-sm">Pause Reminders on Weekends</p>
            <p className="text-xs text-[#26354A]/60">Never send routine reminders on Saturday or Sunday</p>
          </div>
          <input
            type="checkbox"
            checked={form.weekend_pause}
            onChange={(e) => setForm({ ...form, weekend_pause: e.target.checked })}
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold mb-1">Advance Reminder (min)</label>
            <input
              type="number"
              min={5}
              max={120}
              step={5}
              value={form.advance_minutes}
              onChange={(e) => setForm({ ...form, advance_minutes: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Quiet Hours Start</label>
            <input
              type="time"
              value={form.quiet_start}
              onChange={(e) => setForm({ ...form, quiet_start: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Quiet Hours End</label>
            <input
              type="time"
              value={form.quiet_end}
              onChange={(e) => setForm({ ...form, quiet_end: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white font-semibold text-sm"
        >
          Save Preferences
        </button>
      </form>
    </div>
  );
}
