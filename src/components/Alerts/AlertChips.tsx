import {
  CloudLightning,
  CloudRain,
  CloudSnow,
  EyeOff,
  Flame,
  Snowflake,
  Sprout,
  Wind,
} from 'lucide-react';
import type { AlertSeverity, IndiaWeatherReport } from '../../lib/indiaWeather';

interface AlertChipsProps {
  report: IndiaWeatherReport;
}

function severityClasses(severity: AlertSeverity, tone: 'heat' | 'cold' | 'rain' | 'snow' | 'monsoon' | 'fog' | 'storm'): string {
  if (severity === 'extreme' || severity === 'severe') {
    if (tone === 'heat') return 'bg-red-500/25 border-red-400/60 text-red-100';
    if (tone === 'cold') return 'bg-sky-500/25 border-sky-300/60 text-sky-100';
    if (tone === 'snow') return 'bg-white/20 border-white/60 text-white';
    if (tone === 'rain') return 'bg-cyan-500/25 border-cyan-300/60 text-cyan-100';
    if (tone === 'storm') return 'bg-amber-500/25 border-amber-300/60 text-amber-100';
    return 'bg-rose-500/25 border-rose-400/60 text-rose-100';
  }
  if (tone === 'heat') return 'bg-orange-500/20 border-orange-400/45 text-orange-100';
  if (tone === 'cold') return 'bg-sky-400/20 border-sky-300/45 text-sky-100';
  if (tone === 'snow') return 'bg-slate-100/15 border-slate-200/45 text-white';
  if (tone === 'rain') return 'bg-cyan-500/20 border-cyan-400/45 text-cyan-100';
  if (tone === 'monsoon') return 'bg-emerald-600/25 border-emerald-400/45 text-emerald-100';
  if (tone === 'fog') return 'bg-slate-500/25 border-slate-300/45 text-slate-100';
  return 'bg-amber-500/20 border-amber-400/45 text-amber-100';
}

export function AlertChips({ report }: AlertChipsProps) {
  const chips: Array<{
    key: string;
    label: string;
    detail: string;
    severity: AlertSeverity;
    tone: 'heat' | 'cold' | 'rain' | 'snow' | 'monsoon' | 'fog' | 'storm';
    icon: JSX.Element;
  }> = [];

  if (report.cycloneHint.active) {
    chips.push({
      key: 'cyclone',
      label: report.cycloneHint.label,
      detail: report.cycloneHint.explanation,
      severity: report.cycloneHint.severity,
      tone: 'storm',
      icon: <Wind size={14} />,
    });
  }
  if (report.loo.active) {
    chips.push({
      key: 'loo',
      label: report.loo.label,
      detail: report.loo.explanation,
      severity: report.loo.severity,
      tone: 'heat',
      icon: <Flame size={14} />,
    });
  }
  if (report.heatwave.active) {
    chips.push({
      key: 'heatwave',
      label: report.heatwave.label,
      detail: report.heatwave.explanation,
      severity: report.heatwave.severity,
      tone: 'heat',
      icon: <Flame size={14} />,
    });
  }
  if (report.coldWave.active) {
    chips.push({
      key: 'coldwave',
      label: report.coldWave.label,
      detail: report.coldWave.explanation,
      severity: report.coldWave.severity,
      tone: 'cold',
      icon: <Snowflake size={14} />,
    });
  }
  if (report.coldDay.active) {
    chips.push({
      key: 'coldday',
      label: report.coldDay.label,
      detail: report.coldDay.explanation,
      severity: report.coldDay.severity,
      tone: 'cold',
      icon: <Snowflake size={14} />,
    });
  }
  if (report.snowfall.active) {
    chips.push({
      key: 'snow',
      label: report.snowfall.label,
      detail: report.snowfall.explanation,
      severity: report.snowfall.severity,
      tone: 'snow',
      icon: <CloudSnow size={14} />,
    });
  }
  if (report.thunderstorm.active) {
    chips.push({
      key: 'storm',
      label: report.thunderstorm.label,
      detail: report.thunderstorm.explanation,
      severity: report.thunderstorm.severity,
      tone: 'storm',
      icon: <CloudLightning size={14} />,
    });
  }
  if (report.rainfall.active) {
    chips.push({
      key: 'rain',
      label: report.rainfall.categoryLabel,
      detail: report.rainfall.explanation,
      severity: report.rainfall.severity,
      tone: 'rain',
      icon: <CloudRain size={14} />,
    });
  }
  if (report.fog.active) {
    chips.push({
      key: 'fog',
      label: report.fog.label,
      detail: report.fog.explanation,
      severity: report.fog.severity,
      tone: 'fog',
      icon: <EyeOff size={14} />,
    });
  }
  if (report.monsoon.active) {
    chips.push({
      key: 'monsoon',
      label: report.monsoon.label,
      detail: report.monsoon.explanation,
      severity: report.monsoon.severity,
      tone: 'monsoon',
      icon: <Sprout size={14} />,
    });
  }
  if (report.seaBreeze.active) {
    chips.push({
      key: 'seabreeze',
      label: report.seaBreeze.label,
      detail: report.seaBreeze.explanation,
      severity: report.seaBreeze.severity,
      tone: 'rain',
      icon: <Wind size={14} />,
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2" role="region" aria-label="Weather alerts">
      {chips.map((c) => (
        <div
          key={c.key}
          title={c.detail}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${severityClasses(
            c.severity,
            c.tone
          )}`}
        >
          {c.icon}
          <span>{c.label}</span>
        </div>
      ))}
    </div>
  );
}
