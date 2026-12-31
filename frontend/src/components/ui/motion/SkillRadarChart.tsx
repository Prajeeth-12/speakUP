import React from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface SkillRadarChartProps {
  correctness: number;
  complexity: number;
  systemDesign: number;
  communication: number;
  veracity: number;
}

/** 5-Axis Competency Radar Chart plotting candidate scores vs 8/10 benchmark (D1). */
export const SkillRadarChart: React.FC<SkillRadarChartProps> = ({
  correctness,
  complexity,
  systemDesign,
  communication,
  veracity,
}) => {
  const data = [
    { skill: 'Correctness', score: Number(correctness.toFixed(1)), benchmark: 8 },
    { skill: 'Complexity', score: Number(complexity.toFixed(1)), benchmark: 8 },
    { skill: 'Sys Design', score: Number(systemDesign.toFixed(1)), benchmark: 8 },
    { skill: 'Comms', score: Number(communication.toFixed(1)), benchmark: 8 },
    { skill: 'Veracity', score: Number(veracity.toFixed(1)), benchmark: 8 },
  ];

  return (
    <div className="w-full h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="72%">
          <PolarGrid stroke="#E4E4E7" />
          <PolarAngleAxis
            dataKey="skill"
            tick={{ fill: '#52525B', fontSize: 11, fontWeight: 600 }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 10]}
            tick={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#EBEBEB',
              borderRadius: '12px',
              fontSize: '12px',
              boxShadow: '0 6px 20px -8px rgba(0,0,0,0.12)',
            }}
          />
          <Radar
            name="Target (8.0)"
            dataKey="benchmark"
            stroke="#A1A1AA"
            strokeDasharray="4 3"
            fill="#F4F4F5"
            fillOpacity={0.35}
          />
          <Radar
            name="Your Score"
            dataKey="score"
            stroke="#6D28D9"
            strokeWidth={2}
            fill="#947AFC"
            fillOpacity={0.38}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};
