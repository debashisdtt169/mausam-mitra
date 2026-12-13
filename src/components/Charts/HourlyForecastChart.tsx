import {
  Bar,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import type { HourlyWeatherPoint } from '../../lib/types';
import { convertTempValue, formatShortHourIst } from '../../lib/units';
import { useAppStore } from '../../store/appStore';

interface HourlyForecastChartProps {
  hours: HourlyWeatherPoint[];
}

export function HourlyForecastChart({ hours }: HourlyForecastChartProps) {
  const { t } = useTranslation();
  const tempUnit = useAppStore((s) => s.tempUnit);

  const chartData = hours.slice(0, 48).map((h) => ({
    label: formatShortHourIst(h.timeIso),
    temp: convertTempValue(h.tempC, tempUnit),
    rainProb: Math.round(h.precipProb),
    precipMm: h.precipMm,
  }));

  return (
    <div className="bg-slate-950/50 border border-slate-800/70 rounded-2xl p-3.5 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          {t('detail.next48Hours')}
        </h3>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-orange-400" />
            °{tempUnit}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-cyan-400/70" />
            {t('detail.rainProb')}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto custom-scroll pb-1">
        <div style={{ width: Math.max(540, chartData.length * 24), height: 170 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <XAxis
                dataKey="label"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval={2}
              />
              <YAxis
                yAxisId="temp"
                tick={{ fill: '#cbd5e1', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                domain={['auto', 'auto']}
              />
              <YAxis yAxisId="rain" orientation="right" domain={[0, 100]} hide />
              <Tooltip
                contentStyle={{
                  background: 'rgba(9, 14, 27, 0.92)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  borderRadius: 12,
                  fontSize: 12,
                  color: '#f8fafc',
                }}
              />
              <Bar
                yAxisId="rain"
                dataKey="rainProb"
                name={t('detail.rainProb')}
                fill="rgba(34, 211, 238, 0.38)"
                radius={[4, 4, 0, 0]}
                barSize={10}
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="temp"
                name={`${t('detail.temp')} (°${tempUnit})`}
                stroke="#fb923c"
                strokeWidth={2.2}
                dot={false}
                activeDot={{ r: 4, fill: '#fb923c' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
