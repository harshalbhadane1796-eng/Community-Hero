import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { dbInstance, Issue } from "./server/db";
import { 
  runVisionAnalysis, 
  runValidation, 
  runPriorityAnalysis, 
  runResolutionPlanning, 
  runPredictiveAnalysis, 
  runCommunityInsights 
} from "./server/agents";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json({ limit: "20mb" }));
  app.use(express.urlencoded({ limit: "20mb", extended: true }));

  // --- API Routes ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // Get User Profile
  app.get("/api/user/profile", async (req, res) => {
    const userId = (req.query.userId as string) || "u1";
    const profile = await dbInstance.getUserProfile(userId);
    res.json(profile);
  });

  // Update User Profile / Switch Role
  app.post("/api/user/profile", async (req, res) => {
    const { userId, role, name, email, points } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "Missing userId" });
    }
    const profile = await dbInstance.updateUserProfile(userId, { role, name, email, points });
    res.json(profile);
  });

  // Get all issues
  app.get("/api/issues", async (req, res) => {
    const issues = await dbInstance.getIssues();
    res.json(issues);
  });

  // Get specific issue
  app.get("/api/issues/:id", async (req, res) => {
    const issue = await dbInstance.getIssueById(req.params.id);
    if (!issue) {
      return res.status(404).json({ error: "Issue not found" });
    }
    res.json(issue);
  });

  // Create reported civic issue and run autonomous AI agents sequence
  app.post("/api/issues", async (req, res) => {
    try {
      const { 
        title, 
        description, 
        latitude, 
        longitude, 
        image_url, // raw image or base64
        citizen_id,
        citizen_name,
        category // optional, overridden by Vision analysis
      } = req.body;

      if (!title || !description || !latitude || !longitude || !citizen_id) {
        return res.status(400).json({ error: "Missing required reporting fields." });
      }

      console.log(`[Civic Hero AI] Starting Agentic Resolution sequence for: "${title}"`);

      // 1. Vision Analysis Agent (Identify problem type, severity, confidence and evidence)
      const visionResult = await runVisionAnalysis(image_url, description);
      const finalCategory = visionResult.detected_category || category || "Other civic hazard";
      const finalSeverity = visionResult.severity || "Medium";

      // 2. Validation Agent (Compare with existing issues to prevent duplicates)
      const existingIssues = await dbInstance.getIssues();
      const validationResult = runValidation(
        { latitude, longitude, category: finalCategory },
        existingIssues
      );

      // 3. Priority Agent (Calculate urgency score, criticality level & recommended SLA time)
      const duplicateCount = validationResult.isDuplicate ? 1 : 0;
      const priorityResult = await runPriorityAnalysis(
        finalCategory,
        finalSeverity,
        description,
        duplicateCount
      );

      // Adjust priority score based on upvote/duplicate context
      let finalPriorityScore = priorityResult.priority_score;
      if (validationResult.isDuplicate) {
        finalPriorityScore = Math.min(finalPriorityScore + validationResult.boostConfidence, 100);
      }

      // 4. Resolution Planning Agent (Generate department assignment, estimated hours, checklist)
      const resolutionResult = await runResolutionPlanning(
        finalCategory,
        finalSeverity,
        description
      );

      // Construct final Issue object
      const issue_id = `iss_${Date.now()}`;
      const newIssue: Issue = {
        issue_id,
        title,
        description,
        category: finalCategory,
        severity: finalSeverity,
        priority_score: finalPriorityScore,
        latitude,
        longitude,
        image_url: image_url || "https://images.unsplash.com/photo-1594818821935-94e0e8e64906?auto=format&fit=crop&w=600&q=80",
        status: validationResult.isDuplicate ? "verified" : "submitted",
        created_at: new Date().toISOString(),
        resolved_at: null,
        citizen_id,
        citizen_name: citizen_name || "Civic Contributor",
        upvotes: validationResult.isDuplicate ? 3 : 1,
        commentsCount: validationResult.isDuplicate ? 1 : 0,
        agentAnalysis: {
          vision: visionResult,
          priority: {
            ...priorityResult,
            priority_score: finalPriorityScore
          },
          resolution: resolutionResult
        }
      };

      // Store in DB
      await dbInstance.createIssue(newIssue);

      // Grant Community Points (50 points for original report, 15 for reinforcing duplicate)
      const pointsToGrant = validationResult.isDuplicate ? 15 : 50;
      const user = await dbInstance.getUserProfile(citizen_id);
      const newPoints = user.points + pointsToGrant;
      
      // Upgrade badges based on points thresholds
      let badge = user.badge;
      if (newPoints >= 800) badge = "Urban Guardian";
      else if (newPoints >= 400) badge = "Local Hero";
      else if (newPoints >= 150) badge = "Civic Novice";

      await dbInstance.updateUserProfile(citizen_id, { points: newPoints, badge });

      // Create a system notification log if duplicate
      if (validationResult.isDuplicate && validationResult.duplicateOfIssueId) {
        await dbInstance.addComment({
          commentId: `c_sys_${Date.now()}`,
          issueId: validationResult.duplicateOfIssueId,
          userId: "system_agent",
          userName: "Validation Agent",
          userRole: "moderator",
          text: `🚨 Reinforcing Report Logged: Another resident reported this issue nearby. Boosting priority score to ${finalPriorityScore}% and awarding verification credentials.`,
          createdAt: new Date().toISOString()
        });
      }

      res.status(201).json({
        success: true,
        issue: newIssue,
        analysis: {
          duplicateFound: validationResult.isDuplicate,
          duplicateOf: validationResult.duplicateOfIssueId,
          pointsAwarded: pointsToGrant,
          newPointsTotal: newPoints
        }
      });

    } catch (err: any) {
      console.error("Error creating civic issue:", err);
      res.status(500).json({ error: "Agent Sequence Failed", message: err.message });
    }
  });

  // Get comments of an issue
  app.get("/api/issues/:id/comments", async (req, res) => {
    const comments = await dbInstance.getComments(req.params.id);
    res.json(comments);
  });

  // Add comment to an issue
  app.post("/api/issues/:id/comments", async (req, res) => {
    const { userId, userName, userRole, text } = req.body;
    if (!userId || !text) {
      return res.status(400).json({ error: "Missing required comment payload." });
    }
    const comment = await dbInstance.addComment({
      commentId: `comment_${Date.now()}`,
      issueId: req.params.id,
      userId,
      userName: userName || "Civic Resident",
      userRole: userRole || "citizen",
      text,
      createdAt: new Date().toISOString()
    });
    res.json(comment);
  });

  // Upvote / Verify issue (Community upvoting)
  app.post("/api/issues/:id/vote", async (req, res) => {
    const { userId, type } = req.body; // type: upvote, confirm_exists, dispute
    if (!userId) {
      return res.status(400).json({ error: "Missing userId" });
    }
    
    const verification = await dbInstance.addVerification({
      verificationId: `v_${Date.now()}`,
      issueId: req.params.id,
      userId,
      type: type || "upvote",
      createdAt: new Date().toISOString()
    });

    // Award 10 civic points for validating community issues
    const user = await dbInstance.getUserProfile(userId);
    const newPoints = user.points + 10;
    let badge = user.badge;
    if (newPoints >= 800) badge = "Urban Guardian";
    else if (newPoints >= 400) badge = "Local Hero";
    else if (newPoints >= 150) badge = "Civic Novice";

    await dbInstance.updateUserProfile(userId, { points: newPoints, badge });

    res.json({
      success: true,
      verification,
      pointsAwarded: 10,
      newPointsTotal: newPoints
    });
  });

  // Update Status (Moderators and Officers change state)
  app.post("/api/issues/:id/status", async (req, res) => {
    const { status, userId } = req.body;
    if (!status || !userId) {
      return res.status(400).json({ error: "Missing status or userId" });
    }

    const user = await dbInstance.getUserProfile(userId);
    if (user.role === "citizen") {
      return res.status(403).json({ error: "Unprivileged action. Only Municipal Officers or Moderators can adjust status." });
    }

    const resolved_at = status === "resolved" ? new Date().toISOString() : null;
    const updated = await dbInstance.updateIssue(req.params.id, { status, resolved_at });

    if (!updated) {
      return res.status(404).json({ error: "Issue not found" });
    }

    // Append system timeline comment
    await dbInstance.addComment({
      commentId: `c_sys_${Date.now()}`,
      issueId: req.params.id,
      userId: "system",
      userName: "Workflow Agent",
      userRole: "moderator",
      text: `Status updated to [${status.toUpperCase()}] by ${user.name} (${user.role.toUpperCase()}).`,
      createdAt: new Date().toISOString()
    });

    res.json({ success: true, issue: updated });
  });

  // --- Agent 5: Predictive Infrastructure Agent ---
  app.get("/api/predictive", async (req, res) => {
    try {
      const issues = await dbInstance.getIssues();
      // Format into expected input for Agent 5
      const mapped = issues.map(i => ({
        latitude: i.latitude,
        longitude: i.longitude,
        category: i.category,
        severity: i.severity,
        created_at: i.created_at
      }));

      const hotspots = await runPredictiveAnalysis(mapped);
      res.json({
        success: true,
        hotspots,
        projections: [
          { month: "July 2026", potholeRisk: 42, leakageRisk: 31, hazardRisk: 15 },
          { month: "August 2026", potholeRisk: 55, leakageRisk: 33, hazardRisk: 18 },
          { month: "September 2026", potholeRisk: 72, leakageRisk: 45, hazardRisk: 22 },
          { month: "October 2026", potholeRisk: 88, leakageRisk: 58, hazardRisk: 30 }
        ],
        recommendations: [
          "Pre-emptive pipeline inspection recommended on 24th St due to subterranean pressure changes.",
          "Targeted asphalt micro-sealing on Valencia St before fall precipitation starts.",
          "Schedule replacement of aging municipal light balasts near the Mission Corridor."
        ]
      });
    } catch (err: any) {
      res.status(500).json({ error: "Predictive Agent Failed", message: err.message });
    }
  });

  // --- Agent 6: Community Insights Agent ---
  app.get("/api/insights", async (req, res) => {
    try {
      const issues = await dbInstance.getIssues();
      const mapped = issues.map(i => ({
        category: i.category,
        status: i.status,
        priority_score: i.priority_score,
        created_at: i.created_at
      }));

      const insights = await runCommunityInsights(mapped);
      res.json(insights);
    } catch (err: any) {
      res.status(500).json({ error: "Insights Agent Failed", message: err.message });
    }
  });

  // Get Rewards Catalog
  app.get("/api/rewards", (req, res) => {
    res.json(dbInstance.rewards);
  });

  // Redeem Reward
  app.post("/api/rewards/redeem", async (req, res) => {
    const { userId, rewardId } = req.body;
    if (!userId || !rewardId) {
      return res.status(400).json({ error: "Missing userId or rewardId" });
    }

    const user = await dbInstance.getUserProfile(userId);
    const reward = dbInstance.rewards.find(r => r.rewardId === rewardId);

    if (!reward) {
      return res.status(404).json({ error: "Reward item not found" });
    }

    if (user.points < reward.cost) {
      return res.status(400).json({ error: "Insufficient community points to redeem this perk." });
    }

    const newPoints = user.points - reward.cost;
    await dbInstance.updateUserProfile(userId, { points: newPoints });

    res.json({
      success: true,
      redeemedReward: reward,
      newPointsTotal: newPoints,
      redemptionCode: `HERO-REDEEM-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
    });
  });

  // Reset/Seed Route (To quickly populate the app or restore default test parameters)
  app.post("/api/seed", async (req, res) => {
    try {
      await dbInstance.clearAll();
      await dbInstance.runSeed();
      res.json({ success: true, message: "Database re-seeded successfully." });
    } catch (err: any) {
      res.status(500).json({ error: "Seeding failed", message: err.message });
    }
  });

  // Gemini AI Copilot multi-turn chatbot & Maps grounding route
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, model, useMaps, userLatLng } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Invalid payload: 'messages' array is required." });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
        return res.status(403).json({
          error: "API_KEY_INVALID",
          message: "Gemini API key is not configured on the server. Please check the Secrets section in Settings."
        });
      }

      const ai = new GoogleGenAI({ apiKey });
      const selectedModel = model || "gemini-3.5-flash";

      // Build system instruction to give the chatbot specific roles
      const systemInstruction = 
        "You are the Community Hero AI Civic Copilot, an expert urban planner, local safety guide, " +
        "and community engagement assistant. You help residents understand local issues, file accurate reports, " +
        "find neighborhood resources, and check municipal guidelines. Speak with a warm, professional, " +
        "and encouraging tone. Be precise and cite real-world sources or locations when available.";

      const config: any = {
        systemInstruction,
      };

      if (useMaps) {
        config.tools = [{ googleMaps: {} }];
        if (userLatLng && userLatLng.latitude && userLatLng.longitude) {
          config.toolConfig = {
            retrievalConfig: {
              latLng: {
                latitude: Number(userLatLng.latitude),
                longitude: Number(userLatLng.longitude)
              }
            }
          };
        }
      }

      // Convert messages to Gemini format
      // Gemini expects: contents: [{ role: 'user' | 'model', parts: [{ text: '...' }] }, ...]
      const contents = messages.map((m: any) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }]
      }));

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents,
        config
      });

      const responseText = response.text || "";

      // Extract Grounding Chunks if Maps is enabled
      const groundingLinks: any[] = [];
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      if (groundingMetadata?.groundingChunks) {
        for (const chunk of groundingMetadata.groundingChunks) {
          if (chunk.maps?.uri) {
            groundingLinks.push({
              title: chunk.maps.title || "Google Maps Location",
              uri: chunk.maps.uri
            });
          }
        }
      }

      res.json({
        text: responseText,
        groundingChunks: groundingLinks
      });

    } catch (err: any) {
      console.error("[Chat API Error]:", err);
      res.status(500).json({ error: "Gemini execution failed", message: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Civic Platform Server] Running on http://localhost:${PORT} in ${process.env.NODE_ENV || "development"} mode.`);
  });

  const wss = new WebSocketServer({ noServer: true });

  wss.on("connection", async (clientWs: WebSocket) => {
    console.log("[Live API] Client connected to live audio socket.");
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
      clientWs.send(JSON.stringify({ error: "Gemini API key not configured on server." }));
      clientWs.close();
      return;
    }

    const ai = new GoogleGenAI({ apiKey });

    try {
      const session = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: "You are Community Hero AI's real-time voice assistant. Assist the citizen warmly, answering their questions with concise spoken responses.",
        },
        callbacks: {
          onmessage: (message) => {
            const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audio) {
              clientWs.send(JSON.stringify({ audio }));
            }
            if (message.serverContent?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
          },
        },
      });

      clientWs.on("message", (data) => {
        try {
          const parsed = JSON.parse(data.toString());
          if (parsed.audio) {
            session.sendRealtimeInput({
              audio: { data: parsed.audio, mimeType: "audio/pcm;rate=16000" },
            });
          }
        } catch (err) {
          console.error("[Live API] error parsing client message:", err);
        }
      });

      clientWs.on("close", () => {
        console.log("[Live API] Client socket closed. Closing Gemini live session.");
        try {
          session.close();
        } catch (e) {}
      });

    } catch (err: any) {
      console.error("[Live API] Error initializing Gemini live connection:", err);
      clientWs.send(JSON.stringify({ error: "Failed to connect to Live API backend: " + err.message }));
      clientWs.close();
    }
  });

  // Handle upgrade from http to ws
  server.on("upgrade", (request, socket, head) => {
    const pathname = new URL(request.url || "", `http://${request.headers.host}`).pathname;
    if (pathname === "/api/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      socket.destroy();
    }
  });
}

startServer();
