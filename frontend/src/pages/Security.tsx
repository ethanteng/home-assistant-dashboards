// Security page with alarm controls, doors, and motion

import { useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { AlarmControl } from '../components/AlarmControl';
import { EntityCard } from '../components/EntityCard';
import { PinButton } from '../components/PinButton';
import type { Entity } from '../types';

export function Security() {
  const { entities } = useEntities();
  const { pins, pin, unpin, hide, unhide } = usePins();

  const alarmEntity = useMemo(() => {
    return entities.find(e => e.domain === 'alarm_control_panel');
  }, [entities]);

  const doorEntities = useMemo(() => {
    return entities.filter(e => {
      if (e.domain !== 'binary_sensor') return false;
      const name = e.name.toLowerCase();
      const id = e.entity_id.toLowerCase();
      return (name.includes('door') || name.includes('contact') || name.includes('entry') || name.includes('window') ||
              id.includes('door') || id.includes('contact') || id.includes('entry') || id.includes('window'));
    });
  }, [entities]);

  const motionEntities = useMemo(() => {
    return entities.filter(e => {
      if (e.domain !== 'binary_sensor') return false;
      const name = e.name.toLowerCase();
      const id = e.entity_id.toLowerCase();
      return (name.includes('motion') || name.includes('pir') || id.includes('motion') || id.includes('pir'));
    });
  }, [entities]);

  const visibleEntities = useMemo(() => {
    return entities.filter(e => {
      if (pins.hidden.includes(e.entity_id)) return false;
      return true;
    });
  }, [entities, pins.hidden]);

  const handlePin = async (entityId: string) => {
    if (pins.pinned.includes(entityId)) {
      await unpin(entityId);
    } else {
      await pin(entityId);
    }
  };

  const handleHide = async (entityId: string) => {
    if (pins.hidden.includes(entityId)) {
      await unhide(entityId);
    } else {
      await hide(entityId);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-6">Security</h1>

        {/* Alarm Control */}
        {alarmEntity && (
          <div className="mb-8">
            <AlarmControl alarmEntity={alarmEntity} />
          </div>
        )}

        {/* Doors Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">Doors & Windows</h2>
          {doorEntities.length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
              No door/window sensors found
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {doorEntities.map(entity => (
                <div key={entity.entity_id} className="relative">
                  <EntityCard entity={entity} compact />
                  <div className="absolute top-2 right-2">
                    <PinButton
                      isPinned={pins.pinned.includes(entity.entity_id)}
                      isHidden={pins.hidden.includes(entity.entity_id)}
                      onPin={() => handlePin(entity.entity_id)}
                      onUnpin={() => handlePin(entity.entity_id)}
                      onHide={() => handleHide(entity.entity_id)}
                      onUnhide={() => handleHide(entity.entity_id)}
                      compact
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Motion Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">Motion Sensors</h2>
          {motionEntities.length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
              No motion sensors found
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {motionEntities.map(entity => (
                <div key={entity.entity_id} className="relative">
                  <EntityCard entity={entity} compact />
                  <div className="absolute top-2 right-2">
                    <PinButton
                      isPinned={pins.pinned.includes(entity.entity_id)}
                      isHidden={pins.hidden.includes(entity.entity_id)}
                      onPin={() => handlePin(entity.entity_id)}
                      onUnpin={() => handlePin(entity.entity_id)}
                      onHide={() => handleHide(entity.entity_id)}
                      onUnhide={() => handleHide(entity.entity_id)}
                      compact
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Discovered Entities (not pinned, not hidden) */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">Discovered Entities</h2>
          {visibleEntities.length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
              No discovered entities
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleEntities
                .filter(e => !pins.pinned.includes(e.entity_id))
                .map(entity => (
                  <div key={entity.entity_id} className="relative">
                    <EntityCard entity={entity} compact />
                    <div className="absolute top-2 right-2">
                      <PinButton
                        isPinned={pins.pinned.includes(entity.entity_id)}
                        isHidden={pins.hidden.includes(entity.entity_id)}
                        onPin={() => handlePin(entity.entity_id)}
                        onUnpin={() => handlePin(entity.entity_id)}
                        onHide={() => handleHide(entity.entity_id)}
                        onUnhide={() => handleHide(entity.entity_id)}
                        compact
                      />
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

