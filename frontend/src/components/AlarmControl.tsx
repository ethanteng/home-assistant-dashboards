// Alarm control panel component

import { useState } from 'react';
import { callService } from '../utils/api';
import type { Entity } from '../types';

interface AlarmControlProps {
  alarmEntity?: Entity;
}

export function AlarmControl({ alarmEntity }: AlarmControlProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleServiceCall = async (service: string) => {
    if (!alarmEntity) return;
    
    setLoading(service);
    setError(null);
    
    try {
      await callService({
        domain: 'alarm_control_panel',
        service,
        target: { entity_id: alarmEntity.entity_id },
      });
    } catch (err: any) {
      setError(err.message || 'Failed to call service');
      console.error('Error calling alarm service:', err);
    } finally {
      setLoading(null);
    }
  };

  const getAlarmState = () => {
    if (!alarmEntity) return 'Unknown';
    return alarmEntity.state.replace('_', ' ').toUpperCase();
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 md:p-6 border border-gray-700">
      <h2 className="text-xl md:text-2xl font-bold text-gray-100 mb-4">
        Alarm Control
      </h2>
      
      <div className="mb-4">
        <div className="text-sm text-gray-400 mb-2">Current State</div>
        <div className="text-2xl md:text-3xl font-bold text-gray-100">
          {getAlarmState()}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded text-red-200 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
        <button
          onClick={() => handleServiceCall('alarm_arm_home')}
          disabled={loading !== null}
          className="px-6 py-4 md:py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg text-lg md:text-base transition-colors"
        >
          {loading === 'alarm_arm_home' ? '...' : 'Arm Home'}
        </button>
        
        <button
          onClick={() => handleServiceCall('alarm_arm_away')}
          disabled={loading !== null}
          className="px-6 py-4 md:py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg text-lg md:text-base transition-colors"
        >
          {loading === 'alarm_arm_away' ? '...' : 'Arm Away'}
        </button>
        
        <button
          onClick={() => handleServiceCall('alarm_disarm')}
          disabled={loading !== null}
          className="px-6 py-4 md:py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg text-lg md:text-base transition-colors"
        >
          {loading === 'alarm_disarm' ? '...' : 'Disarm'}
        </button>
      </div>
    </div>
  );
}

