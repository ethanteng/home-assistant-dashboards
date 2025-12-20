// Component to display and execute Home Assistant services for an entity

import { useState } from 'react';
import { useServices } from '../hooks/useServices';
import { callService } from '../utils/api';
import type { Entity } from '../types';

interface EntityActionsProps {
  entity: Entity;
}

// Common services by domain - prioritize the most useful ones
const COMMON_SERVICES: Record<string, string[]> = {
  light: ['turn_on', 'turn_off', 'toggle'],
  switch: ['turn_on', 'turn_off', 'toggle'],
  fan: ['turn_on', 'turn_off', 'toggle'],
  cover: ['open_cover', 'close_cover', 'stop_cover', 'toggle'],
  climate: ['set_temperature', 'set_hvac_mode', 'turn_on', 'turn_off'],
  lock: ['lock', 'unlock'],
  media_player: ['turn_on', 'turn_off', 'media_play_pause', 'volume_up', 'volume_down'],
  vacuum: ['start', 'pause', 'stop', 'return_to_base'],
  camera: ['turn_on', 'turn_off'],
  input_boolean: ['turn_on', 'turn_off', 'toggle'],
  input_number: ['set_value'],
  input_select: ['select_option'],
  input_text: ['set_value'],
  scene: ['turn_on'],
  script: ['turn_on'],
  automation: ['trigger', 'turn_on', 'turn_off'],
  button: ['press'],
  number: ['set_value'],
  select: ['select_option'],
  text: ['set_value'],
};

export function EntityActions({ entity }: EntityActionsProps) {
  const { services, loading, error } = useServices(entity.domain);
  const [callingService, setCallingService] = useState<string | null>(null);
  const [callError, setCallError] = useState<string | null>(null);

  const domainServices = services[entity.domain] || {};
  const serviceNames = Object.keys(domainServices);

  // Debug logging
  if (process.env.NODE_ENV === 'development') {
    console.log(`[EntityActions] Entity: ${entity.entity_id}, Domain: ${entity.domain}, Services:`, domainServices, 'ServiceNames:', serviceNames);
  }

  // Prioritize common services, then show others
  const commonServicesForDomain = COMMON_SERVICES[entity.domain] || [];
  const prioritizedServices = [
    ...commonServicesForDomain.filter(s => serviceNames.includes(s)),
    ...serviceNames.filter(s => !commonServicesForDomain.includes(s)),
  ].slice(0, 6); // Limit to 6 most relevant services

  const handleServiceCall = async (serviceName: string) => {
    setCallingService(serviceName);
    setCallError(null);
    
    try {
      await callService({
        domain: entity.domain,
        service: serviceName,
        target: {
          entity_id: entity.entity_id,
        },
      });
      // Success - service call completed
      setCallingService(null);
    } catch (err: any) {
      setCallError(err.message || `Failed to call ${serviceName}`);
      setCallingService(null);
    }
  };

  if (loading) {
    return (
      <div className="text-xs text-gray-500 mt-2">Loading actions...</div>
    );
  }

  if (error) {
    if (process.env.NODE_ENV === 'development') {
      return <div className="text-xs text-red-400 mt-2">Error: {error}</div>;
    }
    return null;
  }

  if (serviceNames.length === 0) {
    if (process.env.NODE_ENV === 'development') {
      return <div className="text-xs text-gray-500 mt-2">No services for {entity.domain}</div>;
    }
    return null;
  }

  if (prioritizedServices.length === 0) {
    return null;
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1.5">
        {prioritizedServices.map(serviceName => {
          const isCalling = callingService === serviceName;
          const serviceDef = domainServices[serviceName];
          const description = serviceDef?.description || serviceName.replace(/_/g, ' ');
          
          return (
            <button
              key={serviceName}
              onClick={() => handleServiceCall(serviceName)}
              disabled={isCalling}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors ${
                isCalling
                  ? 'bg-blue-600/50 text-blue-300 cursor-wait'
                  : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
              }`}
              title={description}
            >
              {isCalling ? '...' : description}
            </button>
          );
        })}
      </div>
      {callError && (
        <div className="text-xs text-red-400 mt-1">{callError}</div>
      )}
    </div>
  );
}

