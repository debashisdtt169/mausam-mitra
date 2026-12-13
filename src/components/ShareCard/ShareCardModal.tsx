import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Copy, Download, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePointWeather } from '../../hooks/usePointWeather';
import { formatPrecip, formatTemp, formatWind } from '../../lib/units';
import { useAppStore } from '../../store/appStore';
import { AlertChips } from '../Alerts/AlertChips';
import { WeatherIcon } from '../Alerts/WeatherIcon';

export function ShareCardModal() {
  const { t } = useTranslation();
  const {
    shareOpen,
    setShareOpen,
    selectedPoint,
    selectedZoom,
    language,
    tempUnit,
    windUnit,
    precipUnit,
  } = useAppStore();

  const { data } = usePointWeather(shareOpen ? selectedPoint : null, selectedZoom, language);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  if (!shareOpen || !selectedPoint || !data) return null;

  const shareUrl = `${window.location.origin}/?lat=${selectedPoint.lat.toFixed(
    4
  )}&lng=${selectedPoint.lng.toFixed(4)}&z=${Math.round(selectedZoom)}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        width: 1200,
        height: 630,
        pixelRatio: 1,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `mausam-mitra-${data.place.displayName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('detail.shareCard')}
    >
      <div className="glass-panel rounded-2xl max-w-3xl w-full p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">{t('detail.shareCard')}</h2>
          <button
            type="button"
            onClick={() => setShareOpen(false)}
            aria-label={t('detail.close')}
            className="h-11 w-11 rounded-xl bg-slate-800/70 text-slate-200 flex items-center justify-center hover:bg-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {/* Preview wrapper scales down cleanly while export node stays exact 1200x630 */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <div
            ref={cardRef}
            style={{
              width: 1200,
              height: 630,
              background:
                'radial-gradient(circle at 18% 20%, rgba(34,211,238,0.22), transparent 45%), radial-gradient(circle at 82% 80%, rgba(251,146,60,0.18), transparent 48%), #070b14',
            }}
            className="p-12 flex flex-col justify-between text-white select-none"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
                  {t('appName')} · {t('appTagline')}
                </div>
                <h3 className="text-4xl font-bold mt-2">{data.place.displayName}</h3>
                <div className="text-base text-slate-400 mt-1">
                  {data.weather.lat.toFixed(2)}°N, {data.weather.lng.toFixed(2)}°E ·{' '}
                  {t(`seasons.${data.intelligence.season.id}`)}
                </div>
              </div>
              <WeatherIcon
                code={data.weather.current.weatherCode}
                isDay={data.weather.current.isDay}
                size={88}
              />
            </div>

            <div className="flex items-end justify-between gap-8">
              <div className="space-y-4 max-w-2xl">
                <div className="flex items-baseline gap-6">
                  <span className="text-8xl font-bold tracking-tight">
                    {formatTemp(data.weather.current.tempC, tempUnit)}
                  </span>
                  <div className="text-xl text-slate-300">
                    <div>
                      {t('detail.feelsLike')}{' '}
                      {formatTemp(data.weather.current.feelsLikeC, tempUnit)}
                    </div>
                    <div className="text-cyan-300 font-medium">
                      {data.weather.current.conditionText}
                    </div>
                  </div>
                </div>
                <p className="text-xl text-slate-200">{data.intelligence.summarySentence}</p>
                <AlertChips report={data.intelligence} />
              </div>

              <div className="grid grid-cols-2 gap-4 bg-slate-900/75 border border-slate-700/60 rounded-2xl p-5 min-w-[320px] text-base">
                <div>
                  <div className="text-xs text-slate-400">{t('hover.rainChance')}</div>
                  <div className="font-bold text-cyan-300">
                    {Math.round(data.weather.current.precipProb)}% (
                    {formatPrecip(data.weather.current.precip24hMm, precipUnit)})
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">{t('detail.wind')}</div>
                  <div className="font-bold">
                    {formatWind(data.weather.current.windKmh, windUnit)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">{t('detail.humidity')}</div>
                  <div className="font-bold">{Math.round(data.weather.current.humidity)}%</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">{t('detail.airQuality')}</div>
                  <div className="font-bold">
                    {data.weather.airQuality ? `${data.weather.airQuality.aqi} AQI` : '—'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm text-slate-400 border-t border-slate-800 pt-4">
              <span>{t('footer.sources')}</span>
              <span>{t('footer.builtBy')}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition"
          >
            {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
            <span>{copied ? t('detail.linkCopied') : t('detail.copyLink')}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition disabled:opacity-60"
          >
            <Download size={16} />
            <span>{t('detail.downloadPng')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
