import { CloudSnow, Droplets } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DailyWeatherPoint } from '../../lib/types';
import { formatDayIst, formatPrecip, formatTemp } from '../../lib/units';
import { useAppStore } from '../../store/appStore';
import { WeatherIcon } from '../Alerts/WeatherIcon';

interface TenDayForecastProps {
  days: DailyWeatherPoint[];
}

export function TenDayForecast({ days }: TenDayForecastProps) {
  const { t } = useTranslation();
  const { tempUnit, precipUnit, language } = useAppStore();

  if (days.length === 0) return null;

  const globalMin = Math.min(...days.map((d) => d.minTempC));
  const globalMax = Math.max(...days.map((d) => d.maxTempC));
  const span = Math.max(globalMax - globalMin, 1);

  const locale = language === 'hi' ? 'hi-IN' : language === 'bn' ? 'bn-IN' : 'en-IN';

  return (
    <div className="bg-slate-950/50 border border-slate-800/70 rounded-2xl p-3.5 space-y-2.5">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
        {t('detail.tenDayForecast')}
      </h3>

      <div className="divide-y divide-slate-800/60">
        {days.map((day, idx) => {
          const leftPct = ((day.minTempC - globalMin) / span) * 100;
          const widthPct = Math.max(((day.maxTempC - day.minTempC) / span) * 100, 8);
          return (
            <div
              key={`${day.dateIso}-${idx}`}
              className="py-2 flex items-center gap-2.5 text-xs"
            >
              <div className="w-24 shrink-0 text-slate-200 font-medium truncate">
                {formatDayIst(`${day.dateIso}T12:00:00+05:30`, locale)}
              </div>

              <WeatherIcon
                code={day.weatherCode}
                iconUri={day.iconUri}
                size={18}
              />

              <div className="w-20 shrink-0 flex items-center gap-1.5 text-[11px]">
                {day.snowCm > 0.1 ? (
                  <span className="inline-flex items-center gap-0.5 text-white font-medium">
                    <CloudSnow size={12} />
                    {day.snowCm.toFixed(1)} cm
                  </span>
                ) : day.precipMm > 0.1 || day.precipProb >= 20 ? (
                  <span className="inline-flex items-center gap-0.5 text-cyan-300 font-medium">
                    <Droplets size={12} />
                    {day.precipMm >= 0.5
                      ? formatPrecip(day.precipMm, precipUnit)
                      : `${Math.round(day.precipProb)}%`}
                  </span>
                ) : (
                  <span className="text-slate-500">—</span>
                )}
              </div>

              <div className="w-10 text-right text-slate-400 shrink-0">
                {formatTemp(day.minTempC, tempUnit)}
              </div>

              <div className="flex-1 h-1.5 bg-slate-800 rounded-full relative overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 rounded-full"
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    background: 'linear-gradient(90deg, #38bdf8, #fb923c)',
                  }}
                />
              </div>

              <div className="w-10 text-left text-white font-semibold shrink-0">
                {formatTemp(day.maxTempC, tempUnit)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
