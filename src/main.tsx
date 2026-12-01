import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Immediately flush any lingering queued browser speech utterances from prior sessions
const cancelAllSpeech = () => {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore restricted speech APIs
    }
  }
};

cancelAllSpeech();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', cancelAllSpeech);
  window.addEventListener('pagehide', cancelAllSpeech);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAllSpeech();
  });
}

// In development, unregister any previously cached dev Service Worker so fresh code always runs;
// in production builds, register the offline-first PWA Service Worker automatically.
if (import.meta.env.DEV) {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        regs.forEach((reg) => {
          void reg.unregister();
        });
      })
      .catch(() => {});
  }
} else {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(<App />);
