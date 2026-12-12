import React from 'react';
import { Leaf } from 'lucide-react';

export default function Footer({ onNavigate }) {
  return (
    <footer className="mt-8 border-t border-emerald-500/20 bg-gradient-to-r from-[#041f14] via-[#072e1e]/90 to-[#061224] px-6 py-5 text-xs text-slate-300">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
            <Leaf className="h-4 w-4" />
          </div>
          <div>
            <div className="font-extrabold tracking-wider text-white">
              AGRI <span className="text-emerald-400">NEXUS</span>
            </div>
            <div className="text-[11px] text-emerald-300/80">Grow Smart. Grow Together.</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
          <button onClick={() => onNavigate('data-quality')} className="hover:text-emerald-300">About</button>
          <button onClick={() => onNavigate('data')} className="hover:text-emerald-300">Contact</button>
          <button onClick={() => onNavigate('data-quality')} className="hover:text-emerald-300">Privacy Policy</button>
          <button onClick={() => onNavigate('data-quality')} className="hover:text-emerald-300">Terms and Conditions</button>
        </div>
      </div>
    </footer>
  );
}
