import { useEffect, useState } from 'react';
import { Trash2, PauseCircle, PlayCircle } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function MyRoutines() {
  const [routines, setRoutines] = useState([]);

  const loadRoutines = () => {
    apiRequest('/routines').then(setRoutines).catch(() => {});
  };

  useEffect(() => {
    loadRoutines();
  }, []);

  const toggleActive = async (r) => {
    await apiRequest(`/routines/${r.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...r, is_active: r.is_active ? 0 : 1 }),
    });
    loadRoutines();
  };

  const removeRoutine = async (id) => {
    await apiRequest(`/routines/${id}`, { method: 'DELETE' });
    loadRoutines();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">My Routines</h2>
        <p className="text-sm text-[#26354A]/65">
          Manage your saved recurring routines. No need to re-enter them daily.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {routines.map((r) => (
          <div key={r.id} className="card-pastel p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">{r.activity_name}</h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EDE9FE]">
                  {r.category}
                </span>
              </div>
              <p className="text-xs text-[#26354A]/70">
                {r.preferred_weekday} at {r.start_time} • {r.duration} min • Priority: {r.priority}
              </p>
              {r.description && <p className="text-xs text-[#26354A]/60 pt-1">{r.description}</p>}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => toggleActive(r)}
                title={r.is_active ? 'Pause routine' : 'Activate routine'}
                className="p-2 rounded-lg hover:bg-[#F3F8FC]"
              >
                {r.is_active ? (
                  <PauseCircle className="w-4 h-4 text-[#8DB9E8]" />
                ) : (
                  <PlayCircle className="w-4 h-4 text-emerald-600" />
                )}
              </button>
              <button
                onClick={() => removeRoutine(r.id)}
                title="Delete routine"
                className="p-2 rounded-lg hover:bg-rose-50 text-rose-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {routines.length === 0 && (
          <p className="text-sm text-[#26354A]/60">No routines saved yet.</p>
        )}
      </div>
    </div>
  );
}
