import { useEffect, useState } from 'react';
import { TileLayer } from 'react-leaflet';

interface RainViewerResponse {
  host?: string;
  radar?: { past?: Array<{ time: number; path: string }> };
}

export function RadarOverlay({ enabled }: { enabled: boolean }) {
  const [frames, setFrames] = useState<string[]>([]);
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetch('https://api.rainviewer.com/public/weather-maps.json')
      .then((r) => r.json())
      .then((data: RainViewerResponse) => {
        if (cancelled) return;
        const host = data.host ?? 'https://tilecache.rainviewer.com';
        const past = (data.radar?.past ?? []).slice(-6);
        setFrames(past.map((p) => `${host}${p.path}/256/{z}/{x}/{y}/2/1_1.png`));
        setFrameIdx(Math.max(0, past.length - 1));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || frames.length <= 1) return;
    const timer = window.setInterval(() => setFrameIdx((i) => (i + 1) % frames.length), 950);
    return () => window.clearInterval(timer);
  }, [enabled, frames]);

  if (!enabled || frames.length === 0) return null;
  const url = frames[frameIdx] ?? frames[0]!;
  return (
    <TileLayer
      key={url}
      url={url}
      opacity={0.65}
      maxNativeZoom={7}
      maxZoom={18}
      zIndex={400}
      attribution="Radar &copy; RainViewer"
    />
  );
}
