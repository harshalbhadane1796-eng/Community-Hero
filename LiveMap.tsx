@import url('https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500;600&display=swap');
@import "tailwindcss";

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
}

/* Custom styling for Leaflet, ensuring it renders perfectly on screen */
.leaflet-container {
  width: 100%;
  height: 100%;
  border-radius: 0.75rem;
  z-index: 1;
}

/* High-contrast tactical dark tile overlay for modern minimalist look */
.leaflet-tile-pane {
  filter: contrast(0.95) saturate(0.85);
}

.dark .leaflet-tile-pane {
  filter: invert(100%) hue-rotate(180deg) brightness(85%) contrast(90%) saturate(55%);
}

/* Elegant and ultra-clean minimalism cards with flat slate borders */
.glass-card {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(226, 232, 240, 0.9);
}

.dark .glass-card {
  background: #0f1116;
  backdrop-filter: blur(8px);
  border: 1px solid #1e293b; /* border-slate-800 */
}

/* Scrollbar tweaks matching Clean Minimalism theme */
::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}
.dark ::-webkit-scrollbar-thumb {
  background: #334155;
}
