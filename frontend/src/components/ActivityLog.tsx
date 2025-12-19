// Recent activity list component

import { useEffect, useRef } from 'react';
import type { ActivityEvent } from '../types';

interface ActivityLogProps {
  events: ActivityEvent[];
}

export function ActivityLog({ events }: ActivityLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [events]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString();
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 h-full flex flex-col">
      <h2 className="text-xl font-bold text-gray-100 mb-4">Recent Activity</h2>
      
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-2"
        style={{ maxHeight: '600px' }}
      >
        {events.length === 0 ? (
          <div className="text-gray-400 text-center py-8">No activity yet</div>
        ) : (
          events.map(event => (
            <div
              key={event.id}
              className={`p-3 rounded-lg border ${
                event.important
                  ? 'bg-red-900/20 border-red-700/50'
                  : 'bg-gray-700/50 border-gray-600'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-200">
                    {event.entityName}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {event.oldState} → {event.newState}
                  </div>
                </div>
                <div className="text-xs text-gray-500 ml-2 whitespace-nowrap">
                  {formatTime(event.timestamp)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

