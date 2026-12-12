import React from 'react';
import { CheckCircle2, Cpu, Loader2, PauseCircle } from 'lucide-react';

const STAGES = [
  'Data Ingestion',
  'Pattern Analysis',
  'Price Prediction',
  'Market Optimization',
  'Generating Recommendations',
];

export default function AIProcessingPanel({ isRunning, mlMetrics }) {
  const hasSavedModel = Boolean(mlMetrics?.selected_model);

  return (
    <div className="nexus-glass rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-white sm:text-lg">
            <Cpu className="h-5 w-5 text-cyan-400" /> AI Processing Status
          </h2>
          <p className="text-xs text-slate-300">
            {isRunning
              ? 'Active backend pipeline execution'
              : hasSavedModel
              ? `Idle • Ready (${mlMetrics.selected_model}, R²=${mlMetrics.best_test_metrics?.r2})`
              : 'No active model run'}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
            isRunning
              ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-300'
              : 'border-white/15 bg-white/5 text-slate-300'
          }`}
        >
          {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PauseCircle className="h-3.5 w-3.5" />}
          {isRunning ? 'Running Pipeline' : 'No active model run'}
        </span>
      </div>

      <div className="space-y-2">
        {STAGES.map((stage, idx) => {
          const completed = !isRunning && hasSavedModel;
          return (
            <div
              key={stage}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
                  {idx + 1}
                </span>
                <span className="font-medium text-white">{stage}</span>
              </div>
              {isRunning ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-cyan-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Executing
                </span>
              ) : completed ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">Idle</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
