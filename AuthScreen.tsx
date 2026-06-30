export interface VisionAnalysisResult {
  detected_category: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  evidence: string[];
  confidence_score: number;
}

export interface PriorityAnalysisResult {
  priority_score: number;
  criticality_level: "Low" | "Medium" | "High" | "Critical";
  recommended_response_time: string;
  rationale: string;
}

export interface ResolutionPlanResult {
  suggested_department: string;
  required_resources: string[];
  estimated_repair_effort_hours: number;
  estimated_cost_usd: number;
  resolution_checklist: string[];
  action_recommendations: string;
}

export interface Issue {
  issue_id: string;
  title: string;
  description: string;
  category: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  priority_score: number;
  latitude: number;
  longitude: number;
  image_url: string;
  status: "submitted" | "verified" | "assigned" | "in_progress" | "resolved";
  created_at: string;
  resolved_at: string | null;
  citizen_id: string;
  citizen_name: string;
  upvotes: number;
  commentsCount: number;
  agentAnalysis?: {
    vision?: VisionAnalysisResult;
    priority?: PriorityAnalysisResult;
    resolution?: ResolutionPlanResult;
  };
}

export interface Comment {
  commentId: string;
  issueId: string;
  userId: string;
  userName: string;
  userRole: "citizen" | "moderator" | "officer";
  text: string;
  createdAt: string;
}

export interface Verification {
  verificationId: string;
  issueId: string;
  userId: string;
  type: "upvote" | "confirm_exists" | "dispute";
  createdAt: string;
}

export interface Reward {
  rewardId: string;
  title: string;
  cost: number;
  description: string;
  category: string;
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  role: "citizen" | "moderator" | "officer";
  points: number;
  badge: string;
  createdAt: string;
}

export interface PredictiveHotspot {
  latitude: number;
  longitude: number;
  category: string;
  risk_score: number;
  trend: "improving" | "stable" | "deteriorating";
  description: string;
}

export interface CivicHealthReport {
  weekly_summary: string;
  civic_health_score: number;
  area_wise_health: { area: string; score: number; reportsCount: number }[];
  community_impact_statement: string;
}
