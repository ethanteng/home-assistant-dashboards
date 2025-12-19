// Hook for tracking state changes and activity log

import { useState, useEffect, useRef } from 'react';
import type { Entity, ActivityEvent } from '../types';

const MAX_EVENTS = 50;

function isImportantEvent(entity: Entity, oldState?: string): boolean {
  const state = entity.state.toLowerCase();
  const old = oldState?.toLowerCase();
  const name = entity.name.toLowerCase();
  const entityId = entity.entity_id.toLowerCase();
  
  // Alarm state changes
  if (entity.domain === 'alarm_control_panel') {
    return true;
  }
  
  // Door/window opened
  if (entity.domain === 'binary_sensor') {
    if (state === 'on' && (name.includes('door') || name.includes('window') || entityId.includes('door') || entityId.includes('window'))) {
      return true;
    }
    if (state === 'on' && (name.includes('motion') || name.includes('pir') || entityId.includes('motion') || entityId.includes('pir'))) {
      return true;
    }
  }
  
  return false;
}

export function useActivity(entities: Entity[]) {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const previousStatesRef = useRef<Map<string, string>>(new Map());
  const eventIdCounterRef = useRef(0);

  useEffect(() => {
    const newEvents: ActivityEvent[] = [];
    
    entities.forEach(entity => {
      const previousState = previousStatesRef.current.get(entity.entity_id);
      const currentState = entity.state;
      
      if (previousState !== undefined && previousState !== currentState) {
        const important = isImportantEvent(entity, previousState);
        
        newEvents.push({
          id: `event-${eventIdCounterRef.current++}`,
          timestamp: new Date(),
          entityName: entity.name,
          entityId: entity.entity_id,
          oldState: previousState,
          newState: currentState,
          important,
        });
      }
      
      previousStatesRef.current.set(entity.entity_id, currentState);
    });
    
    if (newEvents.length > 0) {
      setEvents(prev => {
        const combined = [...newEvents, ...prev];
        return combined.slice(0, MAX_EVENTS);
      });
    }
  }, [entities]);

  const clearEvents = () => {
    setEvents([]);
  };

  return { events, clearEvents };
}

