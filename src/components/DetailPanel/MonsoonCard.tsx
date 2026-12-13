import { Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { MonsoonStatusResult } from '../../lib/indiaWeather';
import { formatPrecip } from '../../lib/units';
import { useAppStore } from '../../store/appStore';

interface MonsoonCardProps {
  monsoon: MonsoonStatusResult;
  last7DaysRainMm: number;
  normalWeekRainMm: number;
}

export function MonsoonCard({
  monsoon,
  last7DaysRainMm,
  normalWeekRainMm,
}: MonsoonCardProps) {
  const { t } = useTranslation();
  const precipUnit = useAppStore((s) => s.precipUnit);

  const pct =
    monsoon.seasonNormalMm > 0
      ? Math.min(180, Math.round((monsoon.seasonToDateMm / monsoon.seasonNormalMm) * 100))
      : 0;

  return (
    <div className="bg-slate-950/50 border border-slate-800/70 rounded-2xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sprout size={15} className="text-emerald-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {t('detail.monsoonSeasonCard')}
          </h3>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
          {monsoon.label}
        </span>
      </div>

      <p className="text-xs text-slate-300">{monsoon.explanation}</p>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-slate-900/60 rounded-xl p-2.5">
          <div className="text-[11px] text-slate-400">{t('detail.last7Days')}</div>
          <div className="text-sm font-semibold text-cyan-200">
            {formatPrecip(last7DaysRainMm, precipUnit)}
          </div>
        </div>
        <div className="bg-slate-900/60 rounded-xl p-2.5">
          <div className="text-[11px] text-slate-400">{t('detail.normal7Days')}</div>
          <div className="text-sm font-semibold text-slate-200">
            {formatPrecip(normalWeekRainMm, precipUnit)}
          </div>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-slate-400">
          <span>
            {t('detail.seasonToDate')}: {formatPrecip(monsoon.seasonToDateMm, precipUnit)}
          </span>
          <span>
            {t('detail.seasonNormal')}: {formatPrecip(monsoon.seasonNormalMm, precipUnit)} ({pct}%)
          </span>
        </div>
        <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(100, pct)}%`,
              background:
                pct >= 110
                  ? 'linear-gradient(90deg, #10b981, #22d3ee)'
                  : pct >= 80
                  ? '#10b981'
                  : '#f59e0b',
            }}
          />
        </div>
      </div>
    </div>
  );
}
