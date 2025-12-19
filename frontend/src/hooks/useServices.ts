// Hook for loading services once on mount

import { useState, useEffect } from 'react';
import { getServices } from '../utils/api';
import type { ServicesResponse } from '../types';

export function useServices(domain?: string) {
  const [services, setServices] = useState<ServicesResponse>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchServices() {
      try {
        const data = await getServices(domain);
        if (!cancelled) {
          setServices(data);
          setError(null);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to fetch services');
          console.error('Error fetching services:', err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchServices();

    return () => {
      cancelled = true;
    };
  }, [domain]);

  const hasService = (domain: string, service: string): boolean => {
    return !!services[domain]?.[service];
  };

  return { services, loading, error, hasService };
}

