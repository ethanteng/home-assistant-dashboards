// Overview page with summary badges, pinned grid, and activity

import { useMemo } from 'react';
import { useEntities } from '../hooks/useEntities';
import { usePins } from '../hooks/usePins';
import { useActivity } from '../hooks/useActivity';
import { EntityCard } from '../components/EntityCard';
import { ActivityLog } from '../components/ActivityLog';
import type { Entity } from '../types';

export function Overview() {
  const { entities } = useEntities();
  const { pins } = usePins();
  const { events } = useActivity(entities);

  const pinnedEntities = useMemo(() => {
    return entities.filter(e => pins.pinned.includes(e.entity_id));
  }, [entities, pins.pinned]);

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

  const doorsOpen = useMemo(() => {
    return doorEntities.filter(e => e.state.toLowerCase() === 'on').length;
  }, [doorEntities]);

  const recentMotion = useMemo(() => {
    const motionEvents = events.filter(e => {
      const entity = entities.find(ent => ent.entity_id === e.entityId);
      return entity && (entity.name.toLowerCase().includes('motion') || entity.name.toLowerCase().includes('pir'));
    });
    return motionEvents.length;
  }, [events, entities]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-6">Security Dashboard</h1>

        {/* Summary Badges */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Alarm State</div>
            <div className="text-2xl font-bold text-gray-100">
              {alarmEntity ? alarmEntity.state.replace('_', ' ').toUpperCase() : 'Unknown'}
            </div>
          </div>
          
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Doors Open</div>
            <div className="text-2xl font-bold text-gray-100">{doorsOpen}</div>
          </div>
          
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Recent Motion</div>
            <div className="text-2xl font-bold text-gray-100">{recentMotion}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Pinned Entities */}
          <div className="md:col-span-2">
            <h2 className="text-2xl font-bold mb-4">Pinned Entities</h2>
            {pinnedEntities.length === 0 ? (
              <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center text-gray-400">
                No pinned entities. Pin entities from the Security page to see them here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pinnedEntities.map(entity => (
                  <EntityCard key={entity.entity_id} entity={entity} compact />
                ))}
              </div>
            )}
          </div>

          {/* Activity Log */}
          <div>
            <ActivityLog events={events} />
          </div>
        </div>
      </div>
    </div>
  );
}

