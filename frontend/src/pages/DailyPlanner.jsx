import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api/client';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function DailyPlanner() {
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadSchedule = () => {
    apiRequest('/schedule').then(setItems).catch(() => {});
  };

  useEffect(() => {
    loadSchedule();
  }, []);

  const dayItems = items.filter((i) => i.weekday === selectedDay);

  const markStatus = async (item, status) => {
    await apiRequest(`/schedule/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    loadSchedule();
  };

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
          <h2 className="text-2xl font-bold">Daily Planner</h2>
          <p className="text-sm text-[#26354A]/65">Focus on one weekday at a time (Monday–Friday)</p>
        </div>
        <button
          onClick={regenerate}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white text-sm font-semibold"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Regenerate Adaptive Schedule
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {WEEKDAYS.map((day) => (
          <button
            key={day}
            onClick={() => setSelectedDay(day)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              selectedDay === day
                ? 'bg-[#EDE9FE] text-[#26354A]'
                : 'bg-[#F3F8FC] text-[#26354A]/70 hover:bg-[#EDE9FE]/50'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      <div className="card-pastel p-6 space-y-3">
        {dayItems.length === 0 ? (
          <p className="text-sm text-[#26354A]/60 py-6 text-center">
            No activities scheduled for {selectedDay}.
          </p>
        ) : (
          dayItems.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-[#F3F8FC]/60 border border-[#E5EEF6] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] text-xs font-bold text-[#26354A] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#8DB9E8]" />
                  {item.start_time}
                </div>
                <div>
                  <h4 className="font-semibold text-sm">{item.title}</h4>
                  <p className="text-xs text-[#26354A]/60">
                    {item.duration} min • {item.category} • Priority: {item.priority}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    item.status === 'Completed'
                      ? 'bg-[#E8F5EE] text-emerald-800'
                      : item.status === 'Missed'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-[#FFFFFF] text-[#26354A]'
                  }`}
                >
                  {item.status}
                </span>
                {item.status !== 'Completed' && (
                  <button
                    onClick={() => markStatus(item, 'Completed')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E8F5EE] hover:bg-emerald-100 text-emerald-900 text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
