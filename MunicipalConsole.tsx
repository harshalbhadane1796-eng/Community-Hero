import React from "react";
import { 
  ShieldAlert, 
  CheckCircle, 
  AlertTriangle, 
  Activity, 
  TrendingUp, 
  Clock, 
  MapPin, 
  ArrowRight,
  Sparkles,
  Users
} from "lucide-react";
import { Issue, UserProfile } from "../types";
import { motion } from "motion/react";

interface DashboardHomeProps {
  issues: Issue[];
  profile: UserProfile;
  onNavigate: (page: string) => void;
  onSelectIssue: (issue: Issue) => void;
}

export default function DashboardHome({ issues, profile, onNavigate, onSelectIssue }: DashboardHomeProps) {
  // Compute key stats
  const totalReports = issues.length;
  const resolved = issues.filter(i => i.status === "resolved").length;
  const resolutionRate = totalReports > 0 ? Math.round((resolved / totalReports) * 100) : 100;
  const activeCount = issues.filter(i => i.status !== "resolved").length;
  const criticalCount = issues.filter(i => i.severity === "Critical" && i.status !== "resolved").length;

  // Stagger animation container
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100 } }
  };

  // Get top 3 urgent active issues (sorted by priority score)
  const urgentIssues = [...issues]
    .filter(i => i.status !== "resolved")
    .sort((a, b) => b.priority_score - a.priority_score)
    .slice(0, 3);

  return (
    <motion.div 
      className="space-y-6"
      initial="hidden"
      animate="show"
      variants={containerVariants}
    >
      {/* Platform Welcome Header Banner */}
      <motion.div 
        variants={itemVariants}
        className="relative overflow-hidden rounded-2xl bg-slate-900 dark:bg-[#0f1116] border border-slate-200 dark:border-slate-800 p-6 md:p-8 text-slate-800 dark:text-slate-200"
        id="welcome_banner"
      >
        <div className="absolute right-0 top-0 -mr-16 -mt-16 h-64 w-64 rounded-full bg-indigo-600/10 blur-3xl"></div>
        <div className="absolute left-1/3 bottom-0 -mb-16 h-48 w-48 rounded-full bg-emerald-500/5 blur-3xl"></div>
        
        <div className="relative max-w-2xl space-y-3 z-10">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 dark:bg-indigo-500/20 px-3 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-200 border border-indigo-400/20">
            <Sparkles className="h-3 w-3" /> Hyperlocal Autonomous Civic Resolution
          </div>
          <h1 className="font-sans text-3xl font-bold tracking-tight md:text-4xl text-slate-950 dark:text-white">
            Empowering Hyperlocal Civic Resilience
          </h1>
          <p className="font-sans text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Welcome, <span className="font-semibold text-slate-900 dark:text-white">{profile.name}</span>. You are logged in as a 
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold uppercase ml-1">[{profile.role}]</span>. Together with our sequence of 6 specialized AI agents, we validate, prioritize, and coordinate immediate responses to reported municipal challenges.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate("report_issue")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-md hover:bg-emerald-400 active:scale-95 transition"
              id="report_civic_issue_btn"
            >
              Report Local Issue <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onNavigate("live_map")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 border border-slate-700 hover:bg-slate-700 active:scale-95 transition"
              id="explore_live_map_btn"
            >
              Live Community Map
            </button>
          </div>
        </div>
      </motion.div>

      {/* Core Operational Real-Time Metrics */}
      <motion.div 
        variants={itemVariants}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        id="stats_dashboard"
      >
        {/* Metric 1 */}
        <div className="glass-card rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-32">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 font-sans">Total Reports</span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white font-mono tracking-tight">{totalReports}</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Hyperlocal complaints</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="glass-card rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-32">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 font-sans">Resolution Rate</span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="h-4 w-4" />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white font-mono tracking-tight">{resolutionRate}%</h2>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-3 w-3" /> Active closures
            </div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="glass-card rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-32">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 font-sans">Active Queue</span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white font-mono tracking-tight">{activeCount}</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Tickets in resolution</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="glass-card rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-between h-32">
          <div className="flex justify-between items-start">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 font-sans">Critical Emergencies</span>
            <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="h-4 w-4" />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white font-mono tracking-tight">{criticalCount}</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Requires instant dispatch</span>
          </div>
        </div>
      </motion.div>

      {/* Main Grid: Urgent Issues and Hero Standing */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left/Middle: Urgent AI-Prioritized Issues */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" /> Agent-Prioritized Critical Queue
            </h3>
            <button 
              onClick={() => onNavigate("live_map")}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 flex items-center gap-1"
            >
              See all active <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="space-y-4">
            {urgentIssues.length === 0 ? (
              <div className="glass-card rounded-xl p-8 text-center text-slate-500">
                <CheckCircle className="mx-auto h-12 w-12 text-emerald-400 mb-3" />
                <p className="font-semibold text-slate-700 dark:text-slate-300">Clean Slate!</p>
                <p className="text-xs text-slate-400">No active, unresolved civic issues reported in your metropolitan area.</p>
              </div>
            ) : (
              urgentIssues.map((issue) => {
                const badgeColor = 
                  issue.severity === "Critical" ? "bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-500/20" :
                  issue.severity === "High" ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-500/20" :
                  issue.severity === "Medium" ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-400 border border-indigo-500/20" :
                  "bg-slate-100 text-slate-800 dark:bg-slate-900/40 dark:text-slate-400 border border-slate-700/20";

                return (
                  <div 
                    key={issue.issue_id}
                    onClick={() => {
                      onSelectIssue(issue);
                      onNavigate("live_map");
                    }}
                    className="glass-card rounded-xl p-5 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition cursor-pointer flex flex-col md:flex-row gap-4"
                    id={`urgent_issue_${issue.issue_id}`}
                  >
                    <div className="w-full md:w-36 h-28 rounded-lg overflow-hidden shrink-0 relative bg-slate-100 dark:bg-slate-800">
                      <img 
                        src={issue.image_url} 
                        alt={issue.title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[10px] font-bold font-mono tracking-tight bg-slate-950/80 text-white">
                        Priority: {issue.priority_score}%
                      </div>
                    </div>

                    <div className="flex-1 space-y-2 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-sans tracking-wide ${badgeColor}`}>
                            {issue.severity}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> ({issue.latitude.toFixed(4)}, {issue.longitude.toFixed(4)})
                          </span>
                          <span className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400 font-medium">
                            {issue.category}
                          </span>
                        </div>
                        <h4 className="font-sans font-bold text-base text-slate-900 dark:text-white mt-1.5 hover:text-indigo-600 dark:hover:text-indigo-400 transition">
                          {issue.title}
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-1">
                          {issue.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Reported by: <span className="font-semibold text-slate-700 dark:text-slate-300">{issue.citizen_name}</span></span>
                        <span>{new Date(issue.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Panel: Civic Leaderboard & Badges */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-500" />
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Hero Standing</h3>
          </div>

          <div className="glass-card rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                {profile.name.charAt(0)}
              </div>
              <div>
                <h4 className="font-sans font-bold text-slate-950 dark:text-white text-sm">{profile.name}</h4>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 uppercase">
                    {profile.badge}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-sans block">Hero Points</span>
                <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 font-mono">{profile.points}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-sans block">Rank tier</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block mt-1">
                  {profile.points >= 800 ? "Gold Defender" : profile.points >= 400 ? "Silver Guardian" : "Bronze Initiant"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Leaderboard Standings</h5>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/30">
                  <span className="font-semibold text-slate-800 dark:text-slate-300">1. David Kim (You)</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">850 pts</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded">
                  <span className="text-slate-600 dark:text-slate-400">2. Alex Mercer</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 font-bold">420 pts</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded">
                  <span className="text-slate-600 dark:text-slate-400">3. Marcus Aurelius</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 font-bold">390 pts</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => onNavigate("community_rewards")}
              className="w-full text-center text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 mt-2 block"
            >
              Browse redeemable perks & badges →
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
