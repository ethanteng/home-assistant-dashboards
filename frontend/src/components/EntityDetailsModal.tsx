// Modal component for displaying full entity details

import { useEffect, useState } from 'react';
import { getEntityState } from '../utils/api';
import type { Entity } from '../types';

interface EntityDetailsModalProps {
  entity: Entity;
  isOpen: boolean;
  onClose: () => void;
}

export function EntityDetailsModal({ entity, isOpen, onClose }: EntityDetailsModalProps) {
  const [fullState, setFullState] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && !fullState && !loading) {
      setLoading(true);
      setError(null);
      getEntityState(entity.entity_id)
        .then(data => {
          setFullState(data);
          setLoading(false);
        })
        .catch(err => {
          console.error('Error fetching entity state:', err);
          setError(err.message || 'Failed to load entity details');
          setLoading(false);
        });
    }
  }, [isOpen, entity.entity_id, fullState, loading]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setFullState(null);
      setError(null);
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-lg border border-gray-700 shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-semibold text-gray-100 truncate">{entity.name}</h2>
            <p className="text-sm text-gray-400 mt-1">{entity.domain}</p>
            <p className="text-xs text-gray-500 mt-0.5 truncate">{entity.entity_id}</p>
          </div>
          <button
            onClick={onClose}
            className="ml-4 p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded-lg transition-colors"
            aria-label="Close"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-400">Loading entity details...</div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-red-400">Error: {error}</div>
            </div>
          ) : fullState ? (
            <div className="space-y-4">
              {/* State */}
              <div>
                <div className="text-sm font-semibold text-gray-300 mb-2">State</div>
                <div className="bg-gray-900 rounded-lg p-3 border border-gray-700">
                  <div className="text-lg font-mono text-gray-100">{fullState.state}</div>
                </div>
              </div>

              {/* Timestamps */}
              {(fullState.last_changed || fullState.last_updated) && (
                <div>
                  <div className="text-sm font-semibold text-gray-300 mb-2">Timestamps</div>
                  <div className="bg-gray-900 rounded-lg p-3 border border-gray-700 space-y-2">
                    {fullState.last_changed && (
                      <div>
                        <div className="text-xs text-gray-400">Last Changed</div>
                        <div className="text-sm font-mono text-gray-300">
                          {new Date(fullState.last_changed).toLocaleString()}
                        </div>
                      </div>
                    )}
                    {fullState.last_updated && (
                      <div>
                        <div className="text-xs text-gray-400">Last Updated</div>
                        <div className="text-sm font-mono text-gray-300">
                          {new Date(fullState.last_updated).toLocaleString()}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Attributes */}
              {fullState.attributes && Object.keys(fullState.attributes).length > 0 && (
                <div>
                  <div className="text-sm font-semibold text-gray-300 mb-2">
                    Attributes ({Object.keys(fullState.attributes).length})
                  </div>
                  <div className="bg-gray-900 rounded-lg p-3 border border-gray-700 space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
                    {Object.entries(fullState.attributes).map(([key, value]) => (
                      <div key={key} className="border-b border-gray-700 last:border-b-0 pb-2 last:pb-0">
                        <div className="text-xs font-medium text-gray-300 mb-1">{key}</div>
                        <div className="text-sm font-mono text-gray-400 break-all">
                          {typeof value === 'object' && value !== null ? (
                            <pre className="whitespace-pre-wrap text-xs">
                              {JSON.stringify(value, null, 2)}
                            </pre>
                          ) : (
                            String(value)
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

