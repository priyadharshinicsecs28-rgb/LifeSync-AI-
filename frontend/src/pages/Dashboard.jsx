import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CheckCircle2, Repeat, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  const loadData = () => {
    apiRequest('/analytics').then(setAnalytics).catch(() => {});
    apiRequest('/schedule').then(setSchedule).catch(() => {});
    apiRequest('/detection').then(setSuggestions).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const missedFriday = schedule.filter((s) => s.weekday === 'Friday' && s.status === 'Missed');
  const pendingSuggestions = suggestions.filter((s) => s.status === 'Pending');

  const approveFridayMove = async (id) => {
    await apiRequest(`/schedule/${id}/approve-friday-move`, {
      method: 'POST',
      body: JSON.stringify({ target_weekday: 'Monday' }),
    });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Welcome, {user?.name}</h2>
          <p className="text-sm text-[#26354A]/65">
            Your Monday–Friday intelligent routine overview
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            to="/setup"
            className="px-4 py-2 rounded-xl bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white text-sm font-semibold transition-colors"
          >
            + Add Routines
          </Link>
          <Link
            to="/weekly"
            className="px-4 py-2 rounded-xl bg-[#EDE9FE] hover:bg-[#E2DCFD] text-[#26354A] text-sm font-semibold transition-colors"
          >
            Weekly Planner
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-pastel p-5 bg-[#F3F8FC]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#26354A]/60">Planned (Mon–Fri)</span>
            <CalendarDays className="w-4 h-4 text-[#8DB9E8]" />
          </div>
          <p className="text-2xl font-bold">{analytics?.total_planned ?? 0}</p>
        </div>
        <div className="card-pastel p-5 bg-[#E8F5EE]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#26354A]/60">Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold">{analytics?.completed_count ?? 0}</p>
        </div>
        <div className="card-pastel p-5 bg-[#EDE9FE]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#26354A]/60">Consistency</span>
            <Repeat className="w-4 h-4 text-violet-600" />
          </div>
          <p className="text-2xl font-bold">{analytics?.routine_consistency_pct ?? 100}%</p>
        </div>
        <div className="card-pastel p-5 bg-[#FFFFFF]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#26354A]/60">Detected Patterns</span>
            <Sparkles className="w-4 h-4 text-[#8DB9E8]" />
          </div>
          <p className="text-2xl font-bold">{pendingSuggestions.length}</p>
        </div>
      </div>

      {/* Friday Missed Approval Banner */}
      {missedFriday.length > 0 && (
        <div className="card-pastel p-5 bg-[#EDE9FE]/60 border-[#D8D0FB]">
          <h3 className="font-semibold text-sm mb-2">Missed Friday Activities Awaiting Approval</h3>
          <div className="space-y-2">
            {missedFriday.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#FFFFFF] p-3 rounded-xl">
                <div>
                  <p className="font-medium text-sm">{item.title}</p>
                  <p className="text-xs text-[#26354A]/60">Originally Friday at {item.start_time} ({item.duration}m)</p>
                </div>
                <button
                  onClick={() => approveFridayMove(item.id)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white text-xs font-semibold"
                >
                  Approve Move to Monday
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming Schedule Preview */}
      <div className="card-pastel p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base">Upcoming Scheduled Activities</h3>
          <Link to="/daily" className="text-xs font-semibold text-[#26354A]/70 hover:text-[#26354A] flex items-center gap-1">
            Open Daily Planner <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="divide-y divide-[#EEF4FA]">
          {schedule.slice(0, 6).map((item) => (
            <div key={item.id} className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-sm">{item.title}</p>
                <p className="text-xs text-[#26354A]/60">
                  {item.weekday} • {item.start_time} ({item.duration} min) • {item.category}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                  item.status === 'Completed'
                    ? 'bg-[#E8F5EE] text-emerald-800'
                    : item.status === 'Missed'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-[#F3F8FC] text-[#26354A]'
                }`}
              >
                {item.status}
              </span>
            </div>
          ))}
          {schedule.length === 0 && (
            <p className="text-sm text-[#26354A]/60 py-4">No scheduled items yet. Add routines to get started.</p>
          )}
        </div>
      </div>
    </div>
  );
}
