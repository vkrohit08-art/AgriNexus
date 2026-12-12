import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  MapPin,
  Network,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Truck,
  Wheat,
} from 'lucide-react';

const LOADING_STAGES = [
  'Initializing Agri Intel AI...',
  'Loading historical commodity price datasets...',
  'Processing market arrival quantities...',
  'Analyzing supply-demand patterns...',
  'Generating AI-based crop price forecasts...',
  'Comparing regional agricultural markets...',
  'Calculating transportation costs and net revenue...',
  'Preparing optimal market recommendations...',
];

const DEMO_MARKETS = [
  { name: 'Hubballi', price: '₹2,380/qtl', trend: '+4.2%', status: 'Balanced Market', color: 'text-emerald-300' },
  { name: 'Bengaluru', price: '₹2,640/qtl', trend: '+7.8%', status: 'Supply Shortage', color: 'text-amber-300' },
  { name: 'Belagavi', price: '₹2,120/qtl', trend: '-3.1%', status: 'Excess Supply', color: 'text-rose-300' },
];

export default function LoadingIntroPage({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return Math.min(100, prev + 1.25);
      });
    }, 55);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      const timer = setTimeout(() => {
        setExiting(true);
        setTimeout(() => onComplete?.(), 450);
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [progress, onComplete]);

  const stageIndex = Math.min(
    LOADING_STAGES.length - 1,
    Math.floor((progress / 100) * LOADING_STAGES.length)
  );
  const roundedProgress = Math.round(progress);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (roundedProgress / 100) * circumference;

  const handleEnterNow = () => {
    setExiting(true);
    setTimeout(() => onComplete?.(), 300);
  };

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-forest-950 via-emerald-950 to-forest-900 text-white transition-opacity duration-500 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle farmland contour & grain grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(16, 185, 129, 0.35) 0%, transparent 45%), radial-gradient(circle at 80% 75%, rgba(132, 204, 22, 0.22) 0%, transparent 45%)',
        }}
      />
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="agri-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#a7f3d0" strokeWidth="0.8" />
            <circle cx="24" cy="24" r="1.2" fill="#84cc16" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#agri-grid)" />
      </svg>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col justify-between px-4 py-6 sm:px-8 lg:py-8">
        {/* TOP SECTION */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-lime-400 text-forest-950 shadow-lg shadow-emerald-500/25">
              <BrainCircuit className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-wider text-white sm:text-2xl">
                  AGRI INTEL AI
                </h1>
                <span className="rounded-full border border-lime-400/40 bg-lime-400/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-lime-300">
                  PS02 | HACKIGNITE 1.0
                </span>
              </div>
              <p className="text-xs text-emerald-200/85 sm:text-sm">
                Intelligent Agricultural Market Prediction Platform
              </p>
            </div>
          </div>

          <button
            onClick={handleEnterNow}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/30 sm:text-sm"
          >
            Enter Dashboard <ArrowRight className="h-4 w-4" />
          </button>
        </header>

        {/* CENTER SECTION */}
        <main className="my-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* Left: Central Agri-AI Network Illustration & Progress */}
          <div className="glass-panel rounded-2xl p-5 shadow-2xl lg:col-span-7 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-lime-300">
                <Cpu className="h-3.5 w-3.5" /> Supply-Demand & Price Intelligence Engine
              </span>
              <span className="rounded bg-emerald-950/80 px-2 py-0.5 text-[11px] text-emerald-300">
                Illustrative Architecture Preview
              </span>
            </div>

            {/* Visual Flow: Farmer Field -> AI Engine -> 3 Regional Markets */}
            <div className="relative rounded-xl border border-emerald-500/20 bg-forest-950/60 p-4">
              <svg viewBox="0 0 640 220" className="h-auto w-full">
                {/* Connecting Animated Flow Lines */}
                <path
                  d="M 115 110 C 180 110, 210 110, 275 110"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  className="animate-flow-dash"
                />
                <path
                  d="M 365 110 C 425 110, 440 48, 505 48"
                  fill="none"
                  stroke="#a3e635"
                  strokeWidth="2.2"
                  strokeDasharray="6 6"
                  className="animate-flow-dash"
                />
                <path
                  d="M 365 110 L 505 110"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.2"
                  strokeDasharray="6 6"
                  className="animate-flow-dash"
                />
                <path
                  d="M 365 110 C 425 110, 440 172, 505 172"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2.2"
                  strokeDasharray="6 6"
                  className="animate-flow-dash"
                />

                {/* Node 1: Farmer Field & Crops */}
                <g transform="translate(18, 58)">
                  <rect width="102" height="104" rx="12" fill="#072e1e" stroke="#34d399" strokeOpacity="0.45" />
                  <text x="51" y="24" textAnchor="middle" fill="#a7f3d0" fontSize="10" fontWeight="600">
                    FARMER PRODUCE
                  </text>
                  <path d="M22 66 Q51 44 80 66" fill="none" stroke="#84cc16" strokeWidth="2" />
                  <path d="M18 76 Q51 54 84 76" fill="none" stroke="#34d399" strokeWidth="2" />
                  <circle cx="38" cy="44" r="5" fill="#a3e635" opacity="0.85" />
                  <circle cx="54" cy="40" r="6" fill="#34d399" opacity="0.85" />
                  <circle cx="68" cy="46" r="4.5" fill="#fbbf24" opacity="0.85" />
                  <text x="51" y="92" textAnchor="middle" fill="#ecfdf5" fontSize="9">
                    Arrivals &amp; Quality
                  </text>
                </g>

                {/* Node 2: Central AI Prediction Core */}
                <g transform="translate(272, 52)">
                  <rect width="98" height="116" rx="14" fill="#064e3b" stroke="#a3e635" strokeWidth="1.5" />
                  <text x="49" y="22" textAnchor="middle" fill="#d9f99d" fontSize="10" fontWeight="700">
                    AGRI INTEL AI
                  </text>
                  {/* Mini Price Curve: Solid History + Dashed Forecast */}
                  <polyline
                    points="14,72 28,64 40,68 52,54"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                  />
                  <polyline
                    points="52,54 66,46 82,38"
                    fill="none"
                    stroke="#a3e635"
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                  />
                  <circle cx="52" cy="54" r="3" fill="#a3e635" />
                  <text x="49" y="92" textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
                    ML Forecast + Net
                  </text>
                  <text x="49" y="104" textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
                    Revenue Optimizer
                  </text>
                </g>

                {/* Node 3: 3 Regional Markets */}
                {[
                  { y: 24, name: 'Hubballi', tag: 'Balanced', color: '#34d399' },
                  { y: 86, name: 'Bengaluru', tag: 'Shortage ↑', color: '#a3e635' },
                  { y: 148, name: 'Belagavi', tag: 'Surplus ↓', color: '#fbbf24' },
                ].map((m) => (
                  <g key={m.name} transform={`translate(505, ${m.y})`}>
                    <rect width="120" height="48" rx="10" fill="#072e1e" stroke={m.color} strokeOpacity="0.6" />
                    <text x="12" y="20" fill="#ffffff" fontSize="11" fontWeight="600">
                      {m.name}
                    </text>
                    <text x="12" y="36" fill={m.color} fontSize="9.5" fontWeight="500">
                      {m.tag}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* Dynamic Progress Section */}
            <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke="#a3e635"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    className="transition-all duration-150"
                  />
                </svg>
                <span className="absolute text-sm font-bold text-white">{roundedProgress}%</span>
              </div>

              <div className="w-full">
                <div className="mb-1.5 flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium text-emerald-100">{LOADING_STAGES[stageIndex]}</span>
                  <span className="font-mono text-lime-300">
                    Stage {stageIndex + 1}/{LOADING_STAGES.length}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-forest-950/90">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-lime-400 to-emerald-300 transition-all duration-150"
                    style={{ width: `${roundedProgress}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-emerald-200/75">
                  Pipeline: Historical Ingestion → Unit Normalization → Time-Series ML Forecast → Net-Revenue Mandi Routing
                </p>
              </div>
            </div>
          </div>

          {/* Right: 4 Analytical Solution Preview Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {/* A. Price Forecasting */}
            <div className="glass-panel rounded-xl p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <TrendingUp className="h-4 w-4 text-lime-400" /> Historical vs Predicted Prices
                </span>
                <span className="text-[10px] text-emerald-300/80">Demo Curve</span>
              </div>
              <svg viewBox="0 0 280 56" className="h-14 w-full">
                <polyline
                  points="8,42 48,36 88,40 128,28 164,31"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.5"
                />
                <polyline
                  points="164,31 200,22 236,16 270,12"
                  fill="none"
                  stroke="#a3e635"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
                <circle cx="164" cy="31" r="3.5" fill="#ffffff" />
              </svg>
              <div className="mt-1 flex items-center gap-4 text-[11px] text-emerald-100/80">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 bg-emerald-400" /> Historical (Observed)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-lime-400" /> Model Forecast
                </span>
              </div>
            </div>

            {/* B. Market Comparison */}
            <div className="glass-panel rounded-xl p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <MapPin className="h-4 w-4 text-lime-400" /> Regional Market Comparison
                </span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-emerald-200">
                  Illustrative Demo Data
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_MARKETS.map((m) => (
                  <div key={m.name} className="rounded-lg bg-forest-950/70 p-2.5">
                    <div className="text-xs font-semibold text-white">{m.name}</div>
                    <div className="mt-0.5 text-xs font-bold text-lime-300">{m.price}</div>
                    <div className={`mt-0.5 text-[10px] font-medium ${m.color}`}>{m.trend}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* C. Supply-Demand Monitoring */}
            <div className="glass-panel rounded-xl p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Activity className="h-4 w-4 text-lime-400" /> Supply-Demand Monitoring
              </div>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 text-rose-200">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" /> Excess Supply
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> Balanced Market
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 text-amber-200">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" /> Supply Shortage
                </span>
              </div>
            </div>

            {/* D. Smart Market Recommendation */}
            <div className="glass-panel rounded-xl border-lime-400/30 p-4">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-lime-300">
                <Truck className="h-4 w-4" /> Smart Market Recommendation
              </div>
              <p className="text-xs leading-relaxed text-emerald-100/90">
                “Finding the best market based on predicted price, transportation cost, and expected net revenue.”
              </p>
            </div>
          </div>
        </main>

        {/* BOTTOM SECTION */}
        <footer className="flex flex-col items-center justify-between gap-2 border-t border-emerald-500/20 pt-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-sm font-semibold tracking-wide text-white sm:text-base">
              Predict Smarter. Sell Better. Reduce Agricultural Loss.
            </p>
            <p className="text-xs text-emerald-200/80">
              Empowering farmers with intelligent market insights.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-medium text-lime-300/90">
            <span className="flex items-center gap-1"><Sprout className="h-3.5 w-3.5" /> AI-Powered</span>
            <span>|</span>
            <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Data-Driven</span>
            <span>|</span>
            <span className="flex items-center gap-1"><Wheat className="h-3.5 w-3.5" /> Farmer-Centric</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
