import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { MapContainer, Marker, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useHoverWeather } from '../../hooks/useHoverWeather';
import type { BoundsBox } from '../../hooks/useViewportGrid';
import { useAppStore } from '../../store/appStore';
import type { MapStyleId } from '../../lib/types';
import { HoverTooltip } from '../HoverTooltip/HoverTooltip';
import { GridOverlay } from './GridOverlay';
import { RadarOverlay } from './RadarOverlay';

// Free, key-less tile sources (attribution shown in the map corner).
const ESRI_IMAGERY =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_LABELS =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const ESRI_TOPO =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';
const CARTO_DARK = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

const ESRI_ATTR = 'Imagery &copy; Esri, Maxar, Earthstar Geographics';
const CARTO_ATTR = '&copy; OpenStreetMap contributors &copy; CARTO';

const INDIA_MAX_BOUNDS = L.latLngBounds([0, 60], [42, 104]);

const PIN_ICON = L.divIcon({
  className: 'mausam-pin',
  html: `<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg">
    <path d="M17 1C8.2 1 1 8 1 16.8 1 28.6 17 43 17 43s16-14.4 16-26.2C33 8 25.8 1 17 1z" fill="#22d3ee" stroke="#0f172a" stroke-width="2"/>
    <circle cx="17" cy="16.5" r="6" fill="#0f172a"/></svg>`,
  iconSize: [34, 44],
  iconAnchor: [17, 43],
});

class MapErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#070b14] text-slate-300 text-sm p-6">
          Unable to load the map. Search and shared links still work.
        </div>
      );
    }
    return this.props.children;
  }
}

function BaseLayers({ style }: { style: MapStyleId }) {
  if (style === 'dark') {
    return <TileLayer key="dark" url={CARTO_DARK} attribution={CARTO_ATTR} subdomains="abcd" maxZoom={19} />;
  }
  if (style === 'terrain') {
    return <TileLayer key="topo" url={ESRI_TOPO} attribution="Tiles &copy; Esri" maxZoom={19} />;
  }
  return (
    <>
      <TileLayer key="imagery" url={ESRI_IMAGERY} attribution={ESRI_ATTR} maxZoom={19} maxNativeZoom={18} />
      {style === 'hybrid' && (
        <TileLayer key="labels" url={ESRI_LABELS} maxZoom={19} maxNativeZoom={18} zIndex={250} />
      )}
    </>
  );
}

interface BridgeProps {
  onHoverMove: (lat: number, lng: number, x: number, y: number) => void;
  onHoverLeave: () => void;
  onBoundsUpdate: (b: BoundsBox) => void;
}

function MapEventBridge({ onHoverMove, onHoverLeave, onBoundsUpdate }: BridgeProps) {
  const map = useMap();
  const { selectedPoint, selectedZoom, introDone, setMapViewport, selectPoint } = useAppStore();
  const lastTargetRef = useRef('');

  const report = useCallback(() => {
    const b = map.getBounds();
    const c = map.getCenter();
    setMapViewport({ lat: c.lat, lng: c.lng }, map.getZoom());
    onBoundsUpdate({ north: b.getNorth(), east: b.getEast(), south: b.getSouth(), west: b.getWest() });
  }, [map, setMapViewport, onBoundsUpdate]);

  useMapEvents({
    mousemove(e) {
      const ev = e.originalEvent;
      onHoverMove(e.latlng.lat, e.latlng.lng, ev.clientX, ev.clientY);
    },
    mouseout() {
      onHoverLeave();
    },
    click(e) {
      onHoverLeave();
      selectPoint({ lat: e.latlng.lat, lng: e.latlng.lng }, map.getZoom());
    },
    moveend: report,
    zoomend: report,
  });

  // Initial viewport report + first-open fly-in from space to India.
  useEffect(() => {
    report();
    if (introDone || selectedPoint) return;
    map.setView([22.5, 79], 3, { animate: false });
    const t = window.setTimeout(() => map.flyTo([22.5, 79], 5, { duration: 2.2 }), 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  useEffect(() => {
    if (!selectedPoint) return;
    const key = `${selectedPoint.lat.toFixed(4)},${selectedPoint.lng.toFixed(4)},${selectedZoom}`;
    if (lastTargetRef.current === key) return;
    lastTargetRef.current = key;
    const z = Math.max(map.getZoom(), selectedZoom);
    map.flyTo([selectedPoint.lat, selectedPoint.lng], z, { duration: 0.8 });
  }, [map, selectedPoint, selectedZoom]);

  return null;
}

export function IndiaMap() {
  const { mapStyle, overlays, selectedPoint, mapZoom, language, mapCenter } = useAppStore();
  const [bounds, setBounds] = useState<BoundsBox | null>(null);
  const { hover, handleMapMove, clearHover } = useHoverWeather(mapZoom, language);
  const handleBoundsUpdate = useCallback((b: BoundsBox) => setBounds(b), []);

  return (
    <MapErrorBoundary>
      <div className="relative z-0 isolate w-full h-full" onMouseLeave={clearHover}>
        <MapContainer
          center={[mapCenter.lat, mapCenter.lng]}
          zoom={mapZoom}
          minZoom={4}
          maxZoom={18}
          maxBounds={INDIA_MAX_BOUNDS}
          maxBoundsViscosity={0.8}
          zoomControl={false}
          worldCopyJump={false}
          className="w-full h-full bg-[#070b14]"
        >
          <BaseLayers style={mapStyle} />
          <ZoomControl position="bottomleft" />
          <MapEventBridge
            onHoverMove={handleMapMove}
            onHoverLeave={clearHover}
            onBoundsUpdate={handleBoundsUpdate}
          />
          <RadarOverlay enabled={overlays.rainRadar} />
          <GridOverlay
            bounds={bounds}
            heatDots={overlays.heatDots}
            windArrows={overlays.windArrows}
            alerts={overlays.alerts}
          />
          {selectedPoint && <Marker position={[selectedPoint.lat, selectedPoint.lng]} icon={PIN_ICON} />}
        </MapContainer>
        <HoverTooltip hover={hover} />
      </div>
    </MapErrorBoundary>
  );
}
