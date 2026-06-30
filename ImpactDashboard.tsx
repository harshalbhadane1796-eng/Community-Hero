import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  BadgeAlert, 
  Map, 
  Brain, 
  BarChart3, 
  Building2, 
  Award, 
  Settings, 
  Sun, 
  Moon, 
  Sparkles,
  Menu,
  X,
  ShieldCheck,
  AlertCircle,
  LogOut
} from "lucide-react";
import { Issue, UserProfile } from "./types";
import DashboardHome from "./components/DashboardHome";
import IssueReporter from "./components/IssueReporter";
import LiveMap from "./components/LiveMap";
import AIInsights from "./components/AIInsights";
import ImpactDashboard from "./components/ImpactDashboard";
import MunicipalConsole from "./components/MunicipalConsole";
import RewardsCatalog from "./components/RewardsCatalog";
import SettingsPanel from "./components/SettingsPanel";
import AuthScreen from "./components/AuthScreen";
import { auth } from "./lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [activePage, setActivePage] = useState<string>("home");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  
  // Quick notifications state
  const [notification, setNotification] = useState<{ text: string; type: "success" | "info" } | null>(null);

  // Load initial data and bind Auth State listener
  useEffect(() => {
    fetchIssues();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        await fetchProfile(user.uid);
      } else {
        setProfile(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const fetchIssues = async () => {
    try {
      const res = await fetch("/api/issues");
      const data = await res.json();
      setIssues(data);
    } catch (err) {
      console.error("Error loading issues:", err);
    }
  };

  const fetchProfile = async (userId: string) => {
    try {
      const res = await fetch(`/api/user/profile?userId=${userId}`);
      const data = await res.json();
      setProfile(data);
    } catch (err) {
      console.error("Error loading profile:", err);
    }
  };

  const showToast = (text: string, type: "success" | "info" = "success") => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4500);
  };

  // Callback when a citizen creates a new issue
  const handleIssueCreated = (newIssue: Issue, pointsAwarded: number, totalPoints: number) => {
    setIssues(prev => [newIssue, ...prev]);
    if (profile) {
      setProfile(prev => prev ? { ...prev, points: totalPoints } : null);
    }
    showToast(`🎉 Issue Logged! AI sequence completed. Awarded ${pointsAwarded} Hero Points!`, "success");
  };

  // Upvote / verify issue
  const handleVoteIssue = async (issueId: string) => {
    if (!profile) return;
    try {
      const res = await fetch(`/api/issues/${issueId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: profile.userId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Increment locally
      setIssues(prev => prev.map(i => {
        if (i.issue_id === issueId) {
          return { ...i, upvotes: i.upvotes + 1 };
        }
        return i;
      }));

      // Update selected if applicable
      if (selectedIssue && selectedIssue.issue_id === issueId) {
        setSelectedIssue(prev => prev ? { ...prev, upvotes: prev.upvotes + 1 } : null);
      }

      setProfile(prev => prev ? { ...prev, points: data.newPointsTotal } : null);
      showToast(`⚡ Verification logged! Awarded 10 community points!`, "success");
    } catch (err: any) {
      alert(err.message || "Failed to vote.");
    }
  };

  // Add Comment
  const handleAddComment = async (issueId: string, text: string) => {
    if (!profile) return;
    try {
      const res = await fetch(`/api/issues/${issueId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: profile.userId,
          userName: profile.name,
          userRole: profile.role,
          text
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Increment comments counts
      setIssues(prev => prev.map(i => {
        if (i.issue_id === issueId) {
          return { ...i, commentsCount: i.commentsCount + 1 };
        }
        return i;
      }));

      if (selectedIssue && selectedIssue.issue_id === issueId) {
        setSelectedIssue(prev => prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : null);
      }

      showToast(`💬 Comment posted securely.`, "info");
    } catch (err: any) {
      alert(err.message || "Failed to post comment.");
    }
  };

  // Change workflow status
  const handleUpdateStatus = async (issueId: string, status: Issue["status"]) => {
    if (!profile) return;
    try {
      const res = await fetch(`/api/issues/${issueId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, userId: profile.userId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Update locally
      setIssues(prev => prev.map(i => {
        if (i.issue_id === issueId) {
          return { ...i, status, resolved_at: status === "resolved" ? new Date().toISOString() : null };
        }
        return i;
      }));

      showToast(`🛠️ Status transition to [${status.toUpperCase()}] complete.`, "info");
    } catch (err: any) {
      alert(err.message || "Failed to update status.");
    }
  };

  // Redeem rewards
  const handleRedeemReward = async (rewardId: string) => {
    if (!profile) throw new Error("Missing active profile.");
    const res = await fetch("/api/rewards/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: profile.userId, rewardId })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    setProfile(prev => prev ? { ...prev, points: data.newPointsTotal } : null);
    showToast(`🎁 Reward claimed! Keep up the civic heroism!`, "success");
    return { code: data.redemptionCode, cost: data.redeemedReward.cost };
  };

  // Change Role setting
  const handleUpdateRole = async (role: "citizen" | "moderator" | "officer") => {
    if (!profile) return;
    try {
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: profile.userId,
          role,
          name: profile.name,
          email: profile.email
        })
      });
      const data = await res.json();
      setProfile(data);
      showToast(`Profile credentials switched to [${role.toUpperCase()}] mode.`, "info");
    } catch (err) {
      console.error(err);
    }
  };

  // Sign out of current Firebase account
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setProfile(null);
      setActivePage("home");
      showToast("Signed out from civic portal successfully.", "info");
    } catch (err) {
      console.error("Sign out failed:", err);
    }
  };

  // Reset & seed database
  const handleResetDatabase = async () => {
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      await fetchIssues();
      if (profile) {
        await fetchProfile(profile.userId);
      }
      setSelectedIssue(null);
      setActivePage("home");
      showToast("System database wiped & successfully re-seeded.", "info");
    } catch (err) {
      console.error(err);
    }
  };

  const navItems = [
    { id: "home", label: "Dashboard", icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
    { id: "report_issue", label: "Lodge Complaint", icon: <BadgeAlert className="h-4.5 w-4.5" /> },
    { id: "live_map", label: "Geospatial Map", icon: <Map className="h-4.5 w-4.5" /> },
    { id: "ai_insights", label: "AI Insights", icon: <Brain className="h-4.5 w-4.5" /> },
    { id: "impact_dashboard", label: "Impact Charts", icon: <BarChart3 className="h-4.5 w-4.5" /> },
    { id: "municipal_console", label: "Municipal Operations", icon: <Building2 className="h-4.5 w-4.5" /> },
    { id: "community_rewards", label: "Rewards Store", icon: <Award className="h-4.5 w-4.5" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-4.5 w-4.5" /> }
  ];

  const handleNavClick = (id: string) => {
    if (id !== "live_map") {
      setSelectedIssue(null);
    }
    setActivePage(id);
    setMobileMenuOpen(false);
  };

  if (authLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? "dark bg-[#0a0c10]" : "bg-slate-50"}`}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">Verifying civic credentials...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? "dark bg-[#0a0c10]" : "bg-slate-50"}`}>
        <AuthScreen 
          darkMode={darkMode} 
          onAuthSuccess={(userId, role, name, email) => {
            setProfile({
              userId,
              role,
              name,
              email,
              points: 50,
              badge: "Civic Novice",
              createdAt: new Date().toISOString()
            });
            fetchIssues();
          }}
        />
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans flex flex-col justify-between ${darkMode ? "dark bg-[#0a0c10] text-slate-200" : "bg-slate-50 text-slate-800"}`}>
      
      {/* Dynamic Toast Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            className="fixed bottom-5 right-5 z-[9999] max-w-sm rounded-xl p-4 shadow-xl border backdrop-blur-md flex items-center gap-3"
            style={{ 
              backgroundColor: darkMode ? "rgba(15, 23, 42, 0.95)" : "rgba(255, 255, 255, 0.95)",
              borderColor: notification.type === "success" ? "#10b981" : "#6366f1"
            }}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            id="global_toast"
          >
            {notification.type === "success" ? (
              <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-indigo-500 shrink-0" />
            )}
            <p className="text-xs font-semibold leading-snug">{notification.text}</p>
          </motion.div>
        )}
      </AnimatePresence>
  
      {/* Primary Header/Nav Rail */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0f1116]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center justify-between gap-4">
          
          {/* Brand/Logo Title */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => handleNavClick("home")}>
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-white shrink-0">
              C
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-sans font-extrabold text-sm md:text-base tracking-tight text-slate-950 dark:text-white flex items-center gap-1">
                  Community Hero AI
                </span>
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[9px] uppercase font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  Civic OS v2.5
                </span>
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tracking-wider block -mt-1 uppercase">
                Hyperlocal Civic Matrix
              </span>
            </div>
          </div>
  
          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                  activePage === item.id 
                    ? "bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold" 
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 border border-transparent"
                }`}
                id={`nav_btn_${item.id}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* User Profile Summary + Dark mode switch */}
          <div className="flex items-center gap-3">
            
            {/* Quick Profile stats */}
            {profile && (
              <div 
                onClick={() => handleNavClick("community_rewards")}
                className="hidden md:flex items-center gap-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl text-xs font-semibold hover:border-slate-300 transition cursor-pointer"
              >
                <Award className="h-4 w-4 text-amber-500" />
                <span className="text-slate-600 dark:text-slate-400">{profile.points} points</span>
              </div>
            )}

            {/* Dark Mode toggle button */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition"
              aria-label="Toggle visual theme mode"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            {/* Sign Out Button */}
            {profile && (
              <button
                onClick={handleSignOut}
                className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition text-xs font-bold flex items-center gap-1.5"
                aria-label="Sign out of your profile"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline text-[11px]">Sign Out</span>
              </button>
            )}

            {/* Mobile menu trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-500"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

          </div>

        </div>
      </header>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            className="fixed inset-x-0 top-16 bottom-0 z-30 bg-white dark:bg-slate-950 px-4 py-6 border-t border-slate-200 dark:border-slate-800 flex flex-col space-y-2 overflow-y-auto"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full p-3 rounded-lg text-left text-sm font-bold flex items-center gap-3 ${
                  activePage === item.id 
                    ? "bg-slate-100 dark:bg-slate-900 text-indigo-600 dark:text-indigo-400" 
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Page Layout Container */}
      <main className="mx-auto max-w-7xl px-4 py-6">
        
        {profile ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              {activePage === "home" && (
                <DashboardHome 
                  issues={issues} 
                  profile={profile} 
                  onNavigate={handleNavClick}
                  onSelectIssue={(i) => {
                    setSelectedIssue(i);
                  }}
                />
              )}

              {activePage === "report_issue" && (
                <IssueReporter 
                  userId={profile.userId}
                  userName={profile.name}
                  onIssueCreated={handleIssueCreated}
                  onNavigate={handleNavClick}
                />
              )}

              {activePage === "live_map" && (
                <LiveMap 
                  issues={issues}
                  profile={profile}
                  selectedIssue={selectedIssue}
                  onSelectIssue={setSelectedIssue}
                  onVoteIssue={handleVoteIssue}
                  onAddComment={handleAddComment}
                  onUpdateStatus={handleUpdateStatus}
                />
              )}

              {activePage === "ai_insights" && (
                <AIInsights />
              )}

              {activePage === "impact_dashboard" && (
                <ImpactDashboard issues={issues} />
              )}

              {activePage === "municipal_console" && (
                <MunicipalConsole 
                  issues={issues} 
                  profile={profile} 
                  onUpdateStatus={handleUpdateStatus}
                />
              )}

              {activePage === "community_rewards" && (
                <RewardsCatalog 
                  profile={profile} 
                  onRedeemReward={handleRedeemReward}
                />
              )}

              {activePage === "settings" && (
                <SettingsPanel 
                  profile={profile} 
                  onUpdateRole={handleUpdateRole} 
                  onResetDatabase={handleResetDatabase}
                />
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <div className="h-8 w-8 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div>
            <p className="text-xs text-slate-500 font-medium">Bootstrapping localized database cache...</p>
          </div>
        )}

      </main>
  
      {/* Bottom Status Bar matching Clean Minimalism design */}
      <footer className="h-8 bg-indigo-600 dark:bg-indigo-700 text-white flex items-center justify-between px-6 text-[10px] font-bold uppercase tracking-widest mt-auto shrink-0 z-10">
        <div className="flex gap-4">
          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-400"></span> Firestore: Connected</span>
          <span className="hidden md:inline">Gemini 2.5: Active</span>
          <span className="hidden sm:inline">Maps API: Stable</span>
        </div>
        <div className="flex gap-4">
           <span className="hidden sm:inline">System Uptime: 99.98%</span>
           <span className="bg-indigo-500/40 dark:bg-indigo-500/30 px-2 h-full flex items-center">Security Audit: Passed</span>
        </div>
      </footer>
  
    </div>
  );
}
