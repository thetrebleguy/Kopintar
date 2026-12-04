import { useState, useEffect, useCallback } from 'react';
import { checkBackendHealth } from '../services/api';
import type { HealthStatus } from '../types';

export function useBackendHealth() {
  const [health, setHealth] = useState<HealthStatus>({
    status: 'loading',
    message: 'Connecting to backend...',
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await checkBackendHealth();
      setHealth(res);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      setHealth({
        status: 'error',
        message: 'Could not connect to FastAPI backend at port 8000',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    checkBackendHealth()
      .then((res) => {
        if (!cancelled) {
          setHealth(res);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          setError(message);
          setHealth({
            status: 'error',
            message: 'Could not connect to FastAPI backend at port 8000',
          });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { health, loading, error, refetch: fetchHealth };
}
