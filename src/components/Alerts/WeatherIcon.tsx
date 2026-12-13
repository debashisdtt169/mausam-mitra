import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  iconUri?: string;
  size?: number;
  className?: string;
}

export function getConditionAccent(code: number, tempC: number): {
  hex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
} {
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {
      hex: '#f8fafc',
      bgClass: 'bg-slate-100/15',
      textClass: 'text-white',
      borderClass: 'border-slate-200/40',
    };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99)) {
    return {
      hex: '#22d3ee',
      bgClass: 'bg-cyan-500/15',
      textClass: 'text-cyan-300',
      borderClass: 'border-cyan-400/40',
    };
  }
  if (tempC >= 37) {
    return {
      hex: '#fb923c',
      bgClass: 'bg-orange-500/15',
      textClass: 'text-orange-300',
      borderClass: 'border-orange-400/40',
    };
  }
  if (tempC <= 10) {
    return {
      hex: '#7dd3fc',
      bgClass: 'bg-sky-400/15',
      textClass: 'text-sky-200',
      borderClass: 'border-sky-300/40',
    };
  }
  return {
    hex: '#34d399',
    bgClass: 'bg-emerald-500/15',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/35',
  };
}

export function WeatherIcon({
  code,
  isDay = true,
  iconUri,
  size = 24,
  className = '',
}: WeatherIconProps) {
  if (iconUri) {
    return (
      <img
        src={iconUri}
        alt=""
        width={size}
        height={size}
        className={`object-contain shrink-0 ${className}`}
        loading="lazy"
      />
    );
  }

  if (code >= 95 && code <= 99) {
    return <CloudLightning size={size} className={`text-amber-300 shrink-0 ${className}`} />;
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return <CloudSnow size={size} className={`text-white shrink-0 ${className}`} />;
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain size={size} className={`text-cyan-300 shrink-0 ${className}`} />;
  }
  if (code === 45 || code === 48) {
    return <CloudFog size={size} className={`text-slate-300 shrink-0 ${className}`} />;
  }
  if (code === 3) {
    return <Cloud size={size} className={`text-slate-300 shrink-0 ${className}`} />;
  }
  if (code === 1 || code === 2) {
    return isDay ? (
      <CloudSun size={size} className={`text-amber-300 shrink-0 ${className}`} />
    ) : (
      <Cloud size={size} className={`text-slate-300 shrink-0 ${className}`} />
    );
  }
  return isDay ? (
    <Sun size={size} className={`text-orange-300 shrink-0 ${className}`} />
  ) : (
    <Moon size={size} className={`text-sky-200 shrink-0 ${className}`} />
  );
}
