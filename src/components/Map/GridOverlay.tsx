import { Fragment } from 'react';
import { CircleMarker, Marker, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import { useViewportGrid, type BoundsBox } from '../../hooks/useViewportGrid';
import { formatTemp } from '../../lib/units';
import { useAppStore } from '../../store/appStore';

interface GridOverlayProps {
  bounds: BoundsBox | null;
  heatDots: boolean;
  windArrows: boolean;
  alerts: boolean;
}

function tempToColor(tempC: number): string {
  if (tempC >= 42) return '#ef4444';
  if (tempC >= 36) return '#f97316';
  if (tempC >= 28) return '#f59e0b';
  if (tempC >= 18) return '#10b981';
  if (tempC >= 8) return '#38bdf8';
  return '#e2e8f0';
}

function heatIcon(color: string, label: string) {
  return L.divIcon({
    className: 'mausam-heat',
    html: `<div style="width:30px;height:30px;border-radius:50%;background:${color};opacity:.85;border:1.5px solid #0f172a;display:flex;align-items:center;justify-content:center;color:#fff;font:700 10px Inter,sans-serif;text-shadow:0 1px 2px #0008">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function arrowIcon(rotationDeg: number, size: number) {
  return L.divIcon({
    className: 'mausam-wind',
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="transform:rotate(${rotationDeg}deg)"><path d="M12 2 L19 20 L12 15.5 L5 20 Z" fill="#34d399" stroke="#064e3b" stroke-width="1.2"/></svg>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function GridOverlay({ bounds, heatDots, windArrows, alerts }: GridOverlayProps) {
  const tempUnit = useAppStore((s) => s.tempUnit);
  const selectPoint = useAppStore((s) => s.selectPoint);
  const needGrid = heatDots || windArrows || alerts;
  const { data: points } = useViewportGrid(bounds, needGrid);

  if (!points || !needGrid) return null;

  return (
    <>
      {points.map((pt) => {
        const pos: [number, number] = [pt.lat, pt.lng];
        const onClick = { click: () => selectPoint({ lat: pt.lat, lng: pt.lng }) };
        const isHot = pt.tempC >= 42;
        const isHeavyRain = pt.precipProb >= 75;
        const isStorm = pt.weatherCode >= 95;
        const key = `${pt.lat.toFixed(3)},${pt.lng.toFixed(3)}`;
        return (
          <Fragment key={key}>
            {heatDots && (
              <Marker
                position={pos}
                icon={heatIcon(tempToColor(pt.tempC), formatTemp(pt.tempC, tempUnit).replace(/°[CF]/, '°'))}
                eventHandlers={onClick}
                zIndexOffset={100}
              />
            )}
            {windArrows && (
              <Marker
                position={pos}
                icon={arrowIcon((pt.windDirDeg + 180) % 360, Math.round(Math.max(16, Math.min(30, pt.windKmh * 1.1))))}
                eventHandlers={onClick}
                zIndexOffset={200}
              />
            )}
            {alerts && (isHot || isHeavyRain || isStorm) && (
              <CircleMarker
                center={pos}
                radius={8}
                pathOptions={{
                  color: '#ffffff',
                  weight: 1.5,
                  fillColor: isStorm ? '#f59e0b' : isHot ? '#ef4444' : '#22d3ee',
                  fillOpacity: 0.9,
                }}
                eventHandlers={onClick}
              >
                <Tooltip direction="top">
                  {isStorm
                    ? 'Thunderstorm signal'
                    : isHot
                    ? `Heat hotspot (${formatTemp(pt.tempC, tempUnit)})`
                    : `High rain chance (${Math.round(pt.precipProb)}%)`}
                </Tooltip>
              </CircleMarker>
            )}
          </Fragment>
        );
      })}
    </>
  );
}
