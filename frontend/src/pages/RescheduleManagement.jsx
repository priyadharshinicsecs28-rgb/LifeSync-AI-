import { useEffect, useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { apiRequest } from '../api/client';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function RescheduleManagement() {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    weekday: 'Monday',
    start_time: '09:00',
    duration: 30,
    status: 'Scheduled',
    apply_to_future: false,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadSchedule = () => {
    apiRequest('/schedule').then(setItems).catch(() => {});
  };

  useEffect(() => {
    loadSchedule();
  }, []);

  const selectItem = (item) => {
    setSelected(item);
    setError('');
    setSuccess('');
    setForm({
      weekday: item.weekday,
      start_time: item.start_time,
      duration: item.duration,
      status: item.status,
      apply_to_future: false,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/schedule/${selected.id}`, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setSuccess(`Updated '${selected.title}' successfully.`);
      loadSchedule();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Reschedule Management</h2>
        <p className="text-sm text-[#26354A]/65">
          Move activities within Monday–Friday, adjust times, postpone/skip, or update future routine occurrences.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-pastel p-5 space-y-2 max-h-[500px] overflow-y-auto">
          <h3 className="font-bold text-sm mb-2">Select Activity to Reschedule</h3>
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => selectItem(item)}
              className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                selected?.id === item.id
                  ? 'bg-[#EDE9FE] border-[#C4B5FD]'
                  : 'bg-[#F3F8FC]/60 border-[#E5EEF6] hover:bg-[#F3F8FC]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{item.title}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#FFFFFF]">{item.status}</span>
              </div>
              <p className="text-xs text-[#26354A]/65 mt-0.5">
                {item.weekday} • {item.start_time} • {item.duration} min
              </p>
            </button>
          ))}
        </div>

        <div className="card-pastel p-6">
          {selected ? (
            <form onSubmit={handleSave} className="space-y-4">
              <h3 className="font-bold text-base">Editing: {selected.title}</h3>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div className="p-3 rounded-xl bg-[#E8F5EE] text-emerald-900 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Weekday (Mon–Fri)</label>
                  <select
                    value={form.weekday}
                    onChange={(e) => setForm({ ...form, weekday: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
                  >
                    {WEEKDAYS.map((d) => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Start Time</label>
                  <input
                    type="time"
                    value={form.start_time}
                    onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Duration (minutes)</label>
                  <input
                    type="number"
                    min={10}
                    step={5}
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Postponed">Postponed</option>
                    <option value="Skipped">Skipped</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              {selected.is_recurring === 1 && (
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.apply_to_future}
                    onChange={(e) => setForm({ ...form, apply_to_future: e.target.checked })}
                    className="rounded"
                  />
                  Apply changes to all future occurrences of this recurring routine
                </label>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white font-semibold text-sm transition-colors"
              >
                Check Conflicts & Save Changes
              </button>
            </form>
          ) : (
            <p className="text-sm text-[#26354A]/60 py-12 text-center">
              Select an activity from the list to reschedule or modify it.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
