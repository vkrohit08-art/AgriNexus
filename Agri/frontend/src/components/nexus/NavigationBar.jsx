import React, { useState } from 'react';
import { ChevronDown, CloudOff, Leaf, MapPin, Menu, User } from 'lucide-react';

const TOP_LINKS = [
  { id: 'home', label: 'Home', targetTab: 'overview' },
  { id: 'analytics', label: 'Analytics', targetTab: 'supply-demand' },
  { id: 'prediction', label: 'Prediction', targetTab: 'forecast' },
  { id: 'insights', label: 'Market Insights', targetTab: 'smart-sell' },
  { id: 'about', label: 'About', targetTab: 'data-quality' },
];

export default function NavigationBar({
  activeTab,
  onNavigate,
  onToggleSidebar,
  crops,
  markets,
  commodity,
  market,
  onCommodityChange,
  onMarketChange,
  backendStatus,
}) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-emerald-500/20 bg-[#061224]/95 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Left: Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            aria-label="Toggle navigation sidebar"
            className="rounded-lg border border-emerald-500/30 bg-[#072e1e]/70 p-2 text-emerald-300 hover:bg-[#0b422b] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            onClick={() => onNavigate('overview')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 text-[#041f14] shadow-[0_0_16px_rgba(52,211,153,0.45)]">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-wider text-white sm:text-base">
                AGRI <span className="text-emerald-400">NEXUS</span>
              </div>
              <div className="text-[10px] font-medium text-emerald-300/80">
                Smart Agriculture. Smarter Markets.
              </div>
            </div>
          </button>
        </div>

        {/* Centre: Functional Navigation */}
        <nav className="hidden items-center gap-1 xl:flex">
          {TOP_LINKS.map((link) => {
            const isActive = activeTab === link.targetTab;
            return (
              <button
                key={link.id}
                onClick={() => onNavigate(link.targetTab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Selectors, Weather Status, Location, Farmer Dropdown */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-[#072e1e]/60 px-2.5 py-1.5 text-slate-200">
            <span className="text-[11px] font-semibold text-emerald-300">Crop:</span>
            <select
              value={commodity}
              onChange={(e) => onCommodityChange(e.target.value)}
              className="bg-transparent font-semibold text-white focus:outline-none [&>option]:bg-[#061224]"
            >
              {crops.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-[#072e1e]/60 px-2.5 py-1.5 text-slate-200">
            <span className="text-[11px] font-semibold text-emerald-300">Mandi:</span>
            <select
              value={market}
              onChange={(e) => onMarketChange(e.target.value)}
              className="bg-transparent font-semibold text-white focus:outline-none [&>option]:bg-[#061224]"
            >
              {markets.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </label>

          <div
            title="Live weather API is not connected"
            className="hidden items-center gap-1.5 rounded-lg border border-cyan-500/25 bg-[#0a192f]/80 px-2.5 py-1.5 text-slate-300 md:flex"
          >
            <CloudOff className="h-3.5 w-3.5 text-cyan-400" />
            <span>Weather N/A</span>
            <span className="text-slate-500">|</span>
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            <span>{market}, KA</span>
          </div>

          <div className="relative">
            <button
              onClick={() => setProfileOpen((p) => !p)}
              className="flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-[#072e1e]/80 px-2.5 py-1.5 font-medium text-white hover:border-emerald-400/60"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                <User className="h-3.5 w-3.5" />
              </span>
              <span className="hidden sm:inline">Welcome Farmer</span>
              <ChevronDown className="h-3.5 w-3.5 text-emerald-300" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-emerald-500/30 bg-[#061224] p-2 shadow-xl">
                <div className="border-b border-white/10 px-2.5 py-2 text-[11px] text-slate-400">
                  API Status:{' '}
                  <span className={backendStatus === 'connected' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                    {backendStatus === 'connected' ? 'Connected' : 'Offline'}
                  </span>
                </div>
                <button
                  onClick={() => {
                    onNavigate('farmer-profit');
                    setProfileOpen(false);
                  }}
                  className="mt-1 w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-emerald-500/15 hover:text-emerald-300"
                >
                  Farmer Profit Intelligence
                </button>
                <button
                  onClick={() => {
                    onNavigate('smart-sell');
                    setProfileOpen(false);
                  }}
                  className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-emerald-500/15 hover:text-emerald-300"
                >
                  Smart Selling Decisions
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
