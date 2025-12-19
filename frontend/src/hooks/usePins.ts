// Hook for managing pins

import { useState, useEffect, useCallback } from 'react';
import {
  getPins,
  pinEntity,
  unpinEntity,
  hideEntity,
  unhideEntity,
} from '../utils/api';
import type { PinsData } from '../types';

export function usePins() {
  const [pins, setPins] = useState<PinsData>({ pinned: [], hidden: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPins = useCallback(async () => {
    try {
      const data = await getPins();
      setPins(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load pins');
      console.error('Error loading pins:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPins();
  }, [loadPins]);

  const pin = useCallback(async (entityId: string) => {
    try {
      const updated = await pinEntity(entityId);
      setPins(updated);
    } catch (err: any) {
      console.error('Error pinning entity:', err);
      throw err;
    }
  }, []);

  const unpin = useCallback(async (entityId: string) => {
    try {
      const updated = await unpinEntity(entityId);
      setPins(updated);
    } catch (err: any) {
      console.error('Error unpinning entity:', err);
      throw err;
    }
  }, []);

  const hide = useCallback(async (entityId: string) => {
    try {
      const updated = await hideEntity(entityId);
      setPins(updated);
    } catch (err: any) {
      console.error('Error hiding entity:', err);
      throw err;
    }
  }, []);

  const unhide = useCallback(async (entityId: string) => {
    try {
      const updated = await unhideEntity(entityId);
      setPins(updated);
    } catch (err: any) {
      console.error('Error unhiding entity:', err);
      throw err;
    }
  }, []);

  return {
    pins,
    loading,
    error,
    pin,
    unpin,
    hide,
    unhide,
    refetch: loadPins,
  };
}

