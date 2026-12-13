import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModelComparisonRow } from '../../lib/types';
import { formatPrecip, formatTemp, formatWind } from '../../lib/units';
import { useAppStore } from '../../store/appStore';

interface CompareModelsProps {
  models: ModelComparisonRow[];
}

export function CompareModels({ models }: CompareModelsProps) {
  const { t } = useTranslation();
  const { tempUnit, windUnit, precipUnit } = useAppStore();
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-slate-950/50 border border-slate-800/70 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-3.5 py-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-300 hover:bg-white/5 transition min-h-[44px]"
      >
        <span>{t('detail.compareModels')}</span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="text-[11px] text-slate-400 border-b border-slate-800">
                <th className="py-1.5 pr-2 font-medium">{t('detail.model')}</th>
                <th className="py-1.5 px-2 font-medium">{t('detail.temp')}</th>
                <th className="py-1.5 px-2 font-medium">{t('detail.rainProb')}</th>
                <th className="py-1.5 px-2 font-medium">{t('detail.rain24h')}</th>
                <th className="py-1.5 pl-2 font-medium">{t('detail.wind')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {models.map((m) => (
                <tr key={m.model} className="text-slate-200">
                  <td className="py-2 pr-2 font-medium text-white whitespace-nowrap">{m.model}</td>
                  <td className="py-2 px-2">
                    {m.tempC !== null ? formatTemp(m.tempC, tempUnit, 1) : '—'}
                  </td>
                  <td className="py-2 px-2 text-cyan-300">
                    {m.precipProb !== null ? `${Math.round(m.precipProb)}%` : '—'}
                  </td>
                  <td className="py-2 px-2">
                    {m.precip24hMm !== null ? formatPrecip(m.precip24hMm, precipUnit) : '—'}
                  </td>
                  <td className="py-2 pl-2">
                    {m.windKmh !== null ? formatWind(m.windKmh, windUnit) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
