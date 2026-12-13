import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/appStore';

export function FlyInIntro() {
  const { t } = useTranslation();
  const { introDone, setIntroDone } = useAppStore();

  useEffect(() => {
    if (introDone) return;
    const timer = window.setTimeout(() => setIntroDone(true), 2900);
    return () => window.clearTimeout(timer);
  }, [introDone, setIntroDone]);

  return (
    <AnimatePresence>
      {!introDone && (
        <motion.div
          key="fly-in"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/55 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.05, opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center px-6 py-5 glass-panel rounded-3xl max-w-md mx-4"
          >
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
              {t('appName')}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-2">
              {t('flyInTagline')}
            </h1>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
