import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  Activity, 
  ShieldAlert, 
  TrendingUp, 
  Loader2, 
  Calendar, 
  ShieldCheck, 
  BarChart2, 
  Brain,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  ChevronRight,
  Send,
  Bot,
  User,
  Mic,
  MicOff,
  MapPin,
  Volume2,
  Network
} from "lucide-react";
import { PredictiveHotspot, CivicHealthReport } from "../types";
import { motion, AnimatePresence } from "motion/react";

// Helper functions for PCM and Base64 conversion
function floatTo16BitPCM(input: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(input.length * 2);
  const view = new DataView(buffer);
  let offset = 0;
  for (let i = 0; i < input.length; i++, offset += 2) {
    let s = Math.max(-1, Math.min(1, input[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToFloat32PCM(base64: string): Float32Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const len = bytes.length / 2;
  const output = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    output[i] = view.getInt16(i * 2, true) / 32768;
  }
  return output;
}

export default function AIInsights() {
  // Original diagnostic state
  const [insights, setInsights] = useState<CivicHealthReport | null>(null);
  const [predictive, setPredictive] = useState<{
    hotspots: PredictiveHotspot[];
    projections: { month: string; potholeRisk: number; leakageRisk: number; hazardRisk: number }[];
    recommendations: string[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  // Navigation / Sub-tab state
  const [activeSubTab, setActiveSubTab] = useState<"matrix" | "copilot">("matrix");

  // Chatbot State
  const [chatMessages, setChatMessages] = useState<Array<{
    role: "user" | "assistant";
    text: string;
    groundingChunks?: Array<{ title: string; uri: string }>;
  }>>([
    {
      role: "assistant",
      text: "Hello! I am your AI Civic Copilot. Ask me anything about neighborhood logistics, safety reports, urban guidelines, or maps location inquiries."
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<"gemini-3.5-flash" | "gemini-3.1-pro-preview" | "gemini-3.1-flash-lite">("gemini-3.5-flash");
  const [useMaps, setUseMaps] = useState(true);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  // Voice Mode State
  const [voiceStatus, setVoiceStatus] = useState<"disconnected" | "connecting" | "active" | "error">("disconnected");
  const [voiceError, setVoiceError] = useState("");

  // Refs for voice WebSockets & Audio Contexts
  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll chat thread
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatLoading]);

  // Load diagnostic insights
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch("/api/insights").then(res => res.json()),
      fetch("/api/predictive").then(res => res.json())
    ])
    .then(([insightsData, predictiveData]) => {
      setInsights(insightsData);
      setPredictive(predictiveData);
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, []);

  // Request user geo-location coordinates for Maps Grounding
  useEffect(() => {
    if (useMaps && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (err) => {
          console.warn("Could not retrieve geolocation coordinates for maps grounding context:", err);
        }
      );
    }
  }, [useMaps]);

  // Cleanup voice contexts on unmount
  useEffect(() => {
    return () => {
      stopVoiceSession();
    };
  }, []);

  // Chat message send handler
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMsg = { role: "user" as const, text: inputMessage };
    setChatMessages(prev => [...prev, userMsg]);
    setInputMessage("");
    setChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...chatMessages, userMsg],
          model: selectedModel,
          useMaps: useMaps,
          userLatLng: userLocation
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || "Communication with Gemini failed.");
      }

      setChatMessages(prev => [...prev, {
        role: "assistant",
        text: data.text,
        groundingChunks: data.groundingChunks
      }]);
    } catch (err: any) {
      console.error(err);
      setChatMessages(prev => [...prev, {
        role: "assistant",
        text: `⚠️ API Error: ${err.message || "Failed to process request with server"}`
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Live Voice Real-Time Connection
  const startVoiceSession = async () => {
    setVoiceStatus("connecting");
    setVoiceError("");
    
    try {
      // 1. Get user mic input
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      // 2. Establish connection to WebSocket bridge
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/api/live`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      // 3. Setup client audio pipeline
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      ws.onopen = () => {
        setVoiceStatus("active");
        
        // Pipe mic stream to Websocket
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        source.connect(processor);
        processor.connect(inputCtx.destination);

        processor.onaudioprocess = (e) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const inputData = e.inputBuffer.getChannelData(0);
          const pcmBuffer = floatTo16BitPCM(inputData);
          const base64 = arrayBufferToBase64(pcmBuffer);
          ws.send(JSON.stringify({ audio: base64 }));
        };
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.error) {
            setVoiceError(msg.error);
            stopVoiceSession();
            return;
          }
          if (msg.audio) {
            const float32Data = base64ToFloat32PCM(msg.audio);
            const buffer = outputCtx.createBuffer(1, float32Data.length, 24000);
            buffer.getChannelData(0).set(float32Data);

            const sourceNode = outputCtx.createBufferSource();
            sourceNode.buffer = buffer;
            sourceNode.connect(outputCtx.destination);

            const now = outputCtx.currentTime;
            let startTime = nextStartTimeRef.current;
            if (startTime < now) {
              startTime = now + 0.05;
            }
            sourceNode.start(startTime);
            nextStartTimeRef.current = startTime + buffer.duration;
          }
          if (msg.interrupted) {
            nextStartTimeRef.current = 0;
          }
        } catch (err) {
          console.error("Error decoding server audio chunk:", err);
        }
      };

      ws.onerror = (e) => {
        console.error("WebSocket audio connection failed:", e);
        setVoiceError("WebSocket connection failed to establish.");
        stopVoiceSession();
      };

      ws.onclose = () => {
        setVoiceStatus("disconnected");
      };

    } catch (err: any) {
      console.error("Failed to start voice system:", err);
      setVoiceError(err.message || "Microphone access blocked or network setup failed.");
      setVoiceStatus("error");
    }
  };

  const stopVoiceSession = () => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
      micStreamRef.current = null;
    }

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch (e) {}
      processorRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }

    setVoiceStatus("disconnected");
  };

  // Safe markdown converter for messages
  const formatMarkdown = (text: string) => {
    return text.split("\n").map((line, idx) => {
      let content = line;
      const isBullet = content.trim().startsWith("- ") || content.trim().startsWith("* ");
      if (isBullet) {
        content = content.replace(/^[-*]\s+/, "");
      }
      const parts = content.split(/\*\*(.*?)\*\//g);
      const renderedParts = parts.map((part, partIdx) => {
        if (partIdx % 2 === 1) {
          return <strong key={partIdx} className="font-extrabold text-slate-900 dark:text-white">{part}</strong>;
        }
        return part;
      });

      if (isBullet) {
        return (
          <li key={idx} className="ml-4 list-disc pl-1 text-slate-700 dark:text-slate-300 text-xs my-0.5">
            {renderedParts}
          </li>
        );
      }
      if (line.trim().startsWith("### ")) {
        return <h4 key={idx} className="text-xs font-bold text-slate-900 dark:text-white mt-2 mb-1">{line.replace("### ", "")}</h4>;
      }
      if (line.trim().startsWith("## ")) {
        return <h3 key={idx} className="text-sm font-bold text-slate-900 dark:text-white mt-3 mb-1.5">{line.replace("## ", "")}</h3>;
      }
      return <p key={idx} className="mb-1 leading-relaxed text-slate-700 dark:text-slate-300 text-xs">{renderedParts}</p>;
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
        <div className="text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Querying Agent Intelligence Matrix...</p>
          <p className="text-xs text-slate-400 mt-1">Stitching historical reports, geo-coordinates, and machine vision parameters.</p>
        </div>
      </div>
    );
  }

  const healthScore = insights?.civic_health_score || 72;
  const strokeDashoffset = 314 - (314 * healthScore) / 100;

  return (
    <div className="space-y-6" id="ai_insights_panel">
      
      {/* Page Header and Sub-Tab Nav switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Brain className="h-5 w-5 text-indigo-500" /> Municipal AI Diagnostic Matrix
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Predictive infrastructure analyses, diagnostic executive summaries, and interactive multi-turn AI assistants.
          </p>
        </div>

        {/* Beautiful segmented toggle controls */}
        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0">
          <button
            onClick={() => setActiveSubTab("matrix")}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === "matrix" 
                ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm" 
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Diagnostic Matrix
          </button>
          <button
            onClick={() => setActiveSubTab("copilot")}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === "copilot" 
                ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm" 
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Interactive Copilot
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeSubTab === "matrix" ? (
          <motion.div
            key="matrix"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* LEFT COLUMN: Agent 6 - Civic Health Gauge & Weekly Insight Summary (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Gauge + Core Index */}
              <div className="glass-card rounded-xl p-6 flex flex-col md:flex-row items-center gap-6 shadow-sm">
                
                {/* SVG Radial Index Dial */}
                <div className="relative h-32 w-32 shrink-0">
                  <svg className="h-full w-full transform -rotate-90" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      className="text-slate-100 dark:text-slate-800"
                      strokeWidth="10"
                      stroke="currentColor"
                      fill="transparent"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      className="text-indigo-600"
                      strokeWidth="10"
                      strokeDasharray="314"
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">{healthScore}</span>
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Civic Health</span>
                  </div>
                </div>

                {/* Qualitative Index Description */}
                <div className="space-y-2 flex-1">
                  <div className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase">
                    <ShieldCheck className="h-3 w-3" /> State: {healthScore >= 80 ? "Sustained" : healthScore >= 60 ? "Stable" : "Critical Warning"}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">General Urban Security Rating</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {insights?.community_impact_statement || "Platform metrics indicate structural dispatch times are averaging within recommended parameters, lowering general risk indices across Valencia, Sunset, and central arteries."}
                  </p>
                </div>

              </div>

              {/* District Rankings */}
              <div className="glass-card rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <Activity className="h-4 w-4 text-emerald-500" /> Area-Specific Resilience Ranking
                </h3>

                <div className="space-y-3">
                  {insights?.area_wise_health.map((area, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs p-2 rounded bg-slate-50 dark:bg-slate-900/40">
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-800 dark:text-slate-200">{area.area}</span>
                        <span className="text-[10px] text-slate-400 block">{area.reportsCount} active complaints reported</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-semibold text-slate-500">Health Index</span>
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{area.score}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weekly Summary (Simple rendering) */}
              <div className="glass-card rounded-xl p-6 space-y-4 leading-relaxed">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <Calendar className="h-4 w-4 text-indigo-500" /> Weekly Community Executive Summary
                </h3>
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-3">
                  {insights?.weekly_summary.split("\n").map((line, i) => {
                    if (line.startsWith("- ")) {
                      return (
                        <div key={i} className="flex items-start gap-2 pl-2">
                          <span className="text-indigo-500 mt-0.5">•</span>
                          <span>{line.replace("- ", "")}</span>
                        </div>
                      );
                    }
                    return <p key={i}>{line.replace("### ", "")}</p>;
                  })}
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: Agent 5 - Predictive Deterioration Hotspots & Projections (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Predictive Hotspots */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-500" /> Agent 5: Predicted Deterioration Hotspots
                </h3>

                <div className="space-y-3">
                  {predictive?.hotspots.map((hot, idx) => {
                    const borderC = 
                      hot.risk_score >= 75 ? "border-l-4 border-l-rose-500" :
                      hot.risk_score >= 50 ? "border-l-4 border-l-amber-500" :
                      "border-l-4 border-l-emerald-500";

                    const trendColor = 
                      hot.trend === "deteriorating" ? "text-rose-500 font-bold" :
                      hot.trend === "stable" ? "text-amber-500 font-bold" :
                      "text-emerald-500 font-bold";

                    return (
                      <div key={idx} className={`glass-card rounded-xl p-4 space-y-2 ${borderC}`}>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 uppercase font-mono">{hot.category} Zone</span>
                          <span className="font-bold">Risk Level: <span className="font-mono text-rose-500">{hot.risk_score}%</span></span>
                        </div>
                        
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                          Coordinate Cluster: <span className="font-mono">({hot.latitude.toFixed(4)}, {hot.longitude.toFixed(4)})</span>
                        </h4>
                        
                        <p className="text-[11px] text-slate-500 leading-snug">
                          {hot.description}
                        </p>

                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80 text-[10px]">
                          <span className="text-slate-400">Trend Projection</span>
                          <span className={`uppercase font-mono text-[9px] ${trendColor}`}>{hot.trend}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Predictive Recommendations */}
              <div className="glass-card rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <Lightbulb className="h-4 w-4 text-amber-400 animate-pulse" /> Preventive Engineering Actions
                </h3>

                <div className="space-y-3">
                  {predictive?.recommendations.map((rec, i) => (
                    <div key={i} className="flex gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <p className="leading-snug">{rec}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </motion.div>
        ) : (
          <motion.div
            key="copilot"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* LEFT COLUMN: Gemini Conversational Chat Interface (7 Cols) */}
            <div className="lg:col-span-7 flex flex-col h-[520px] glass-card rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              
              {/* Chat Controls / Configuration Header */}
              <div className="p-3 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                
                {/* Model selector dropdown */}
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Model:</span>
                  <select 
                    value={selectedModel}
                    onChange={(e: any) => setSelectedModel(e.target.value)}
                    className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 focus:outline-none"
                  >
                    <option value="gemini-3.5-flash">Gemini 3.5 Flash (General)</option>
                    <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro (Complex)</option>
                    <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash-Lite (Fast)</option>
                  </select>
                </div>

                {/* Maps grounding toggle */}
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input 
                      type="checkbox"
                      checked={useMaps}
                      onChange={(e) => setUseMaps(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 accent-indigo-500"
                    />
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-indigo-500" /> Maps Grounding
                    </span>
                  </label>
                  {useMaps && (
                    <span className={`h-2 w-2 rounded-full ${userLocation ? "bg-emerald-500 animate-pulse" : "bg-amber-400"}`} title={userLocation ? "Location coordinates linked successfully" : "Awaiting device geolocation access"} />
                  )}
                </div>

              </div>

              {/* Chat Thread Messages Box */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 min-h-0 bg-slate-50/20 dark:bg-transparent">
                {chatMessages.map((msg, idx) => (
                  <div 
                    key={idx} 
                    className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      msg.role === "user" 
                        ? "bg-indigo-600 text-white" 
                        : "bg-slate-100 dark:bg-slate-800 text-indigo-500 dark:text-indigo-400 border border-slate-200 dark:border-slate-700"
                    }`}>
                      {msg.role === "user" ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                    </div>

                    <div className="space-y-1">
                      <div className={`rounded-2xl px-3.5 py-2 text-xs shadow-sm ${
                        msg.role === "user"
                          ? "bg-indigo-600 text-white"
                          : "bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                      }`}>
                        {msg.role === "user" ? (
                          <p className="leading-relaxed">{msg.text}</p>
                        ) : (
                          <div className="space-y-0.5">{formatMarkdown(msg.text)}</div>
                        )}
                      </div>

                      {/* Display Grounding Links if present */}
                      {msg.groundingChunks && msg.groundingChunks.length > 0 && (
                        <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-800 space-y-1.5">
                          <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest block">Maps Grounding Sources:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.groundingChunks.map((chunk, chunkIdx) => (
                              <a 
                                key={chunkIdx}
                                href={chunk.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-[10px] font-bold text-indigo-500 dark:text-indigo-400 transition"
                              >
                                <MapPin className="h-2.5 w-2.5 shrink-0" />
                                <span>{chunk.title}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {chatLoading && (
                  <div className="flex gap-3 mr-auto max-w-[80%] items-center">
                    <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-indigo-500 dark:text-indigo-400 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                      <Bot className="h-3.5 w-3.5 animate-bounce" />
                    </div>
                    <div className="flex items-center gap-1 px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
                      <span className="text-xs text-slate-400 font-medium">Thinking...</span>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              {/* Chat Input Bar Form */}
              <form 
                onSubmit={handleSendMessage}
                className="p-3 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
              >
                <input 
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={useMaps ? "Ask about places, local coordinates, safety offices..." : "Ask a general civic question..."}
                  className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
                  disabled={chatLoading}
                />
                <button
                  type="submit"
                  disabled={chatLoading || !inputMessage.trim()}
                  className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-100 dark:disabled:bg-slate-900 text-white disabled:text-slate-400 font-bold transition flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>

            </div>

            {/* RIGHT COLUMN: Real-Time Live API Voice Widget (5 Cols) */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center h-[520px] glass-card rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-6 relative overflow-hidden shadow-sm">
              
              {/* Background futuristic tech grid pattern */}
              <div className="absolute inset-0 bg-radial-at-t from-indigo-500/5 to-transparent pointer-events-none" />

              <div className="space-y-2 max-w-sm relative">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 rounded-full border border-indigo-500/20 text-[10px] font-extrabold uppercase tracking-widest font-mono mx-auto">
                  <Network className="h-3 w-3 animate-pulse" /> Real-time Live Voice Agent
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Gemini Live Conversations</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Have a zero-latency spoken conversation with the AI Civic Assistant. Voice signals are piped in real-time over raw 16kHz audio streams.
                </p>
              </div>

              {/* Dynamic Animated Visualizer Widget */}
              <div className="h-40 flex items-center justify-center relative w-full">
                {voiceStatus === "active" ? (
                  <div className="relative flex items-center justify-center">
                    {/* Concentric visual sound waves */}
                    <motion.div 
                      className="absolute w-28 h-28 rounded-full border border-indigo-500/20 bg-indigo-500/5"
                      animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }}
                      transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                    />
                    <motion.div 
                      className="absolute w-20 h-20 rounded-full border border-indigo-500/30 bg-indigo-500/10"
                      animate={{ scale: [1, 1.4, 1], opacity: [0.8, 0, 0.8] }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut", delay: 0.3 }}
                    />
                    <div className="w-16 h-16 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-lg relative z-10 animate-pulse">
                      <Volume2 className="h-6 w-6" />
                    </div>
                  </div>
                ) : voiceStatus === "connecting" ? (
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider animate-pulse">Synchronizing raw PCM lines...</span>
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 flex items-center justify-center shadow-inner">
                    <MicOff className="h-6 w-6" />
                  </div>
                )}
              </div>

              {/* Status display / Error line */}
              <div className="space-y-1 relative w-full px-4">
                {voiceStatus === "active" ? (
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-500">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                    <span>Conferencing Active (Zephyr Voice)</span>
                  </div>
                ) : voiceStatus === "connecting" ? (
                  <div className="text-xs font-semibold text-indigo-500">
                    Connecting socket and acquiring mic capture...
                  </div>
                ) : (
                  <div className="text-xs font-semibold text-slate-400">
                    Microphone is currently muted and disconnected.
                  </div>
                )}

                {voiceError && (
                  <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-lg text-[11px] text-rose-500 leading-snug">
                    {voiceError}
                  </div>
                )}
              </div>

              {/* Trigger Button */}
              <div className="relative">
                {voiceStatus === "active" ? (
                  <button
                    onClick={stopVoiceSession}
                    className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <MicOff className="h-4 w-4" /> End Conversation
                  </button>
                ) : (
                  <button
                    onClick={startVoiceSession}
                    disabled={voiceStatus === "connecting"}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Mic className="h-4 w-4" /> Start Voice Assist
                  </button>
                )}
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
