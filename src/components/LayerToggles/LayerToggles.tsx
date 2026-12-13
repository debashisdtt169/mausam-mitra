import { AlertTriangle, CloudRain, Layers, Thermometer, Wind } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore, type ActiveOverlays } from '../../store/appStore';
import type { MapStyleId } from '../../lib/types';

const MAP_STYLES: MapStyleId[] = ['hybrid', 'satellite', 'terrain', 'dark'];

export function LayerToggles() {
  const { t } = useTranslation();
  const { mapStyle, setMapStyle, overlays, toggleOverlay } = useAppStore();

  const overlayChips: Array<{
    key: keyof ActiveOverlays;
    label: string;
    icon: JSX.Element;
    activeClass: string;
  }> = [
    {
      key: 'rainRadar',
      label: t('overlays.rainRadar'),
      icon: <CloudRain size={14} />,
      activeClass: 'bg-cyan-500/25 border-cyan-400/50 text-cyan-100',
    },
    {
      key: 'heatDots',
      label: t('overlays.heatDots'),
      icon: <Thermometer size={14} />,
      activeClass: 'bg-orange-500/25 border-orange-400/50 text-orange-100',
    },
    {
      key: 'windArrows',
      label: t('overlays.windArrows'),
      icon: <Wind size={14} />,
      activeClass: 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100',
    },
    {
      key: 'alerts',
      label: t('overlays.alerts'),
      icon: <AlertTriangle size={14} />,
      activeClass: 'bg-amber-500/25 border-amber-400/50 text-amber-100',
    },
  ];

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-2">
      {/* Map Style switcher */}
      <div
        className="glass-panel rounded-2xl p-1 flex items-center gap-1"
        role="group"
        aria-label="Map style"
      >
        <Layers size={14} className="text-slate-400 mx-1.5 hidden sm:block" />
        {MAP_STYLES.map((style) => (
          <button
            key={style}
            type="button"
            onClick={() => setMapStyle(style)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium min-h-[36px] transition ${
              mapStyle === style
                ? 'bg-white/15 text-white border border-white/20'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {t(`mapStyles.${style}`)}
          </button>
        ))}
      </div>

      {/* Overlay chips */}
      <div className="flex flex-wrap justify-end gap-1.5">
        {overlayChips.map((chip) => {
          const active = overlays[chip.key];
          return (
            <button
              key={chip.key}
              type="button"
              aria-pressed={active}
              onClick={() => toggleOverlay(chip.key)}
              className={`glass-chip rounded-full px-3 py-1.5 min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium transition ${
                active ? chip.activeClass : 'text-slate-300 hover:text-white'
              }`}
            >
              {chip.icon}
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
