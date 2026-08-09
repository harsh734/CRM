"use client";

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";

interface ChartDataPoint {
  label: string;
  value: number;
}

interface DashboardChartsProps {
  statusWise: ChartDataPoint[];
  sourceWise: ChartDataPoint[];
  applicationWise: ChartDataPoint[];
}

// Color palette for charts
const STATUS_COLORS: Record<string, string> = {
  New: "#2f74b5",
  Assigned: "#6ac0ff",
  Contacted: "#5dd69d",
  "Requirement Confirmed": "#5dd4ff",
  "Quotation Sent": "#9d87ff",
  "Follow-up": "#ffca61",
  Won: "#66d69d",
  Lost: "#ff8d9a",
  Closed: "#a8a8a8",
};

const SOURCE_COLORS = [
  "#1b4e86",
  "#44a7ff",
  "#236d45",
  "#5dd69d",
  "#91601d",
  "#ffbf4d",
  "#8b3e4b",
  "#ef6f7f",
  "#264e74",
  "#155e7a",
];

const SEGMENT_COLORS = [
  "#1f5f8a",
  "#72c5ff",
  "#2d8659",
  "#7dd4a8",
  "#7c5616",
  "#d4a86f",
  "#a14018",
  "#e8956f",
  "#47349a",
  "#a89bff",
];

// Custom Tooltip
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-white/30 bg-[#102452]/95 p-3 shadow-lg backdrop-blur">
        <p className="text-xs font-semibold text-white">{payload[0].payload.label}</p>
        <p className="mt-1 text-sm font-bold text-blue-300">{payload[0].value} leads</p>
      </div>
    );
  }
  return null;
};

export function StatusBreakdownChart({ statusWise }: { statusWise: ChartDataPoint[] }) {
  const data = statusWise.map((item) => ({
    name: item.label,
    value: item.value,
  }));

  return (
    <div className="glass-panel rounded-[24px] p-5">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-[var(--text-main)]">Leads by Status</h3>
        <p className="mt-1 text-sm text-[var(--text-subtle)]">Pipeline distribution across stages</p>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 0, bottom: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis
              dataKey="name"
              angle={-45}
              textAnchor="end"
              height={100}
              tick={{ fill: "#65768a", fontSize: 12 }}
            />
            <YAxis tick={{ fill: "#65768a", fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#2f74b5">
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={STATUS_COLORS[entry.name] || "#2f74b5"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function SourceBreakdownChart({ sourceWise }: { sourceWise: ChartDataPoint[] }) {
  const data = sourceWise.map((item) => ({
    name: item.label,
    value: item.value,
  }));

  return (
    <div className="glass-panel rounded-[24px] p-5">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-[var(--text-main)]">Leads by Source</h3>
        <p className="mt-1 text-sm text-[var(--text-subtle)]">Inbound channel distribution</p>
      </div>

      <div className="flex h-80 w-full flex-col gap-4 lg:flex-row">
        {/* Pie Chart */}
        <div className="flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${Math.round((entry.value / data.reduce((sum, item) => sum + item.value, 0)) * 100)}%`}
                outerRadius={100}
                fill="#2f74b5"
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={SOURCE_COLORS[index % SOURCE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
          {data.map((item, index) => (
            <div key={item.name} className="flex items-center gap-3">
              <div
                className="h-4 w-4 rounded"
                style={{
                  backgroundColor: SOURCE_COLORS[index % SOURCE_COLORS.length],
                }}
              />
              <span className="flex-1 text-sm text-[var(--text-main)]">{item.name}</span>
              <span className="text-sm font-semibold text-[var(--text-subtle)]">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SegmentBreakdownChart({ applicationWise }: { applicationWise: ChartDataPoint[] }) {
  const data = applicationWise.map((item) => ({
    name: item.label,
    value: item.value,
  }));

  if (data.length === 0) {
    return (
      <div className="glass-panel rounded-[24px] p-5">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-[var(--text-main)]">Leads by Segment</h3>
          <p className="mt-1 text-sm text-[var(--text-subtle)]">Application use-case distribution</p>
        </div>
        <div className="flex h-80 items-center justify-center rounded-2xl border border-white/20 bg-white/5 p-5">
          <p className="text-center text-sm text-[var(--text-subtle)]">
            No application segments tagged yet
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-[24px] p-5">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-[var(--text-main)]">Leads by Segment</h3>
        <p className="mt-1 text-sm text-[var(--text-subtle)]">Application use-case distribution</p>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 10, right: 30, left: 150, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis type="number" tick={{ fill: "#65768a", fontSize: 12 }} />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: "#65768a", fontSize: 12 }}
              width={140}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="value" fill="#2f74b5" radius={[0, 8, 8, 0]}>
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={SEGMENT_COLORS[index % SEGMENT_COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function DashboardCharts({
  statusWise,
  sourceWise,
  applicationWise,
}: DashboardChartsProps) {
  return (
    <div className="space-y-5">
      {/* Row 1: Status & Source */}
      <div className="grid gap-5 lg:grid-cols-2">
        <StatusBreakdownChart statusWise={statusWise} />
        <SourceBreakdownChart sourceWise={sourceWise} />
      </div>

      {/* Row 2: Segments */}
      <div>
        <SegmentBreakdownChart applicationWise={applicationWise} />
      </div>
    </div>
  );
}
