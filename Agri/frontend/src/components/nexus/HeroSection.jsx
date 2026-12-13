import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BarChart3, ChevronRight, Leaf, MapPin, Sparkles, Warehouse, X } from 'lucide-react';
import { useTranslation } from '../../i18n';

const formatValue = (value, suffix = '') => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return `${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 1 })}${suffix}`;
};

export default function HeroSection({ onExploreDashboard, onViewAnalytics, commodity, market, forecast, supplyDemand }) {
  const [popup, setPopup] = useState('');
  const sceneRef = useRef(null);
  const { t } = useTranslation();

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return undefined;
    let frame = 0;
    const updateCamera = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bounds = scene.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height) - 0.5));
        scene.style.setProperty('--farm-scroll', String(progress));
      });
    };
    updateCamera();
    window.addEventListener('scroll', updateCamera, { passive: true });
    window.addEventListener('resize', updateCamera);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', updateCamera);
      window.removeEventListener('resize', updateCamera);
    };
  }, []);

  const markets = supplyDemand?.markets || [];
  const activeMarket = markets.find((item) => item.market?.toLowerCase() === market?.toLowerCase()) || markets[0];
  const forecastRows = forecast?.forecast || [];
  const predictedRow = forecastRows[forecastRows.length - 1];
  const predictedPrice = predictedRow?.predicted_price;
  const currentPrice = forecast?.current_modal_price ?? forecast?.historical?.at?.(-1)?.modal_price ?? activeMarket?.latest_price;
  const trend = predictedPrice != null && currentPrice > 0
    ? `${((predictedPrice - currentPrice) / currentPrice * 100) >= 0 ? '+' : ''}${((predictedPrice - currentPrice) / currentPrice * 100).toFixed(1)}%`
    : '—';
  const totalSupply = markets.length ? markets.reduce((sum, item) => sum + Number(item.avg_7d_arrival_tonnes || 0), 0) : null;
  const totalDemand = markets.length ? markets.reduce((sum, item) => sum + Number(item.daily_demand_tonnes || 0), 0) : null;
  const gap = totalSupply != null && totalDemand != null ? totalSupply - totalDemand : null;

  return (
    <section className="landing-hero" aria-label={t('Farm market overview')}>
      <div className="landing-hero-copy">
        <div className="landing-eyebrow"><Sparkles size={14} /> {t('YOUR FARM, YOUR MARKET')}</div>
        <h1>{t('Grow well.')}<br /><span>{t('Sell smarter.')}</span></h1>
        <p>{t('Simple crop prices and market choices to help you decide where to sell.')}</p>
        <div className="landing-actions">
          <button onClick={onExploreDashboard} className="landing-primary">{t('See my farm')} <ArrowRight size={17} /></button>
          <button onClick={onViewAnalytics} className="landing-secondary"><BarChart3 size={16} /> {t('Compare markets')}</button>
        </div>
        <div className="landing-live-note"><span className="live-dot" /> {t('Your market helper is ready')}</div>
      </div>

      <div className="farm-network-scene" ref={sceneRef}>
        <div className="farm-scene-image" />
        <div className="farm-scene-shade" />
        <div className="farm-horizon-glow" />
        <svg className="farm-data-network" viewBox="0 0 900 500" preserveAspectRatio="none" aria-hidden="true">
          <path d="M180 350 C300 180 470 210 570 300 S720 365 790 220" />
          <path d="M180 350 C325 420 410 390 570 300" />
          <circle className="network-particle network-particle-one" r="4"><animateMotion dur="5s" repeatCount="indefinite" path="M180 350 C300 180 470 210 570 300 S720 365 790 220" /></circle>
          <circle className="network-particle network-particle-two" r="3"><animateMotion dur="6.5s" repeatCount="indefinite" path="M180 350 C325 420 410 390 570 300" /></circle>
        </svg>

        <button className="farm-network-marker marker-farm" type="button" onClick={() => setPopup('farm')} aria-label={t('Farm information')}><Leaf size={15} /><span>{t('Farm')}</span></button>
        <button className="farm-network-marker marker-storage" type="button" onClick={() => setPopup('storage')} aria-label={t('Storage information')}><Warehouse size={15} /><span>{t('Storage')}</span></button>
        <button className="farm-network-marker marker-market" type="button" onClick={() => setPopup('market')} aria-label={t('Market information')}><MapPin size={15} /><span>{t('Market')}</span></button>

        <div className="farm-insight-cards">
          <article className="farm-insight-card farm-price-card">
            <div className="farm-card-title"><span className="farm-card-icon"><BarChart3 size={15} /></span>{t('AI Price Prediction')}</div>
            <strong>{predictedPrice != null ? `₹${formatValue(predictedPrice)}/qtl` : t('Unavailable')}</strong>
            <div className="farm-card-meta">{t(commodity || 'Crop')} · {t(market || 'Market')}</div>
            <div className="farm-card-trend">{t('Price trend')} <b>{trend}</b></div>
          </article>
          <article className="farm-insight-card">
            <div className="farm-card-title"><span className="farm-card-icon"><MapPin size={15} /></span>{t('Market Intelligence')}</div>
            <strong>{t(activeMarket?.market || market || 'Market unavailable')}</strong>
            <div className="farm-card-meta">{t(commodity || 'Crop')} · {t('Arrivals')} {formatValue(activeMarket?.avg_7d_arrival_tonnes, ' t/day')}</div>
            <div className="farm-card-trend">{t('Latest price')} <b>{activeMarket?.latest_price != null ? `₹${formatValue(activeMarket.latest_price)}/qtl` : '—'}</b></div>
          </article>
          <article className="farm-insight-card">
            <div className="farm-card-title"><span className="farm-card-icon"><Warehouse size={15} /></span>{t('Supply-Demand Analysis')}</div>
            <strong>{t('Regional balance')}</strong>
            <div className="farm-card-meta">{t('Supply')} {formatValue(totalSupply, ' t/day')} · {t('Demand')} {formatValue(totalDemand, ' t/day')}</div>
            <div className="farm-card-trend">{t('Surplus / shortage')} <b>{gap == null ? '—' : `${gap >= 0 ? '+' : ''}${formatValue(gap, ' t/day')}`}</b></div>
          </article>
        </div>
        <div className="farm-scene-caption"><span className="live-dot" /> {t('Live farm-to-market data')}</div>
      </div>

      {popup && (
        <div className="garden-popup-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPopup(''); }}>
          <section className="garden-popup farm-marker-popup" role="dialog" aria-modal="true" aria-labelledby="farm-marker-title">
            <button className="garden-popup-close" aria-label={t('Close popup')} onClick={() => setPopup('')}><X size={18} /></button>
            <div className="garden-popup-icon">{popup === 'farm' ? <Leaf size={20} /> : popup === 'storage' ? <Warehouse size={20} /> : <MapPin size={20} />}</div>
            <h2 id="farm-marker-title">{t(popup === 'farm' ? 'Farm' : popup === 'storage' ? 'Storage' : 'Market')}</h2>
            <p>{popup === 'farm'
              ? t(`Selected crop: ${commodity || '—'}. Choose your crop and district above to view matching market data.`)
              : popup === 'storage'
                ? t('Storage and arrivals help explain local supply. Current regional arrivals are shown in Market Intelligence.')
                : t(`${market || activeMarket?.market || 'Selected market'} price and forecast are based on the available app data.`)}</p>
            <button className="landing-primary popup-action" onClick={() => { setPopup(''); onViewAnalytics?.(); }}>{t('View market analysis')} <ChevronRight size={16} /></button>
          </section>
        </div>
      )}
    </section>
  );
}
