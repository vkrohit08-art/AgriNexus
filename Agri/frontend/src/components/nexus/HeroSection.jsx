import React, { useState } from 'react';
import { ArrowRight, BarChart3, Leaf, Sparkles, X } from 'lucide-react';
import { useTranslation } from '../../i18n';

const cropTips = {
  onion: 'Compare today’s mandi prices and estimated transport costs before choosing where to sell.',
  tomato: 'Tomatoes are perishable. Check nearby prices and plan a quick route to market.',
  potato: 'Compare market prices for your harvest quantity to estimate your net earnings.',
  rice: 'Check current market prices and compare nearby buyers before taking your crop to market.',
  maize: 'Compare district prices and transport costs to find a suitable market for your maize.',
};

export default function HeroSection({ onExploreDashboard, onViewAnalytics, crops = [] }) {
  const [popup, setPopup] = useState('');
  const { t } = useTranslation();
  const cropList = crops.length ? crops : ['Onion', 'Tomato', 'Potato', 'Rice', 'Maize'];
  const selectedCrop = cropList.find((crop) => crop.toLowerCase() === popup.toLowerCase()) || popup;

  return (
    <section className="landing-hero">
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

      <div className="garden-scene">
        <div className="garden-orbit garden-orbit-one" />
        <div className="garden-orbit garden-orbit-two" />
        <div className="crop-picker-card">
          <div className="crop-picker-heading"><span><Leaf size={14} /> {t('Your crops')}</span><small>{t('Tap a crop for details')}</small></div>
          <div className="crop-picker-list">
            {cropList.map((crop) => (
              <button key={crop} type="button" onClick={() => setPopup(crop)} className="crop-picker-item">
                <span className="crop-leaf-icon"><Leaf size={13} /></span>{t(crop)}<ArrowRight size={12} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {popup && (
        <div className="garden-popup-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPopup(''); }}>
          <section className="garden-popup" role="dialog" aria-modal="true" aria-labelledby="garden-popup-title">
            <button className="garden-popup-close" aria-label="Close popup" onClick={() => setPopup('')}><X size={18} /></button>
            <div className="garden-popup-icon"><Leaf size={20} /></div>
            <h2 id="garden-popup-title">{t(selectedCrop)} {t('market helper')}</h2>
            <p>{t(cropTips[popup.toLowerCase()] || `Check the latest ${selectedCrop} prices for your district and compare nearby markets before selling.`)}</p>
            <div className="garden-popup-tip">{t('Choose your district and quantity to compare estimated earnings after transport.')}</div>
            <button className="landing-primary popup-action" onClick={() => { setPopup(''); onViewAnalytics?.(); }}>{t('Explore crop prices')} <ArrowRight size={16} /></button>
          </section>
        </div>
      )}
    </section>
  );
}
