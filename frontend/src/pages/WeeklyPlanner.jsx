import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../api/client';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function WeeklyPlanner() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadSchedule = () => {
    apiRequest('/schedule').then(setItems).catch(() => {});
  };

  useEffect(() => {
    loadSchedule();
  }, []);

  const regenerate = async () => {
    setLoading(true);
    await apiRequest('/schedule/generate', { method: 'POST' });
    loadSchedule();
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Weekly Planner (Monday – Friday)</h2>
          <p className="text-sm text-[#26354A]/65">
            Five-day workweek view. Weekends are never automatically scheduled.
          </p>
        </div>
        <button
          onClick={regenerate}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white text-sm font-semibold"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Run Adaptive Scheduler
        </button>
      </div>

      {/* Exactly 5 columns: Monday to Friday */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {WEEKDAYS.map((day) => {
          const dayItems = items.filter((i) => i.weekday === day);
          return (
            <div key={day} className="card-pastel p-4 bg-[#F3F8FC]/60 flex flex-col min-h-[340px]">
              <div className="pb-3 mb-3 border-b border-[#E2ECF5] flex items-center justify-between">
                <h3 className="font-bold text-sm">{day}</h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#26354A]/70">
                  {dayItems.length}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {dayItems.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      item.status === 'Completed'
                        ? 'bg-[#E8F5EE] border-emerald-200'
                        : item.status === 'Missed'
                        ? 'bg-rose-50 border-rose-200'
                        : 'bg-[#FFFFFF] border-[#E5EEF6]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold text-[#26354A]">
                      <span>{item.start_time}</span>
                      <span>{item.duration}m</span>
                    </div>
                    <p className="font-bold text-sm text-[#26354A]">{item.title}</p>
                    <p className="text-[11px] text-[#26354A]/60">
                      {item.category} • {item.priority}
                    </p>
                  </div>
                ))}
                {dayItems.length === 0 && (
                  <p className="text-xs text-[#26354A]/45 text-center pt-8">Free day</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
