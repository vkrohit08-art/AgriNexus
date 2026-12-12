import React from 'react';
import { Leaf, X } from 'lucide-react';
import { useTranslation } from '../../i18n';

export default function Sidebar({
  navItems,
  activeTab,
  onSelectTab,
  sidebarOpen,
  onClose,
  backendStatus,
}) {
  const { t } = useTranslation();
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#dce8d4] bg-[#eaf3e2] text-[#33473a] transition-transform duration-200 lg:static lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between border-b border-[#dce8d4] px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#29b982] text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-wider text-white">
              AGRI <span className="text-[#21875b]">NEXUS</span>
            </div>
            <div className="text-[10px] text-slate-500">{t('Simple Market Helper')}</div>
          </div>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-800 lg:hidden">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                onClose();
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                active
                  ? 'bg-[#d8efca] text-[#236b49] border border-[#b6d6a7] font-semibold shadow-sm'
                  : 'border border-transparent text-slate-600 hover:bg-white/70 hover:text-[#236b49]'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#21875b]' : 'text-[#73917a]'}`} />
              <span className="truncate">{t(item.label)}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#dce8d4] p-3 text-[11px]">
        <div className="flex items-center justify-between text-slate-500">
          <span>{t('Backend API')}</span>
          <span className={backendStatus === 'connected' ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-600'}>
            {backendStatus === 'connected' ? t('● Connected') : t('● Offline')}
          </span>
        </div>
      </div>
    </aside>
  );
}
