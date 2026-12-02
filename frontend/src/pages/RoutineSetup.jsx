import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Check } from 'lucide-react';
import { apiRequest } from '../api/client';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const CATEGORIES = ['Work', 'Health', 'Learning', 'Planning', 'Personal'];
const PRIORITIES = ['High', 'Medium', 'Low'];

const emptyForm = {
  activity_name: '',
  category: 'Work',
  preferred_weekday: 'Monday',
  start_time: '09:00',
  duration: 30,
  priority: 'Medium',
  description: '',
};

export default function RoutineSetup() {
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [drafts, setDrafts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const addToDrafts = (e) => {
    e.preventDefault();
    if (!form.activity_name.trim()) return;
    setDrafts((prev) => [...prev, { ...form, id: Date.now() }]);
    setForm(emptyForm);
  };

  const removeDraft = (id) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const saveAllRoutines = async () => {
    const toSave = drafts.length > 0 ? drafts : form.activity_name.trim() ? [form] : [];
    if (toSave.length === 0) return;
    setSaving(true);
    try {
      await apiRequest('/routines/bulk', {
        method: 'POST',
        body: JSON.stringify({ routines: toSave }),
      });
      setMessage(`Saved ${toSave.length} routine(s) and generated your Monday–Friday schedule.`);
      setDrafts([]);
      setForm(emptyForm);
      setTimeout(() => navigate('/weekly'), 1000);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Initial Routine Setup</h2>
        <p className="text-sm text-[#26354A]/65">
          Enter your recurring routines once. LifeSync AI automatically schedules them across Monday–Friday.
        </p>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-[#E8F5EE] text-[#26354A] text-sm font-medium">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={addToDrafts} className="lg:col-span-2 card-pastel p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Activity Name</label>
              <input
                type="text"
                required
                value={form.activity_name}
                onChange={(e) => setForm({ ...form, activity_name: e.target.value })}
                placeholder="e.g., Morning Deep Work"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40"
              >
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Weekday (Mon–Fri)</label>
              <select
                value={form.preferred_weekday}
                onChange={(e) => setForm({ ...form, preferred_weekday: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40"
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
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Duration (minutes)</label>
              <input
                type="number"
                min={10}
                max={480}
                step={5}
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40"
              >
                {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional notes or goals for this routine"
              className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EDE9FE] hover:bg-[#E2DCFD] text-[#26354A] text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" /> Add to Routine List
          </button>
        </form>

        <div className="card-pastel p-6 bg-[#F3F8FC] flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base mb-3">Routines Ready to Save ({drafts.length})</h3>
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {drafts.map((d) => (
                <div key={d.id} className="p-3 rounded-xl bg-[#FFFFFF] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{d.activity_name}</p>
                    <p className="text-xs text-[#26354A]/60">
                      {d.preferred_weekday} • {d.start_time} • {d.duration}m
                    </p>
                  </div>
                  <button onClick={() => removeDraft(d.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {drafts.length === 0 && (
                <p className="text-xs text-[#26354A]/60">
                  Add one or more routines on the left, then click Save All Routines.
                </p>
              )}
            </div>
          </div>

          <button
            onClick={saveAllRoutines}
            disabled={saving || (drafts.length === 0 && !form.activity_name.trim())}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white font-semibold transition-colors disabled:opacity-50"
          >
            <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Save All & Generate Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
}
