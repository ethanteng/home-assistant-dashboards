// Component to display and execute Home Assistant services for an entity

import { useState } from 'react';
import { useServicesContext } from '../contexts/ServicesContext';
import { callService, getCameraSnapshotUrlNew, getCameraStreamUrl } from '../utils/api';
import type { Entity } from '../types';

interface EntityActionsProps {
  entity: Entity;
}

export function EntityActions({ entity }: EntityActionsProps) {
  const { services, loading, error } = useServicesContext();
  const [callingService, setCallingService] = useState<string | null>(null);
  const [callError, setCallError] = useState<string | null>(null);

  const domainServices = services[entity.domain] || {};
  const serviceNames = Object.keys(domainServices);
  const isCamera = entity.domain === 'camera';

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
    return null; // Silently fail in production
  }

  // For cameras, show snapshot and stream buttons
  if (isCamera) {
    const snapshotUrl = getCameraSnapshotUrlNew(entity.entity_id);
    const streamUrl = getCameraStreamUrl(entity.entity_id);
    
    return (
      <div className="mt-2">
        <div className="flex flex-wrap gap-1.5">
          <a
            href={`${snapshotUrl}?t=${Date.now()}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-gray-700 hover:bg-gray-600 text-gray-300"
            title="View snapshot"
          >
            Snapshot
          </a>
          <a
            href={streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-gray-700 hover:bg-gray-600 text-gray-300"
            title="View live stream"
          >
            Play Stream
          </a>
          {serviceNames.length > 0 && (
            <>
              {serviceNames.map(serviceName => {
                const isCalling = callingService === serviceName;
                const serviceDef = domainServices[serviceName];
                const description = serviceDef?.description || serviceName.replace(/_/g, ' ');
                
                return (
                  <button
                    key={serviceName}
                    onClick={() => handleServiceCall(serviceName)}
                    disabled={isCalling}
                    className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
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
            </>
          )}
        </div>
        {callError && (
          <div className="text-xs text-red-400 mt-1">{callError}</div>
        )}
      </div>
    );
  }

  if (serviceNames.length === 0) {
    return null; // Don't show anything if no services available
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
        {serviceNames.map(serviceName => {
          const isCalling = callingService === serviceName;
          const serviceDef = domainServices[serviceName];
          const description = serviceDef?.description || serviceName.replace(/_/g, ' ');
          
          return (
            <button
              key={serviceName}
              onClick={() => handleServiceCall(serviceName)}
              disabled={isCalling}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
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

