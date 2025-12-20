// Reusable entity display card

import type { Entity } from '../types';

interface EntityCardProps {
  entity: Entity;
  onPin?: () => void;
  onUnpin?: () => void;
  onHide?: () => void;
  isPinned?: boolean;
  isHidden?: boolean;
  compact?: boolean;
}

export function EntityCard({
  entity,
  onPin,
  onUnpin,
  onHide,
  isPinned = false,
  isHidden = false,
  compact = false,
}: EntityCardProps) {
  const getStateColor = () => {
    const state = entity.state.toLowerCase();
    
    if (entity.domain === 'alarm_control_panel') {
      if (state === 'armed_home' || state === 'armed_away') return 'bg-red-600';
      if (state === 'disarmed') return 'bg-green-600';
      return 'bg-yellow-600';
    }
    
    if (entity.domain === 'binary_sensor') {
      if (state === 'on') return 'bg-red-500';
      return 'bg-green-500';
    }
    
    return 'bg-gray-600';
  };

  const getStateText = () => {
    if (entity.domain === 'alarm_control_panel') {
      return entity.state.replace('_', ' ').toUpperCase();
    }
    return entity.state;
  };

  if (compact) {
    return (
      <div className="bg-gray-800 rounded-lg p-3 border border-gray-700 pr-16">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-gray-200 truncate">
              {entity.name}
            </div>
            <div className="text-xs text-gray-400 mt-1">{entity.domain}</div>
          </div>
          <div className={`ml-3 px-2 py-1 rounded text-xs font-medium ${getStateColor()} text-white shrink-0`}>
            {getStateText()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4 md:p-6 border border-gray-700">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-lg md:text-xl font-semibold text-gray-100 truncate">
            {entity.name}
          </h3>
          <p className="text-sm text-gray-400 mt-1">{entity.domain}</p>
        </div>
        {(onPin || onUnpin || onHide) && (
          <div className="flex gap-2 ml-2">
            {isPinned ? (
              <button
                onClick={onUnpin}
                className="text-yellow-400 hover:text-yellow-300 text-sm"
                title="Unpin"
              >
                📌
              </button>
            ) : (
              <button
                onClick={onPin}
                className="text-gray-400 hover:text-yellow-400 text-sm"
                title="Pin"
              >
                📌
              </button>
            )}
            {isHidden ? (
              <button
                onClick={onHide}
                className="text-red-400 hover:text-red-300 text-sm"
                title="Unhide"
              >
                👁️
              </button>
            ) : (
              <button
                onClick={onHide}
                className="text-gray-400 hover:text-gray-300 text-sm"
                title="Hide"
              >
                👁️‍🗨️
              </button>
            )}
          </div>
        )}
      </div>
      <div className={`inline-block px-4 py-2 rounded-lg text-sm font-medium ${getStateColor()} text-white`}>
        {getStateText()}
      </div>
    </div>
  );
}

