import { Navigation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cardinalDirection, formatWind } from '../../lib/units';
import { useAppStore } from '../../store/appStore';

interface WindCompassProps {
  windKmh: number;
  windGustKmh: number;
  windDirDeg: number;
}

export function WindCompass({ windKmh, windGustKmh, windDirDeg }: WindCompassProps) {
  const { t } = useTranslation();
  const windUnit = useAppStore((s) => s.windUnit);
  const cardinal = cardinalDirection(windDirDeg);

  return (
    <div className="bg-slate-950/50 border border-slate-800/70 rounded-2xl p-3.5 flex items-center justify-between gap-3">
      <div className="space-y-1">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {t('detail.wind')}
        </div>
        <div className="text-lg font-bold text-white">{formatWind(windKmh, windUnit)}</div>
        <div className="text-xs text-slate-300">
          {t('detail.gusts')}: {formatWind(windGustKmh, windUnit)} · {cardinal} ({Math.round(windDirDeg)}°)
        </div>
      </div>

      <div
        className="relative h-16 w-16 rounded-full border border-slate-700/80 bg-slate-900/70 flex items-center justify-center shrink-0"
        aria-label={`Wind direction ${cardinal}`}
      >
        <span className="absolute top-0.5 text-[9px] font-bold text-slate-400">N</span>
        <span className="absolute bottom-0.5 text-[9px] font-bold text-slate-500">S</span>
        <span className="absolute left-1 text-[9px] font-bold text-slate-500">W</span>
        <span className="absolute right-1 text-[9px] font-bold text-slate-500">E</span>
        <div
          className="transition-transform duration-500 text-cyan-300"
          style={{ transform: `rotate(${(windDirDeg + 180) % 360}deg)` }}
        >
          <Navigation size={20} fill="currentColor" />
        </div>
      </div>
    </div>
  );
}
