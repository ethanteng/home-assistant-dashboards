// Hook for polling entities every 3 seconds

import { useState, useEffect, useCallback } from 'react';
import { getEntities } from '../utils/api';
import type { Entity } from '../types';

const POLL_INTERVAL = 3000; // 3 seconds

export function useEntities(domains?: string, includeAll?: boolean) {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEntities = useCallback(async () => {
    try {
      const data = await getEntities({ domains, include_all: includeAll });
      setEntities(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch entities');
      console.error('Error fetching entities:', err);
    } finally {
      setLoading(false);
    }
  }, [domains, includeAll]);

  useEffect(() => {
    fetchEntities();
    
    const interval = setInterval(fetchEntities, POLL_INTERVAL);
    
    return () => clearInterval(interval);
  }, [fetchEntities]);

  return { entities, loading, error, refetch: fetchEntities };
}

