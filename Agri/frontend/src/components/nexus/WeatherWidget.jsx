import React from 'react';
import { CloudOff, MapPin, Sprout } from 'lucide-react';

export default function WeatherWidget({ market, commodity }) {
  return (
    <div className="nexus-glass rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-white sm:text-lg">
            <Sprout className="h-5 w-5 text-emerald-400" /> Weather &amp; Crop Health
          </h2>
          <p className="flex items-center gap-1 text-xs text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-cyan-400" /> {market}, Karnataka • {commodity}
          </p>
        </div>
        <span className="rounded-full border border-slate-500/40 bg-slate-800/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
          Unavailable
        </span>
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-cyan-500/30 bg-[#061224]/70 px-4 py-6 text-center">
        <CloudOff className="h-8 w-8 text-cyan-400/80" />
        <div className="mt-2 text-xs font-semibold text-white">
          Live Weather &amp; Satellite Crop Health Unavailable
        </div>
        <p className="mt-1 max-w-sm text-[11px] text-slate-400">
          No external weather or crop-health API is connected to the backend. Temperature,
          humidity, and condition metrics are intentionally omitted rather than simulated.
        </p>
      </div>
    </div>
  );
}
