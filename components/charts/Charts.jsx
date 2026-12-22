'use client';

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

export const CHART_COLORS = ['#075B39', '#138A52', '#1B9A60', '#4FC98A', '#8FD9B3', '#0A6E45', '#E5A000', '#0C6E41', '#DDF5E8'];

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #E5ECE7',
  boxShadow: '0 12px 32px -12px rgba(24,37,30,0.25)',
  fontSize: 12,
  padding: '10px 12px',
  color: '#18251E',
};

const AXIS_TICK = { fill: '#718078', fontSize: 12 };

export function DonationTrendChart({ data = [], height = 280, listedKey = 'donations', listedName = 'Listed', secondaryKey = 'completed', secondaryName = 'Completed', showLegend = true }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="fbGradPrimary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#138A52" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#138A52" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="fbGradSecondary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#075B39" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#075B39" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke="#E5ECE7" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} dy={8} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={44} />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ stroke: '#BFE9D3', strokeWidth: 1 }} />
          {showLegend ? <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#718078', paddingTop: 8 }} /> : null}
          <Area type="monotone" dataKey={listedKey} name={listedName} stroke="#138A52" strokeWidth={2.4} fill="url(#fbGradPrimary)" activeDot={{ r: 4 }} />
          <Area type="monotone" dataKey={secondaryKey} name={secondaryName} stroke="#075B39" strokeWidth={2.4} fill="url(#fbGradSecondary)" activeDot={{ r: 4 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({ data = [], height = 280 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="82%" paddingAngle={2} stroke="#ffffff" strokeWidth={2}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#718078' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusBarChart({ data = [], height = 300 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 4" stroke="#E5ECE7" horizontal={false} />
          <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} width={112} />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(19,138,82,0.06)' }} />
          <Bar dataKey="count" name="Donations" fill="#138A52" radius={[0, 6, 6, 0]} barSize={16} />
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
          <CartesianGrid strokeDasharray="4 4" stroke="#E5ECE7" vertical={false} />
          <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} angle={data.length > 4 ? -14 : 0} textAnchor={data.length > 4 ? 'end' : 'middle'} height={data.length > 4 ? 56 : 36} dy={8} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={44} />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(19,138,82,0.06)' }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#718078', paddingTop: 10 }} />
          <Bar dataKey={firstKey} name={firstName} fill="#8FD9B3" radius={[6, 6, 0, 0]} barSize={18} />
          <Bar dataKey={secondKey} name={secondName} fill="#075B39" radius={[6, 6, 0, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
