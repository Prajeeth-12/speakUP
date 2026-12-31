import React from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

interface TrendPoint {
  date?: string;
  overall_score?: number;
  role?: string;
}

interface ScoreTrendChartProps {
  items: TrendPoint[];
}

/** Smooth gradient AreaChart showing score progression over completed sessions (D3). */
export const ScoreTrendChart: React.FC<ScoreTrendChartProps> = ({ items }) => {
  if (!items || items.length < 2) return null;

  const data = [...items]
    .slice(0, 12)
    .reverse()
    .map((item, idx) => ({
      label: item.date
        ? new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : `#${idx + 1}`,
      score: Math.round(Number(item.overall_score ?? 0)),
      role: item.role || 'Interview',
    }));

  const delta = data[data.length - 1].score - data[0].score;

  return (
    <div className="mt-4 bg-white rounded-2xl border border-[#EBEBEB] p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#6D28D9]" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
            Readiness Trend (Last {data.length} Sessions)
          </h3>
        </div>
        <span
          className={`text-[11px] font-semibold font-mono px-2 py-0.5 rounded-full ${
            delta >= 0
              ? 'bg-[#DCFCE7] text-[#15803D]'
              : 'bg-[#FEE2E2] text-[#B91C1C]'
          }`}
        >
          {delta >= 0 ? `+${delta}` : delta} pts
        </span>
      </div>
      <div className="w-full h-[140px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id="speakupTrendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6D28D9" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#947AFC" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              tick={{ fill: '#71717A', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: '#71717A', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#EBEBEB',
                borderRadius: '10px',
                fontSize: '12px',
                boxShadow: '0 6px 20px -8px rgba(0,0,0,0.12)',
              }}
              formatter={(value: number) => [`${value}%`, 'Score']}
            />
            <Area
              type="monotone"
              dataKey="score"
              stroke="#6D28D9"
              strokeWidth={2}
              fill="url(#speakupTrendFill)"
              activeDot={{ r: 4, fill: '#6D28D9', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
