import { Droplets } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { HoverState } from '../../hooks/useHoverWeather';
import { formatTemp } from '../../lib/units';
import { useAppStore } from '../../store/appStore';
import { WeatherIcon } from '../Alerts/WeatherIcon';

interface HoverTooltipProps {
  hover: HoverState | null;
}

export function HoverTooltip({ hover }: HoverTooltipProps) {
  const { t } = useTranslation();
  const tempUnit = useAppStore((s) => s.tempUnit);

  if (!hover) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const left = Math.min(Math.max(12, hover.x + 18), vw - 260);
  const top = Math.min(Math.max(12, hover.y - 18), vh - 165);

  return (
    <div
      className="pointer-events-none fixed z-30 w-60 glass-panel rounded-2xl p-3 text-slate-100 transition-opacity duration-150"
      style={{ left, top }}
      role="status"
      aria-live="polite"
    >
      {hover.loading && !hover.data ? (
        <div className="space-y-2 animate-pulse">
          <div className="h-3.5 w-36 bg-slate-700/70 rounded" />
          <div className="h-6 w-20 bg-slate-700/70 rounded" />
          <div className="h-2.5 w-28 bg-slate-800/70 rounded" />
        </div>
      ) : hover.data ? (
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-white line-clamp-2 leading-snug">
              {hover.data.placeName}
            </span>
            <WeatherIcon
              code={hover.data.weatherCode}
              isDay={hover.data.isDay}
              iconUri={hover.data.iconUri}
              size={22}
            />
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold tracking-tight text-white">
              {formatTemp(hover.data.tempC, tempUnit)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-cyan-300 font-medium">
              <Droplets size={13} />
              {t('hover.rainChance')} {Math.round(hover.data.precipProb)}%
            </span>
          </div>

          <div className="text-[11px] text-slate-300 truncate">{hover.data.conditionText}</div>

          {hover.data.activeAlert && (
            <div className="pt-0.5">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/25 border border-amber-400/50 text-amber-100">
                {hover.data.activeAlert.label}
              </span>
            </div>
          )}

          <div className="text-[10px] text-slate-400 pt-0.5">{t('hover.tapHint')}</div>
        </div>
      ) : null}
    </div>
  );
}
