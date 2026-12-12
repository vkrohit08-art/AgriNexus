import React from 'react';
import { ArrowRight, BarChart3, Sparkles } from 'lucide-react';

export default function HeroSection({ onExploreDashboard, onViewAnalytics }) {
  return (
    <section className="relative min-h-64 overflow-hidden rounded-[26px] border border-[#d1e5c4] bg-[#cce7b7] shadow-sm">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/hero-agri.jpg')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#e7f4dc]/95 via-[#d8edc8]/80 to-[#eaf5e1]/20" />

      <div className="relative z-10 max-w-2xl px-6 py-7 sm:px-10 sm:py-9">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#c5ddb5] bg-white/70 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#397750]">
          <Sparkles className="h-3.5 w-3.5" /> Your market update
        </div>

        <h1 className="mt-3 max-w-xl text-2xl font-extrabold tracking-tight text-[#263c2d] sm:text-3xl lg:text-4xl">
          Make a better selling decision today
        </h1>

        <p className="mt-2 text-sm font-bold text-[#387450] sm:text-base">
          Your crop, nearby markets, and estimated earnings in one place.
        </p>

        <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#536857] sm:text-sm">
          Check today's price, compare nearby market offers, and see how much you could earn after transport.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={onExploreDashboard}
            className="inline-flex items-center gap-2 rounded-xl bg-[#21875b] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#176d49] sm:text-sm"
          >
            Explore Dashboard <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onClick={onViewAnalytics}
            className="inline-flex items-center gap-2 rounded-xl border border-[#c1d9b5] bg-white/80 px-5 py-2.5 text-xs font-semibold text-[#397750] backdrop-blur-md transition hover:bg-white sm:text-sm"
          >
            <BarChart3 className="h-4 w-4" /> View Market Analytics
          </button>
        </div>
      </div>
    </section>
  );
}
