// Context for sharing services across all components

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getServices } from '../utils/api';
import type { ServicesResponse } from '../types';

interface ServicesContextType {
  services: ServicesResponse;
  loading: boolean;
  error: string | null;
}

const ServicesContext = createContext<ServicesContextType>({
  services: {},
  loading: true,
  error: null,
});

export function ServicesProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useState<ServicesResponse>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchAllServices() {
      try {
        // Fetch all services without domain filter
        const data = await getServices();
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

    fetchAllServices();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <ServicesContext.Provider value={{ services, loading, error }}>
      {children}
    </ServicesContext.Provider>
  );
}

export function useServicesContext() {
  return useContext(ServicesContext);
}

