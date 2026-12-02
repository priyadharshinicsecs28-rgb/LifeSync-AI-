import { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function TaskManagement() {
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({
    title: '',
    category: 'Work',
    duration: 30,
    priority: 'Medium',
    deadline: '',
    preferred_time: '10:00',
    description: '',
  });

  const loadTasks = () => {
    apiRequest('/tasks').then(setTasks).catch(() => {});
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const createTask = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await apiRequest('/tasks', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setForm({ ...form, title: '', description: '' });
    loadTasks();
  };

  const toggleDone = async (t) => {
    await apiRequest(`/tasks/${t.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed' }),
    });
    loadTasks();
  };

  const deleteTask = async (id) => {
    await apiRequest(`/tasks/${id}`, { method: 'DELETE' });
    loadTasks();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Task Management</h2>
        <p className="text-sm text-[#26354A]/65">
          Add one-off tasks with deadlines and priorities for the adaptive scheduler.
        </p>
      </div>

      <form onSubmit={createTask} className="card-pastel p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold mb-1">Task Title</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Prepare Sprint Slides"
            className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Priority</label>
          <select
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
          >
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Duration (m)</label>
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
          <label className="block text-xs font-semibold mb-1">Deadline</label>
          <input
            type="date"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/40 text-sm"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Task
        </button>
      </form>

      <div className="card-pastel divide-y divide-[#EEF4FA]">
        {tasks.map((t) => (
          <div key={t.id} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button onClick={() => toggleDone(t)} className="text-[#8DB9E8] hover:text-emerald-600">
                <CheckCircle2 className={`w-5 h-5 ${t.status === 'Completed' ? 'text-emerald-600' : ''}`} />
              </button>
              <div>
                <p className={`font-semibold text-sm ${t.status === 'Completed' ? 'line-through opacity-50' : ''}`}>
                  {t.title}
                </p>
                <p className="text-xs text-[#26354A]/60">
                  {t.category} • {t.duration} min • Priority: {t.priority} {t.deadline ? `• Due ${t.deadline}` : ''}
                </p>
              </div>
            </div>
            <button onClick={() => deleteTask(t.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {tasks.length === 0 && (
          <p className="p-6 text-center text-sm text-[#26354A]/60">No tasks yet.</p>
        )}
      </div>
    </div>
  );
}
