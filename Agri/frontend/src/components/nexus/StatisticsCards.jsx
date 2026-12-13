import React from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, IndianRupee, MapPin, TrendingUp } from 'lucide-react';
import { useTranslation } from '../../i18n';

export default function StatisticsCards({ commodity, market, forecast, supplyDemand, metadata }) {
  const { t } = useTranslation();
  const marketsList = supplyDemand?.markets || [];
  const avgPrice =
    marketsList.length > 0
      ? Math.round(marketsList.reduce((acc, m) => acc + (m.latest_price || 0), 0) / marketsList.length)
      : null;

  const hist = forecast?.historical || [];
  const latestHist = hist.length > 0 ? hist[hist.length - 1]?.modal_price : null;
  const prevHist = hist.length > 7 ? hist[hist.length - 8]?.modal_price : hist[0]?.modal_price;
  const pctChange =
    latestHist && prevHist && prevHist > 0
      ? Number((((latestHist - prevHist) / prevHist) * 100).toFixed(2))
      : null;

  const pred7 = forecast?.forecast?.[forecast.forecast.length - 1];
  const currentModal = forecast?.current_modal_price ?? latestHist;
  const priceMovement =
    pred7?.predicted_price && currentModal
      ? Number((((pred7.predicted_price - currentModal) / currentModal) * 100).toFixed(2))
      : null;

  const activeMarketsCount = metadata?.markets?.length || marketsList.length || 0;
  const regionsSet = new Set((metadata?.markets || []).map((m) => m.region).filter(Boolean));
  const regionsText = (regionsSet.size > 0 ? Array.from(regionsSet) : ['Karnataka']).map(t).join(' • ');

  const rel = forecast?.metrics?.prediction_reliability || 'N/A';
  const trendLabel =
    priceMovement === null
      ? 'Unavailable'
      : priceMovement > 1.5
      ? 'Upward Trend'
      : priceMovement < -1.5
      ? 'Downward Trend'
      : 'Stable';

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Card 1: Average Market Price */}
      <div className="nexus-glass nexus-glass-hover rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-emerald-300/80">{t('Average Market Price')}</span>
          <span className="rounded-lg bg-emerald-500/15 p-1.5 text-emerald-400">
            <IndianRupee className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-extrabold text-white">
          {avgPrice !== null ? `₹${avgPrice.toLocaleString()}/qtl` : t('Unavailable')}
        </div>
        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="text-slate-300">{t(commodity)} ({t('All Mandis')})</span>
          {pctChange !== null ? (
            <span
              className={`inline-flex items-center gap-0.5 font-semibold ${
                pctChange >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {pctChange >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
              {pctChange >= 0 ? `+${pctChange}%` : `${pctChange}%`} (7d)
            </span>
          ) : (
            <span className="text-slate-400">{t('No history')}</span>
          )}
        </div>
      </div>

      {/* Card 2: Crop Price Overview */}
      <div className="nexus-glass nexus-glass-hover rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-cyan-300/80">{t('Crop Price Overview')}</span>
          <span className="rounded-lg bg-cyan-500/15 p-1.5 text-cyan-300">
            <TrendingUp className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-extrabold text-white">
          {currentModal ? `₹${Number(currentModal).toLocaleString()}/qtl` : t('Unavailable')}
        </div>
        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="text-slate-300">{t(commodity)} • {t(market)}</span>
          <span className={`font-semibold ${priceMovement >= 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
            {priceMovement !== null ? `${t('7d Forecast')} ${priceMovement >= 0 ? '+' : ''}${priceMovement}%` : 'N/A'}
          </span>
        </div>
      </div>

      {/* Card 3: Active Markets */}
      <div className="nexus-glass nexus-glass-hover rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-emerald-300/80">{t('Active Markets')}</span>
          <span className="rounded-lg bg-emerald-500/15 p-1.5 text-emerald-400">
            <MapPin className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-extrabold text-white">{activeMarketsCount} {t('Mandis')}</div>
        <div className="mt-2 truncate text-xs text-slate-300" title={regionsText}>
          {regionsText}
        </div>
      </div>

      {/* Card 4: Price Trend */}
      <div className="nexus-glass nexus-glass-hover rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-amber-300/80">{t('Price Trend & Volatility')}</span>
          <span className="rounded-lg bg-amber-500/15 p-1.5 text-amber-300">
            <Activity className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-extrabold text-white">{t(trendLabel)}</div>
        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="text-slate-300">{t('Reliability')}: <strong className="text-emerald-300">{rel}</strong></span>
          <span className="text-cyan-300">{t('MAE')} ₹{forecast?.metrics?.model_mae ?? '-'}</span>
        </div>
      </div>
    </div>
  );
}
