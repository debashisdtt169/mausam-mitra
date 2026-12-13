import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { LayerToggles } from './components/LayerToggles/LayerToggles';
import { FlyInIntro } from './components/Map/FlyInIntro';
import { IndiaMap } from './components/Map/IndiaMap';
import { SearchBar } from './components/SearchBar/SearchBar';
import { useAppStore } from './store/appStore';

const DetailPanel = lazy(() =>
  import('./components/DetailPanel/DetailPanel').then((m) => ({ default: m.DetailPanel }))
);
const ShareCardModal = lazy(() =>
  import('./components/ShareCard/ShareCardModal').then((m) => ({ default: m.ShareCardModal }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  const { t } = useTranslation();
  const detailOpen = useAppStore((s) => s.detailOpen);
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <main className="relative h-screen w-screen overflow-hidden bg-[#070b14]">
          <IndiaMap />

          {/* Top Floating HUD */}
          <header
            className={`pointer-events-none fixed top-0 inset-x-0 z-20 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-2.5 transition-all ${
              detailOpen ? 'md:pr-[454px]' : ''
            }`}
          >
            <SearchBar />
            <LayerToggles />
          </header>

          {/* Detail Panel / Bottom Sheet */}
          <Suspense fallback={null}>
            <DetailPanel />
          </Suspense>

          {/* Shareable 1200x630 PNG Card Modal */}
          <Suspense fallback={null}>
            <ShareCardModal />
          </Suspense>

          {/* First-open 3-second fly-in */}
          <FlyInIntro />

          {/* Footer Attribution */}
          <footer className="pointer-events-none fixed bottom-2 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300/90">
            <div className="pointer-events-auto glass-chip rounded-full px-3 py-1">
              {t('footer.sources')}
            </div>
            <div className="pointer-events-auto glass-chip rounded-full px-3 py-1 flex items-center gap-2">
              <span>{t('footer.builtBy')}</span>
              <a
                href="https://www.linkedin.com/in/"
                target="_blank"
                rel="noreferrer"
                className="text-cyan-300 hover:underline font-medium"
              >
                LinkedIn
              </a>
            </div>
          </footer>
        </main>
      </MotionConfig>
    </QueryClientProvider>
  );
}
