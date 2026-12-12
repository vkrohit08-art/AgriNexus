import React from 'react';
import { Leaf, MapPin, Menu, RefreshCw } from 'lucide-react';
import { useTranslation } from '../../i18n';

export default function NavigationBar({
  onToggleSidebar,
  crops,
  markets,
  commodity,
  market,
  onCommodityChange,
  onMarketChange,
  backendStatus,
}) {
  const { language, setLanguage, t } = useTranslation();
  return (
    <header className="sticky top-0 z-30 border-b border-[#dce8d4] bg-[#f4f8ee]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-7">
        <div className="flex items-center gap-3">
          <button onClick={onToggleSidebar} aria-label="Open navigation menu" className="rounded-xl border border-[#d6e3ce] bg-white p-2 text-[#28734e] shadow-sm lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d9efca] text-[#21875b] lg:hidden">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-extrabold tracking-tight text-[#25392d]">{t('Farmer')}</p>
            <p className="text-sm text-slate-500">{t('Here is your crop market update')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-1 rounded-xl border border-[#dce8d4] bg-white px-2.5 py-2 shadow-sm">
            <span className="sr-only">Language / ಭಾಷೆ</span>
            <select aria-label="Select language / ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ" value={language} onChange={(event) => setLanguage(event.target.value)} className="bg-transparent text-xs font-bold text-[#28734e] outline-none">
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ</option>
              <option value="hi">हिन्दी</option>
            </select>
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-[#dce8d4] bg-white px-3 py-2 shadow-sm">
            <Leaf className="h-4 w-4 text-[#21875b]" />
            <span className="text-xs font-semibold text-slate-500">{t('Crop')}</span>
            <select aria-label="Choose crop" value={commodity} onChange={(e) => onCommodityChange(e.target.value)} className="max-w-32 bg-transparent text-sm font-bold text-[#25392d] outline-none">
              {crops.map((crop) => <option key={crop} value={crop}>{t(crop)}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-[#dce8d4] bg-white px-3 py-2 shadow-sm">
            <MapPin className="h-4 w-4 text-[#21875b]" />
            <span className="text-xs font-semibold text-slate-500">{t('District')}</span>
            <select aria-label="Choose district" value={market} onChange={(e) => onMarketChange(e.target.value)} className="max-w-36 bg-transparent text-sm font-bold text-[#25392d] outline-none">
              {markets.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold ${backendStatus === 'connected' ? 'bg-[#e1f3df] text-[#28734e]' : 'bg-white text-slate-500'}`}>
            <RefreshCw className="h-3.5 w-3.5" /> {backendStatus === 'connected' ? t('Market data ready') : t('Checking market data')}
          </span>
        </div>
      </div>
    </header>
  );
}
