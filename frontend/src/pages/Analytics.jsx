import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { apiRequest } from '../api/client';

export default function Analytics() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/analytics').then(setData).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Productivity Analytics</h2>
        <p className="text-sm text-[#26354A]/65">
          Calculated strictly from Monday–Friday weekday activity data.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card-pastel p-5 bg-[#E8F5EE]">
          <p className="text-xs font-semibold text-[#26354A]/60">Completed</p>
          <p className="text-2xl font-bold mt-1">{data?.completed_count ?? 0}</p>
        </div>
        <div className="card-pastel p-5 bg-rose-50">
          <p className="text-xs font-semibold text-[#26354A]/60">Missed</p>
          <p className="text-2xl font-bold mt-1">{data?.missed_count ?? 0}</p>
        </div>
        <div className="card-pastel p-5 bg-[#F3F8FC]">
          <p className="text-xs font-semibold text-[#26354A]/60">Weekly Completion</p>
          <p className="text-2xl font-bold mt-1">{data?.weekly_completion_pct ?? 0}%</p>
        </div>
        <div className="card-pastel p-5 bg-[#EDE9FE]">
          <p className="text-xs font-semibold text-[#26354A]/60">Routine Consistency</p>
          <p className="text-2xl font-bold mt-1">{data?.routine_consistency_pct ?? 100}%</p>
        </div>
      </div>

      <div className="card-pastel p-6">
        <h3 className="font-bold text-base mb-4">Planned vs. Completed (Monday–Friday)</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.by_weekday || []}>
              <XAxis dataKey="day" stroke="#26354A" fontSize={12} />
              <YAxis stroke="#26354A" fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="planned" name="Planned" fill="#8DB9E8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="completed" name="Completed" fill="#86EFAC" radius={[6, 6, 0, 0]} />
              <Bar dataKey="missed" name="Missed" fill="#FDA4AF" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
