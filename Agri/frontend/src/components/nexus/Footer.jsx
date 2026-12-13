import React from 'react';
import { Leaf } from 'lucide-react';

export default function Footer({ onNavigate }) {
  return (
    <footer className="mt-8 border-t border-[#dce8d4] bg-[#eaf3e2] px-6 py-5 text-xs text-slate-600">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#cde0c2] bg-white text-[#21875b]">
            <Leaf className="h-4 w-4" />
          </div>
          <div>
            <div className="font-extrabold tracking-wider text-[#25392d]">
              AGRI <span className="text-[#21875b]">NEXUS</span>
            </div>
            <div className="text-[11px] text-slate-500">A simple helper for better market decisions</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button onClick={() => onNavigate('weather')} className="font-semibold text-[#347650] hover:text-[#1d623e]">Weather &amp; Crop Protection</button>
          <button onClick={() => onNavigate('reports')} className="font-semibold text-[#347650] hover:text-[#1d623e]">Seller &amp; Buyer Reports</button>
          <button onClick={() => onNavigate('buyers')} className="font-semibold text-[#347650] hover:text-[#1d623e]">Buyer contacts</button>
        </div>
      </div>
    </footer>
  );
}
