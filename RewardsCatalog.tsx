import React from "react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar, 
  Cell, 
  PieChart, 
  Pie, 
  Legend 
} from "recharts";
import { 
  BarChart2, 
  TrendingUp, 
  PieChart as PieIcon, 
  Users, 
  Award, 
  MessageSquare, 
  Heart,
  ChevronRight
} from "lucide-react";
import { Issue } from "../types";

interface ImpactDashboardProps {
  issues: Issue[];
}

export default function ImpactDashboard({ issues }: ImpactDashboardProps) {
  // 1. Prepare Category stats data
  const categoriesMap: { [key: string]: number } = {};
  issues.forEach(i => {
    categoriesMap[i.category] = (categoriesMap[i.category] || 0) + 1;
  });
  const categoryData = Object.keys(categoriesMap).map(cat => ({
    name: cat,
    value: categoriesMap[cat]
  }));

  // 2. Prepare Severity stats data
  const severityMap: { [key: string]: number } = { Low: 0, Medium: 0, High: 0, Critical: 0 };
  issues.forEach(i => {
    if (severityMap[i.severity] !== undefined) {
      severityMap[i.severity]++;
    }
  });
  const severityData = Object.keys(severityMap).map(sev => ({
    name: sev,
    value: severityMap[sev]
  }));

  const SEVERITY_COLORS = {
    Low: "#94a3b8",
    Medium: "#6366f1",
    High: "#f59e0b",
    Critical: "#ef4444"
  };

  // 3. Prepare Trend stats (aggregate by date)
  const trendMap: { [key: string]: { reported: number; resolved: number } } = {};
  issues.forEach(i => {
    const dateStr = new Date(i.created_at).toLocaleDateString([], { month: "short", day: "numeric" });
    if (!trendMap[dateStr]) {
      trendMap[dateStr] = { reported: 0, resolved: 0 };
    }
    trendMap[dateStr].reported++;
    if (i.status === "resolved") {
      trendMap[dateStr].resolved++;
    }
  });
  const trendData = Object.keys(trendMap).map(date => ({
    date,
    Reported: trendMap[date].reported,
    Resolved: trendMap[date].resolved
  })).reverse().slice(-7); // take last 7 distinct days

  // Compute total upvotes & comments
  const totalUpvotes = issues.reduce((sum, i) => sum + i.upvotes, 0);
  const totalComments = issues.reduce((sum, i) => sum + i.commentsCount, 0);

  return (
    <div className="space-y-6" id="impact_charts_panel">
      
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-indigo-500" /> Civic Impact & Engagement Dashboard
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Transparent metrics measuring urban defect report rates, prompt resolution curves, and democratic neighborhood verification counts.
          </p>
        </div>
      </div>

      {/* Engagement Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Stat 1 */}
        <div className="glass-card rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Community Verifications</span>
            <span className="text-xl font-bold text-slate-800 dark:text-slate-100 font-mono">{totalUpvotes}</span>
          </div>
        </div>

        {/* Stat 2 */}
        <div className="glass-card rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg">
            <MessageSquare className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Total Deliberations Logged</span>
            <span className="text-xl font-bold text-slate-800 dark:text-slate-100 font-mono">{totalComments}</span>
          </div>
        </div>

        {/* Stat 3 */}
        <div className="glass-card rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-lg">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Platform Trust Index</span>
            <span className="text-xl font-bold text-slate-800 dark:text-slate-100 font-mono">94.8%</span>
          </div>
        </div>

      </div>

      {/* Charts Row 1: Trend and Category */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Trend Area Chart (7 Cols) */}
        <div className="lg:col-span-7 glass-card rounded-xl p-5 space-y-4 shadow-sm h-96 flex flex-col">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 shrink-0">
            <TrendingUp className="h-4.5 w-4.5 text-indigo-500" /> Resolution and Intake Velocity (Weekly)
          </h3>
          
          <div className="flex-1 w-full min-h-0 text-[11px] font-mono">
            {trendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 font-sans">Awaiting telemetry streams...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="colorReported" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip />
                  <Area type="monotone" dataKey="Reported" stroke="#6366f1" fillOpacity={1} fill="url(#colorReported)" strokeWidth={2} />
                  <Area type="monotone" dataKey="Resolved" stroke="#10b981" fillOpacity={1} fill="url(#colorResolved)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Severity Pie Chart (5 Cols) */}
        <div className="lg:col-span-5 glass-card rounded-xl p-5 space-y-4 shadow-sm h-96 flex flex-col">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 shrink-0">
            <PieIcon className="h-4.5 w-4.5 text-indigo-500" /> Active Severity Distribution
          </h3>

          <div className="flex-1 w-full min-h-0 flex items-center justify-center text-[11px] font-mono relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {severityData.map((entry) => (
                    <Cell 
                      key={`cell-${entry.name}`} 
                      fill={SEVERITY_COLORS[entry.name as keyof typeof SEVERITY_COLORS] || "#94a3b8"} 
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend layout="horizontal" align="center" verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Charts Row 2: Category Bar chart */}
      <div className="glass-card rounded-xl p-5 space-y-4 shadow-sm h-[380px] flex flex-col">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 shrink-0">
          <BarChart2 className="h-4.5 w-4.5 text-indigo-500" /> Issue Density Breakdown per Category
        </h3>
        
        <div className="flex-1 w-full min-h-0 text-[11px] font-mono">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryData}>
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip />
              <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]}>
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index % 2 === 0 ? "#6366f1" : "#10b981"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
