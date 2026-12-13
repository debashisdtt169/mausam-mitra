import { CheckCircle2, KeyRound, RefreshCw, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/appStore';
import type { LanguageCode } from '../../lib/types';

export function SetupScreen() {
  const { t, i18n } = useTranslation();
  const { language, setLanguage } = useAppStore();
  const apis = t('setup.apis', { returnObjects: true }) as string[];

  const handleLanguage = (lang: LanguageCode) => {
    setLanguage(lang);
    i18n.changeLanguage(lang);
  };

  return (
    <div className="min-h-screen w-full bg-[#070b14] text-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-y-auto">
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(circle at 25% 20%, rgba(34,211,238,0.18), transparent 45%), radial-gradient(circle at 80% 80%, rgba(251,146,60,0.14), transparent 45%)',
        }}
      />

      <div className="relative z-10 w-full max-w-xl glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 shrink-0">
              <KeyRound size={24} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {t('appName')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">{t('appTagline')}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-slate-900/70 border border-slate-700/60 rounded-xl p-1">
            {(['en', 'hi', 'bn'] as LanguageCode[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => handleLanguage(lang)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium min-h-[36px] transition ${
                  language === lang
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'en' ? 'EN' : lang === 'hi' ? 'हिन्दी' : 'বাংলা'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-white">{t('setup.title')}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">{t('setup.subtitle')}</p>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-3 text-sm text-slate-200">
          <p>{t('setup.step1')}</p>
          <p>{t('setup.step2')}</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {Array.isArray(apis) &&
              apis.map((api) => (
                <li
                  key={api}
                  className="flex items-center gap-2 text-xs text-cyan-200 bg-cyan-500/10 border border-cyan-500/25 rounded-lg px-3 py-2"
                >
                  <CheckCircle2 size={14} className="shrink-0 text-cyan-400" />
                  <span>{api}</span>
                </li>
              ))}
          </ul>
          <p className="pt-1 break-words">{t('setup.step3')}</p>
          <pre className="bg-black/60 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300 whitespace-pre-wrap break-all">
            {t('setup.envHint')}
          </pre>
        </div>

        <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3.5 text-xs text-amber-100">
          <ShieldAlert size={16} className="shrink-0 text-amber-300 mt-0.5" />
          <p className="leading-relaxed">{t('setup.securityTip')}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-400">{t('footer.builtBy')}</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition"
          >
            <RefreshCw size={16} />
            <span>{t('setup.reload')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
