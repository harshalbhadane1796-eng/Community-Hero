import React, { useState, useRef } from "react";
import { 
  Upload, 
  MapPin, 
  Sparkles, 
  Loader2, 
  CheckCircle, 
  AlertTriangle, 
  ShieldCheck, 
  FileText,
  BadgeAlert,
  Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Issue } from "../types";

interface IssueReporterProps {
  userId: string;
  userName: string;
  onIssueCreated: (newIssue: Issue, pointsAwarded: number, totalPoints: number) => void;
  onNavigate: (page: string) => void;
}

const CATEGORIES = [
  "Pothole",
  "Water leakage",
  "Garbage dump",
  "Damaged streetlight",
  "Road blockage",
  "Broken footpath",
  "Other civic hazard"
];

export default function IssueReporter({ userId, userName, onIssueCreated, onNavigate }: IssueReporterProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [image, setImage] = useState<string | null>(null);
  const [fileDetails, setFileDetails] = useState<{ name: string; size: string } | null>(null);
  const [lat, setLat] = useState("37.7749");
  const [lon, setLon] = useState("-122.4194");
  const [dragActive, setDragActive] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // Agent flow simulation states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [agentStep, setAgentStep] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }
    
    const sizeInKB = (file.size / 1024).toFixed(1);
    const sizeStr = `${sizeInKB} KB`;

    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target?.result as string);
      setFileDetails({ name: file.name, size: sizeStr });
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveImage = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setImage(null);
    setFileDetails(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude.toFixed(6));
        setLon(position.coords.longitude.toFixed(6));
        setIsLocating(false);
      },
      (error) => {
        console.error("Geolocation error:", error);
        setIsLocating(false);
        alert("Failed to fetch location automatically. Please input coordinates manually.");
      },
      { timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      alert("Please provide both a title and description.");
      return;
    }

    setIsSubmitting(true);
    setAgentStep(1); // Vision Agent

    try {
      // Step 1: Vision simulation timer
      await new Promise((resolve) => setTimeout(resolve, 2000));
      setAgentStep(2); // Validation Agent

      // Step 2: Validation simulation timer
      await new Promise((resolve) => setTimeout(resolve, 1800));
      setAgentStep(3); // Priority Agent

      // Step 3: Priority calculation timer
      await new Promise((resolve) => setTimeout(resolve, 1800));
      setAgentStep(4); // Resolution Planner

      // Step 4: Resolution planner timer
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Make physical call to Express server
      const response = await fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          latitude: parseFloat(lat),
          longitude: parseFloat(lon),
          image_url: image, // transmits base64 image data to Vision Agent
          citizen_id: userId,
          citizen_name: userName,
          category
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to log civic issue.");
      }

      onIssueCreated(data.issue, data.analysis.pointsAwarded, data.analysis.newPointsTotal);
      
      // Cleanup
      setTitle("");
      setDescription("");
      setImage(null);
      setIsSubmitting(false);
      setAgentStep(0);
      
      onNavigate("live_map");
    } catch (error: any) {
      console.error(error);
      alert(`Agent system encountered an error: ${error.message}`);
      setIsSubmitting(false);
      setAgentStep(0);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BadgeAlert className="h-5 w-5 text-indigo-500" /> Lodge Local Civic Complaint
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            File a report. Our sequence of autonomous AI agents will instantly identify, validate, and prioritize dispatch parameters.
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!isSubmitting ? (
          <motion.form 
            onSubmit={handleSubmit} 
            className="glass-card rounded-xl p-6 md:p-8 space-y-6 shadow-md"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            id="lodge_report_form"
          >
            {/* Title & Description */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Issue Header / Summary *
                </label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Deep critical pothole blocking Valencia lane"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Description and Evidence Details *
                </label>
                <textarea 
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. A water pipe seems to have burst beneath the sidewalk, water leaking continuously onto the road. Sidewalk cracking is starting."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  required
                />
              </div>
            </div>

            {/* Category selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                Visual Category Selection
              </label>
              <select 
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-950 dark:text-white focus:outline-none"
              >
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Drag & Drop File Upload */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-2">
                Evidence Image Upload (Supports Drag-and-Drop)
              </label>
              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
                  dragActive 
                    ? "border-indigo-500 bg-indigo-50/20" 
                    : "border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600"
                }`}
                id="drag_drop_zone"
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />

                {image ? (
                  <div className="space-y-2">
                    <div className="mx-auto h-10 w-10 rounded-full bg-indigo-500/10 dark:bg-indigo-500/5 flex items-center justify-center text-indigo-500">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      Click or drag to swap the current image evidence
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="mx-auto h-12 w-12 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-500">
                      <Upload className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Drag & Drop photo evidence, or click to browse
                    </p>
                    <p className="text-xs text-slate-400">
                      Supports JPG, JPEG, PNG. Essential for AI Vision Analysis.
                    </p>
                  </div>
                )}
              </div>

              {/* Thumbnail Preview Section */}
              <AnimatePresence>
                {image && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="mt-3 flex items-center gap-4 p-3 bg-indigo-500/5 border border-indigo-500/20 rounded-xl"
                    id="uploaded_thumbnail_preview"
                  >
                    <div className="relative h-16 w-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 shrink-0">
                      <img 
                        src={image} 
                        alt="Evidence thumbnail" 
                        className="h-full w-full object-cover"
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {fileDetails?.name || "evidence_image.png"}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                        {fileDetails?.size || "Unknown size"}
                      </p>
                      <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <Sparkles className="h-2.5 w-2.5" /> Ready for AI Vision Analysis
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="p-2 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition shrink-0"
                      title="Remove image"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Coordinates / Map Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">
                  Geospatial Coordinates
                </label>
                <button
                  type="button"
                  onClick={handleGetCurrentLocation}
                  disabled={isLocating}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 flex items-center gap-1 bg-indigo-50/50 dark:bg-indigo-950/20 px-2 py-1 rounded"
                >
                  {isLocating ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" /> Retrieving...
                    </>
                  ) : (
                    <>
                      <MapPin className="h-3 w-3" /> Auto-detect location
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">Latitude</span>
                  <input 
                    type="number" 
                    step="0.000001"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-950 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">Longitude</span>
                  <input 
                    type="number" 
                    step="0.000001"
                    value={lon}
                    onChange={(e) => setLon(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-950 dark:text-white"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-lg text-sm font-semibold shadow-md active:scale-[0.99] transition flex items-center justify-center gap-1.5"
            >
              <Sparkles className="h-4 w-4" /> Trigger AI Resolution Agent Loop
            </button>
          </motion.form>
        ) : (
          /* Agentic Flow Processing Screen */
          <motion.div 
            className="glass-card rounded-xl p-8 text-center space-y-6 shadow-xl border-indigo-500/30"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            id="agent_sequencer_processing"
          >
            <div className="relative inline-flex items-center justify-center">
              <div className="h-16 w-16 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
              <Sparkles className="absolute bottom-0 right-0 h-5 w-5 text-emerald-500 animate-pulse" />
            </div>

            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Executing Autonomous Agent Workflow</h3>
              <p className="text-xs text-slate-500">
                AI and machine vision nodes are executing synchronous evaluation filters. This takes a few seconds.
              </p>
            </div>

            {/* Steps Pipeline */}
            <div className="max-w-md mx-auto text-left space-y-3 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
              
              {/* Step 1 */}
              <div className="flex items-center gap-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  agentStep > 1 ? "bg-emerald-500 text-slate-950" : agentStep === 1 ? "bg-indigo-600 text-white animate-pulse" : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                }`}>
                  {agentStep > 1 ? "✓" : "1"}
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Agent 1: Vision Analysis Agent</h4>
                  <p className="text-[10px] text-slate-500">Inspecting image evidence, extracting hazard dimensions, confirming metadata.</p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-center gap-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  agentStep > 2 ? "bg-emerald-500 text-slate-950" : agentStep === 2 ? "bg-indigo-600 text-white animate-pulse" : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                }`}>
                  {agentStep > 2 ? "✓" : "2"}
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Agent 2: Validation Agent</h4>
                  <p className="text-[10px] text-slate-500">Auditing adjacent geolocations to find duplicate filings and prevent redundancy.</p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-center gap-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  agentStep > 3 ? "bg-emerald-500 text-slate-950" : agentStep === 3 ? "bg-indigo-600 text-white animate-pulse" : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                }`}>
                  {agentStep > 3 ? "✓" : "3"}
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Agent 3: Priority Agent</h4>
                  <p className="text-[10px] text-slate-500">Calculating safety threat vectors and traffic impacts to render SLA Priority score.</p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex items-center gap-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  agentStep > 4 ? "bg-emerald-500 text-slate-950" : agentStep === 4 ? "bg-indigo-600 text-white animate-pulse" : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                }`}>
                  {agentStep > 4 ? "✓" : "4"}
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Agent 4: Resolution Planning Agent</h4>
                  <p className="text-[10px] text-slate-500">Drafting municipal labor hours, required supplies, and standard-of-procedure checklist.</p>
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
