// Hook for loading devices once on mount

import { useState, useEffect, useMemo } from 'react';
import { getDevices } from '../utils/api';

export function useDevices() {
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchDevices() {
      try {
        const data = await getDevices();
        if (!cancelled) {
          setDevices(data);
          setError(null);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to fetch devices');
          console.error('Error fetching devices:', err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchDevices();

    return () => {
      cancelled = true;
    };
  }, []);

  // Create mapping: entity_id -> { device_id, device_name }
  const entityToDeviceMap = useMemo(() => {
    const map: Record<string, { deviceId: string; deviceName: string }> = {};
    devices.forEach(device => {
      const deviceId = device.id;
      const deviceName = device.name_by_user || device.name || deviceId;
      // Device registry entities can be objects with entity_id property or just strings
      if (device.entities) {
        device.entities.forEach((entity: any) => {
          const entityId = typeof entity === 'string' ? entity : entity.entity_id;
          if (entityId) {
            map[entityId] = { deviceId, deviceName };
          }
        });
      }
    });
    return map;
  }, [devices]);

  return { devices, loading, error, entityToDeviceMap };
}

