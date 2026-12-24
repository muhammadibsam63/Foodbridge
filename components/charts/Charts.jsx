'use client';

import { useId } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const CHART_COLORS = ['#12865A', '#12865A', '#075C42', '#B7791F', '#075C42', '#20A66A', '#C0453A', '#2E4238', '#D3EDDE'];

const TOOLTIP_STYLE = {
  borderRadius: 14,
  border: '1px solid #E4EBE6',
  boxShadow: '0 12px 32px -12px rgba(0,0,0,0.28)',
  fontSize: 12,
  padding: '10px 12px',
  color: '#14251D',
  background: '#EFF6F1',
};

const AXIS_TICK = { fill: '#66746C', fontSize: 12 };
const LEGEND_STYLE = { fontSize: 12, color: '#66746C' };

export function DonationTrendChart({ data = [], height = 280, listedKey = 'donations', listedName = 'Listed', secondaryKey = 'completed', secondaryName = 'Completed', showLegend = true }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const primaryId = `fbGradPrimary-${uid}`;
  const secondaryId = `fbGradSecondary-${uid}`;
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={primaryId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#12865A" stopOpacity={0.30} />
              <stop offset="100%" stopColor="#12865A" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id={secondaryId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#12865A" stopOpacity={0.26} />
              <stop offset="100%" stopColor="#12865A" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke="#E4EBE6" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} dy={8} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={44} />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ stroke: '#075C42', strokeWidth: 1 }} />
          {showLegend ? <Legend iconType="circle" iconSize={8} wrapperStyle={{ ...LEGEND_STYLE, paddingTop: 8 }} /> : null}
          <Area type="monotone" dataKey={listedKey} name={listedName} stroke="#12865A" strokeWidth={2.6} fill={`url(#${primaryId})`} activeDot={{ r: 4, stroke: '#FAFCF9', strokeWidth: 2 }} dot={false} />
          <Area type="monotone" dataKey={secondaryKey} name={secondaryName} stroke="#12865A" strokeWidth={2.6} fill={`url(#${secondaryId})`} activeDot={{ r: 4, stroke: '#FAFCF9', strokeWidth: 2 }} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({ data = [], height = 280 }) {
  const total = data.reduce((sum, entry) => sum + (Number(entry.value) || 0), 0);
  return (
    <div className="relative" style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="84%" paddingAngle={2} stroke="#FFFFFF" strokeWidth={2} cornerRadius={5}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={LEGEND_STYLE} />
        </PieChart>
      </ResponsiveContainer>
      {total > 0 ? (
        <div className="pointer-events-none absolute inset-x-0 top-[38%] -translate-y-1/2 text-center" aria-hidden="true">
          <p className="num font-display text-[26px] font-extrabold leading-none text-ink">{total}</p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-muted">donations</p>
        </div>
      ) : null}
    </div>
  );
}

export function StatusBarChart({ data = [], height = 300 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 4" stroke="#E4EBE6" horizontal={false} />
          <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} width={112} />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(18,134,90,0.08)' }} />
          <Bar dataKey="count" name="Donations" fill="#12865A" radius={[0, 7, 7, 0]} barSize={16} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GroupedBarChart({ data = [], height = 300, firstKey = 'approved', firstName = 'Approved requests', secondKey = 'completed', secondName = 'Completed pickups' }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 4" stroke="#E4EBE6" vertical={false} />
          <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} angle={data.length > 4 ? -14 : 0} textAnchor={data.length > 4 ? 'end' : 'middle'} height={data.length > 4 ? 56 : 36} dy={8} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={44} />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(18,134,90,0.08)' }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ ...LEGEND_STYLE, paddingTop: 10 }} />
          <Bar dataKey={firstKey} name={firstName} fill="#D3EDDE" radius={[7, 7, 0, 0]} barSize={18} />
          <Bar dataKey={secondKey} name={secondName} fill="#12865A" radius={[7, 7, 0, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
