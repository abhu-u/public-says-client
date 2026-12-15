import { useEffect } from 'react';
import { api } from '../api/client';

export default function usePrefillState(setLocation, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    api.auth
      .geo()
      .then((geo) => {
        const state = String(geo?.location || '').trim();
        if (!cancelled && state) {
          setLocation((prev) => prev || state);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enabled, setLocation]);
}
