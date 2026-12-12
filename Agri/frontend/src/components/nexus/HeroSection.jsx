import React from 'react';
import { ArrowRight, BarChart3, Sparkles } from 'lucide-react';

export default function HeroSection({ onExploreDashboard, onViewAnalytics }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-emerald-400/25 shadow-2xl">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/hero-agri.jpg')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#04121f]/95 via-[#072e1e]/85 to-[#061224]/75" />

      <div className="relative z-10 px-6 py-8 sm:px-10 sm:py-11">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" /> Live Agricultural Intelligence Engine
        </div>

        <h1 className="mt-3 max-w-4xl text-xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
          AGRICULTURAL SUPPLY-DEMAND MISMATCH &amp; PRICE VOLATILITY PREDICTION ENGINE
        </h1>

        <p className="mt-2 text-sm font-bold text-emerald-300 sm:text-base">
          Smarter Decisions. Prosperous Farmers.
        </p>

        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-200 sm:text-sm">
          An intelligent agricultural platform that connects farmers, markets and data-driven
          insights to reduce supply-demand mismatches, predict price fluctuations and improve
          farmer profitability.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={onExploreDashboard}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-[#041f14] shadow-[0_0_20px_rgba(16,185,129,0.45)] transition hover:bg-emerald-400 sm:text-sm"
          >
            Explore Dashboard <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onClick={onViewAnalytics}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-[#061224]/70 px-5 py-2.5 text-xs font-semibold text-cyan-200 backdrop-blur-md transition hover:border-cyan-300 hover:bg-cyan-500/15 sm:text-sm"
          >
            <BarChart3 className="h-4 w-4" /> View Market Analytics
          </button>
        </div>
      </div>
    </section>
  );
}
