import { useSyncExternalStore } from 'react';

function assinar(aoMudar: () => void): () => void {
  window.addEventListener('online', aoMudar);
  window.addEventListener('offline', aoMudar);
  return () => {
    window.removeEventListener('online', aoMudar);
    window.removeEventListener('offline', aoMudar);
  };
}

function lerStatus(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

/** Indica se o navegador está online, atualizando pelos eventos `online`/`offline` (Requirement 12.12). */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(assinar, lerStatus, () => true);
}
