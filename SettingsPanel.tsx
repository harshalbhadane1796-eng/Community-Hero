import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { 
  Filter, 
  MapPin, 
  AlertTriangle, 
  CheckCircle2, 
  Sparkles, 
  ShieldCheck, 
  Clock, 
  ArrowRight,
  ThumbsUp,
  MessageSquare,
  Wrench,
  ChevronRight,
  RefreshCw,
  Send,
  Loader2
} from "lucide-react";
import { Issue, Comment, UserProfile } from "../types";
import { motion, AnimatePresence } from "motion/react";

// Inline helper to dynamic center the map when an issue is selected
function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
}

interface LiveMapProps {
  issues: Issue[];
  profile: UserProfile;
  selectedIssue: Issue | null;
  onSelectIssue: (issue: Issue | null) => void;
  onVoteIssue: (issueId: string) => Promise<void>;
  onAddComment: (issueId: string, text: string) => Promise<void>;
  onUpdateStatus: (issueId: string, status: Issue["status"]) => Promise<void>;
}

export default function LiveMap({
  issues,
  profile,
  selectedIssue,
  onSelectIssue,
  onVoteIssue,
  onAddComment,
  onUpdateStatus
}: LiveMapProps) {
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  
  const [activeTab, setActiveTab] = useState<"overview" | "ai_agents" | "comments">("overview");
  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isVoting, setIsVoting] = useState(false);

  // Fetch comments of selected issue
  useEffect(() => {
    if (!selectedIssue) return;
    setLoadingComments(true);
    fetch(`/api/issues/${selectedIssue.issue_id}/comments`)
      .then(res => res.json())
      .then(data => {
        setComments(data);
        setLoadingComments(false);
      })
      .catch(err => {
        console.error(err);
        setLoadingComments(false);
      });
  }, [selectedIssue]);

  // Leaflet marker color mapper
  const getMarkerColor = (severity: string) => {
    switch (severity) {
      case "Critical": return "#ef4444"; // Red
      case "High": return "#f59e0b"; // Orange/Amber
      case "Medium": return "#3b82f6"; // Blue
      default: return "#10b981"; // Emerald
    }
  };

  const createCustomIcon = (severity: string, isSelected: boolean) => {
    const color = getMarkerColor(severity);
    const size = isSelected ? 24 : 16;
    const shadow = isSelected ? "box-shadow: 0 0 12px rgba(99,102,241,0.8);" : "";
    return L.divIcon({
      html: `<div style="background-color: ${color}; width: ${size}px; height: ${size}px; border-radius: 50%; border: 2.5px solid white; cursor: pointer; transition: all 0.2s; ${shadow}"></div>`,
      className: "custom-leaflet-marker",
      iconSize: [size, size],
      iconAnchor: [size/2, size/2]
    });
  };

  // Filter issues
  const filteredIssues = issues.filter(issue => {
    const matchCat = categoryFilter === "All" || issue.category === categoryFilter;
    const matchSev = severityFilter === "All" || issue.severity === severityFilter;
    const matchStat = statusFilter === "All" || issue.status === statusFilter;
    return matchCat && matchSev && matchStat;
  });

  const categories = ["All", ...Array.from(new Set(issues.map(i => i.category)))];
  const severities = ["All", "Low", "Medium", "High", "Critical"];
  const statuses = ["All", "submitted", "verified", "assigned", "in_progress", "resolved"];

  const handleVote = async () => {
    if (!selectedIssue) return;
    setIsVoting(true);
    try {
      await onVoteIssue(selectedIssue.issue_id);
    } finally {
      setIsVoting(false);
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue || !commentText.trim()) return;
    setIsSubmittingComment(true);
    try {
      await onAddComment(selectedIssue.issue_id, commentText);
      // Re-fetch comments
      const res = await fetch(`/api/issues/${selectedIssue.issue_id}/comments`);
      const data = await res.json();
      setComments(data);
      setCommentText("");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-140px)]" id="live_map_panel">
      
      {/* LEFT PANEL: Filters + Issue Listing OR Detailed Issue Drawer */}
      <div className="lg:col-span-5 flex flex-col h-full overflow-hidden space-y-4">
        
        <AnimatePresence mode="wait">
          {!selectedIssue ? (
            /* LISTING & FILTERS VIEW */
            <motion.div 
              key="listing"
              className="flex flex-col h-full space-y-4 overflow-hidden"
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
            >
              <div className="glass-card rounded-xl p-4 space-y-3 shrink-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 font-mono">
                  <Filter className="h-3.5 w-3.5" /> Filtering System
                </div>
                
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Category</label>
                    <select 
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-2 py-1.5 focus:outline-none"
                    >
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Severity</label>
                    <select 
                      value={severityFilter}
                      onChange={(e) => setSeverityFilter(e.target.value)}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-2 py-1.5 focus:outline-none"
                    >
                      {severities.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Workflow</label>
                    <select 
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-2 py-1.5 focus:outline-none"
                    >
                      {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {filteredIssues.length === 0 ? (
                  <div className="glass-card rounded-xl p-8 text-center text-slate-400">
                    <p className="font-semibold text-slate-700 dark:text-slate-300">No reports found</p>
                    <p className="text-xs mt-1">Adjust filters or report a new issue to register data points.</p>
                  </div>
                ) : (
                  filteredIssues.map((issue) => {
                    const borderC = 
                      issue.severity === "Critical" ? "border-l-4 border-l-rose-500" :
                      issue.severity === "High" ? "border-l-4 border-l-amber-500" :
                      issue.severity === "Medium" ? "border-l-4 border-l-indigo-500" :
                      "border-l-4 border-l-slate-400";

                    return (
                      <div
                        key={issue.issue_id}
                        onClick={() => onSelectIssue(issue)}
                        className={`glass-card rounded-xl p-4 cursor-pointer hover:shadow hover:border-slate-300 dark:hover:border-slate-700 transition flex items-start gap-3 ${borderC}`}
                        id={`map_list_item_${issue.issue_id}`}
                      >
                        <img 
                          src={issue.image_url} 
                          alt={issue.title} 
                          className="w-16 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 uppercase font-mono">{issue.category}</span>
                            <span className="text-[10px] text-slate-400">{new Date(issue.created_at).toLocaleDateString()}</span>
                          </div>
                          <h4 className="font-sans font-bold text-slate-900 dark:text-white text-sm truncate">{issue.title}</h4>
                          <p className="text-xs text-slate-500 truncate">{issue.description}</p>
                          <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400">
                            <span className="font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 uppercase text-[9px]">
                              {issue.status}
                            </span>
                            <span className="flex items-center gap-1">
                              <ThumbsUp className="h-3 w-3" /> {issue.upvotes}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          ) : (
            /* DETAILED ISSUE DRAWER */
            <motion.div 
              key="details"
              className="glass-card rounded-xl p-5 flex flex-col h-full overflow-hidden relative shadow-lg"
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 15 }}
              id="selected_issue_drawer"
            >
              {/* Header block with close */}
              <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div className="min-w-0 pr-2">
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase font-mono">
                    {selectedIssue.category} • Priority {selectedIssue.priority_score}%
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white truncate font-sans mt-0.5">
                    {selectedIssue.title}
                  </h3>
                </div>
                <button 
                  onClick={() => onSelectIssue(null)}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                >
                  Close
                </button>
              </div>

              {/* Tabs selector */}
              <div className="flex border-b border-slate-100 dark:border-slate-800 text-xs text-center shrink-0">
                <button 
                  onClick={() => setActiveTab("overview")}
                  className={`flex-1 py-2 font-semibold ${activeTab === "overview" ? "border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400" : "text-slate-500"}`}
                >
                  Overview
                </button>
                <button 
                  onClick={() => setActiveTab("ai_agents")}
                  className={`flex-1 py-2 font-semibold flex items-center justify-center gap-1 ${activeTab === "ai_agents" ? "border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400" : "text-slate-500"}`}
                >
                  <Sparkles className="h-3 w-3" /> AI Agents
                </button>
                <button 
                  onClick={() => setActiveTab("comments")}
                  className={`flex-1 py-2 font-semibold ${activeTab === "comments" ? "border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400" : "text-slate-500"}`}
                >
                  Discussions ({selectedIssue.commentsCount})
                </button>
              </div>

              {/* Scrollable tab panel content */}
              <div className="flex-1 overflow-y-auto py-4 space-y-4">
                
                {activeTab === "overview" && (
                  <div className="space-y-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <img 
                      src={selectedIssue.image_url} 
                      alt="Evidence" 
                      className="w-full h-44 object-cover rounded-xl shadow-sm bg-slate-100"
                      referrerPolicy="no-referrer"
                    />
                    
                    <div className="flex flex-wrap gap-2 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-medium">
                        ID: {selectedIssue.issue_id}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 uppercase font-bold">
                        {selectedIssue.severity} Severity
                      </span>
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400 uppercase font-bold">
                        {selectedIssue.status}
                      </span>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg border border-slate-100 dark:border-slate-800/80">
                      <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Citizen Statement</p>
                      <p>{selectedIssue.description}</p>
                    </div>

                    {/* Meta info */}
                    <div className="grid grid-cols-2 gap-4 text-[11px] border-t border-slate-100 dark:border-slate-800 pt-3">
                      <div>
                        <span className="text-slate-400 block font-sans">Reported By</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{selectedIssue.citizen_name}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-sans">Timestamp</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{new Date(selectedIssue.created_at).toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Community upvote / action buttons */}
                    <div className="flex gap-2 pt-2 shrink-0 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={handleVote}
                        disabled={isVoting}
                        className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs active:scale-[0.98] transition flex items-center justify-center gap-1.5"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" /> Confirm Issue Exists (+10 pts)
                      </button>
                      
                      {/* Officer quick action state transition */}
                      {profile.role !== "citizen" && (
                        <select 
                          value={selectedIssue.status}
                          onChange={(e) => onUpdateStatus(selectedIssue.issue_id, e.target.value as Issue["status"])}
                          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-semibold focus:outline-none"
                        >
                          <option value="submitted">Workflow: Submitted</option>
                          <option value="verified">Workflow: Verified</option>
                          <option value="assigned">Workflow: Assigned</option>
                          <option value="in_progress">Workflow: In Progress</option>
                          <option value="resolved">Workflow: Resolved</option>
                        </select>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === "ai_agents" && (
                  <div className="space-y-4">
                    {/* Visualizer showing 4 specialized agents */}
                    
                    {/* Agent 1 Vision */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                      <div className="flex items-center justify-between text-[11px] font-bold text-indigo-600 dark:text-indigo-400 font-sans border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1.5">
                        <span className="flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" /> Agent 1: Vision Analysis Agent</span>
                        <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 px-1.5 py-0.5 rounded text-[10px]">Confidence: {selectedIssue.agentAnalysis?.vision?.confidence_score || 85}%</span>
                      </div>
                      <p className="text-[11px] text-slate-500">Auto-extracted evidence and classifications from uploaded photo:</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {selectedIssue.agentAnalysis?.vision?.evidence.map((ev, i) => (
                          <span key={i} className="bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 border border-indigo-100/20 px-2 py-0.5 rounded text-[10px] font-medium">
                            • {ev}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Agent 3 Priority */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[11px] font-bold text-indigo-600 dark:text-indigo-400 font-sans border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1.5">
                        <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Agent 3: SLA Priority Agent</span>
                        <span className="bg-rose-50 dark:bg-rose-950/40 text-rose-600 px-1.5 py-0.5 rounded text-[10px]">SLA SLA: {selectedIssue.agentAnalysis?.priority?.recommended_response_time || "48 Hours"}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 bg-slate-100/50 dark:bg-slate-900/40 p-2 rounded-lg text-center font-mono">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Criticality</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{selectedIssue.agentAnalysis?.priority?.criticality_level || selectedIssue.severity}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Priority Rating</span>
                          <span className="font-bold text-rose-500">{selectedIssue.priority_score}%</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 italic">
                        <strong>Rationale:</strong> {selectedIssue.agentAnalysis?.priority?.rationale || "Urgency derived from proximity, safety codes and traffic load."}
                      </p>
                    </div>

                    {/* Agent 4 Resolution Planner */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-[11px] font-bold text-indigo-600 dark:text-indigo-400 font-sans border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1.5">
                        <span className="flex items-center gap-1"><Wrench className="h-3.5 w-3.5" /> Agent 4: Resolution Planner</span>
                        <span className="text-slate-400 text-[10px]">{selectedIssue.agentAnalysis?.resolution?.suggested_department || "Department of Public Works"}</span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-[11px] leading-tight">
                        <div>
                          <span className="text-slate-400 block font-sans">Labor Cost Estimate</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">${selectedIssue.agentAnalysis?.resolution?.estimated_cost_usd || 180} USD</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-sans">Estimated Labor</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{selectedIssue.agentAnalysis?.resolution?.estimated_repair_effort_hours || 4} hours</span>
                        </div>
                      </div>

                      <div className="space-y-1 pt-1">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">Required Gear & Materials:</span>
                        <div className="flex flex-wrap gap-1">
                          {selectedIssue.agentAnalysis?.resolution?.required_resources.map((res, i) => (
                            <span key={i} className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded text-[9px] font-medium">{res}</span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">Execution Checklist:</span>
                        <div className="space-y-1 text-[11px]">
                          {selectedIssue.agentAnalysis?.resolution?.resolution_checklist.map((step, i) => (
                            <div key={i} className="flex items-start gap-1.5">
                              <span className="text-emerald-500 mt-0.5">✓</span>
                              <span className="text-slate-600 dark:text-slate-400">{step}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                  </div>
                )}

                {activeTab === "comments" && (
                  <div className="space-y-4 flex flex-col h-full">
                    
                    {/* List */}
                    <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px]">
                      {loadingComments ? (
                        <div className="flex items-center justify-center py-8">
                          <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
                        </div>
                      ) : comments.length === 0 ? (
                        <div className="text-center py-8 text-slate-400 text-xs">
                          No conversation yet. Post a comment or update.
                        </div>
                      ) : (
                        comments.map((c) => {
                          const isSystem = c.userId === "system" || c.userId === "system_agent" || c.userId === "Workflow Agent" || c.userId === "Validation Agent";
                          const bg = isSystem ? "bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100/30" : "bg-slate-50 dark:bg-slate-900/60";
                          const titleColor = isSystem ? "text-amber-700 dark:text-amber-400" : "text-slate-900 dark:text-white";

                          return (
                            <div key={c.commentId} className={`p-3 rounded-xl space-y-1 text-xs ${bg}`}>
                              <div className="flex items-center justify-between font-bold">
                                <span className={`${titleColor}`}>{c.userName} <span className="font-medium text-[10px] text-slate-400">[{c.userRole.toUpperCase()}]</span></span>
                                <span className="text-[10px] text-slate-400 font-normal">{new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                              <p className="text-slate-600 dark:text-slate-400 leading-relaxed font-sans">{c.text}</p>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Input form */}
                    <form onSubmit={handleSendComment} className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 shrink-0">
                      <input 
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Add community validation or update..."
                        className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        required
                        disabled={isSubmittingComment}
                      />
                      <button
                        type="submit"
                        disabled={isSubmittingComment}
                        className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shrink-0 active:scale-95 transition"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>

                  </div>
                )}

              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* RIGHT PANEL: The actual Leaflet Map Container */}
      <div className="lg:col-span-7 h-full rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-800 relative bg-slate-50 dark:bg-slate-900" id="geospatial_canvas_container">
        <MapContainer 
          center={[37.7749, -122.4194]} 
          zoom={13} 
          scrollWheelZoom={true}
          style={{ width: "100%", height: "100%" }}
        >
          {/* Tile Layer (Clean modern street overlay) */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />

          {/* Markers */}
          {filteredIssues.map((issue) => (
            <Marker 
              key={issue.issue_id}
              position={[issue.latitude, issue.longitude]}
              icon={createCustomIcon(issue.severity, selectedIssue?.issue_id === issue.issue_id)}
              eventHandlers={{
                click: () => onSelectIssue(issue)
              }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-slate-900">{issue.title}</div>
                  <div className="text-[10px] text-slate-500 font-mono">Category: {issue.category} • Priority: {issue.priority_score}%</div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Move map camera dynamically when an issue is selected */}
          {selectedIssue && (
            <MapController center={[selectedIssue.latitude, selectedIssue.longitude]} />
          )}
        </MapContainer>
        
        {/* Visual Map Overlay Legend */}
        <div className="absolute bottom-4 right-4 z-[999] bg-white/95 dark:bg-slate-950/95 backdrop-blur px-3 py-2 rounded-lg shadow-md border border-slate-200/50 dark:border-slate-800 text-[10px] space-y-1.5 leading-tight">
          <div className="font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1 mb-1">Threat Level</div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444] inline-block"></span>
            <span className="text-slate-600 dark:text-slate-400">Critical Threat</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b] inline-block"></span>
            <span className="text-slate-600 dark:text-slate-400">High Threat</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3b82f6] inline-block"></span>
            <span className="text-slate-600 dark:text-slate-400">Medium Threat</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10b981] inline-block"></span>
            <span className="text-slate-600 dark:text-slate-400">Low Threat</span>
          </div>
        </div>
      </div>

    </div>
  );
}
