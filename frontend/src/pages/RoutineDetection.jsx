import { useEffect, useState } from 'react';
import { Sparkles, Check, X, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function RoutineDetection() {
  const [suggestions, setSuggestions] = useState([]);
  const [running, setRunning] = useState(false);

  const loadSuggestions = () => {
    apiRequest('/detection').then(setSuggestions).catch(() => {});
  };

  useEffect(() => {
    loadSuggestions();
  }, []);

  const runDetection = async () => {
    setRunning(true);
    const res = await apiRequest('/detection/run', { method: 'POST' });
    setSuggestions(res.suggestions || []);
    setRunning(false);
  };

  const respond = async (id, action) => {
    await apiRequest(`/detection/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    loadSuggestions();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Routine Detection</h2>
          <p className="text-sm text-[#26354A]/65">
            Rule-based pattern analysis of your repeated activities, weekdays, and time slots.
          </p>
        </div>
        <button
          onClick={runDetection}
          disabled={running}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white text-sm font-semibold"
        >
          <RefreshCw className={`w-4 h-4 ${running ? 'animate-spin' : ''}`} />
          Analyze Activity Patterns
        </button>
      </div>

      <div className="space-y-4">
        {suggestions.map((s) => (
          <div key={s.id} className="card-pastel p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#8DB9E8]" />
                <h3 className="font-bold text-base">{s.activity_name}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8F5EE] text-emerald-900">
                  {s.confidence}% confidence
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F3F8FC]">
                  {s.status}
                </span>
              </div>
              <p className="text-sm text-[#26354A]/75">{s.reason}</p>
              <p className="text-xs text-[#26354A]/60">
                Suggested: {s.suggested_weekday} at {s.suggested_time} • {s.duration} min • {s.occurrences} occurrences
              </p>
            </div>

            {s.status === 'Pending' && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => respond(s.id, 'accept')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8F5EE] hover:bg-emerald-100 text-emerald-900 text-xs font-semibold"
                >
                  <Check className="w-4 h-4" /> Accept Routine
                </button>
                <button
                  onClick={() => respond(s.id, 'reject')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                >
                  <X className="w-4 h-4" /> Reject
                </button>
              </div>
            )}
          </div>
        ))}

        {suggestions.length === 0 && (
          <div className="card-pastel p-8 text-center text-sm text-[#26354A]/60">
            No repeated patterns detected yet. As you complete or schedule activities multiple times, patterns will appear here.
          </div>
        )}
      </div>
    </div>
  );
}
