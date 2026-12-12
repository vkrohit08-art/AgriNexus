import React from 'react';
import { Leaf, X } from 'lucide-react';

export default function Sidebar({
  navItems,
  activeTab,
  onSelectTab,
  sidebarOpen,
  onClose,
  onReplayIntro,
  backendStatus,
}) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-emerald-500/20 bg-gradient-to-b from-[#041f14] via-[#06271a] to-[#061224] text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between border-b border-emerald-500/20 px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400 text-[#041f14] shadow-[0_0_16px_rgba(52,211,153,0.5)]">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-wider text-white">
              AGRI <span className="text-emerald-400">NEXUS</span>
            </div>
            <div className="text-[10px] text-emerald-300/80">Intelligence Console</div>
          </div>
        </div>
        <button onClick={onClose} className="text-slate-300 hover:text-white lg:hidden">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                onClose();
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                active
                  ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/50 font-semibold shadow-[0_0_18px_rgba(52,211,153,0.28)]'
                  : 'border border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-400' : 'text-emerald-300/70'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-emerald-500/20 p-3 text-[11px]">
        <button
          onClick={onReplayIntro}
          className="mb-2.5 w-full rounded-xl border border-emerald-400/30 bg-[#072e1e]/80 px-3 py-1.5 text-center font-medium text-emerald-200 hover:bg-[#0b422b]"
        >
          Replay Intro Screen
        </button>
        <div className="flex items-center justify-between text-slate-400">
          <span>Backend API</span>
          <span className={backendStatus === 'connected' ? 'font-semibold text-emerald-400' : 'font-semibold text-rose-400'}>
            {backendStatus === 'connected' ? '● Connected' : '● Offline'}
          </span>
        </div>
      </div>
    </aside>
  );
}
