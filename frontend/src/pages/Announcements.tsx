// Announcements page with notify service

import { useState } from 'react';
import { useServices } from '../hooks/useServices';
import { callService } from '../utils/api';

export function Announcements() {
  const { hasService, loading } = useServices('notify');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const isAvailable = hasService('notify', 'bella_vista_announce');

  const handleAnnounce = async () => {
    if (!message.trim()) {
      setError('Message cannot be empty');
      return;
    }

    setSending(true);
    setError(null);
    setSuccess(false);

    try {
      await callService({
        domain: 'notify',
        service: 'bella_vista_announce',
        data: { message: message.trim() },
      });
      setSuccess(true);
      setMessage('');
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to send announcement');
    } finally {
      setSending(false);
    }
  };

  const handleTest = async () => {
    const testMessage = 'Test announcement from Security Dashboard';
    setMessage(testMessage);
    setSending(true);
    setError(null);
    setSuccess(false);

    try {
      await callService({
        domain: 'notify',
        service: 'bella_vista_announce',
        data: { message: testMessage },
      });
      setSuccess(true);
      setMessage('');
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to send test announcement');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-6">Announcements</h1>

        {/* Status Indicator */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-400 mb-1">Service Status</div>
              <div className="text-lg font-semibold">
                {loading ? (
                  <span className="text-gray-400">Checking...</span>
                ) : isAvailable ? (
                  <span className="text-green-400">Available</span>
                ) : (
                  <span className="text-red-400">Not Available</span>
                )}
              </div>
            </div>
            <div className="text-3xl">
              {isAvailable ? '✅' : '❌'}
            </div>
          </div>
          <div className="mt-3 text-sm text-gray-400">
            Service: <code className="bg-gray-700 px-2 py-1 rounded">notify.bella_vista_announce</code>
          </div>
        </div>

        {/* Message Input */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h2 className="text-xl font-bold mb-4">Send Announcement</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded text-red-200 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-900/50 border border-green-700 rounded text-green-200 text-sm">
              Announcement sent successfully!
            </div>
          )}

          <div className="mb-4">
            <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-2">
              Message
            </label>
            <textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter announcement message..."
              rows={4}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={!isAvailable || sending}
            />
          </div>

          <div className="flex flex-col md:flex-row gap-3">
            <button
              onClick={handleAnnounce}
              disabled={!isAvailable || sending || !message.trim()}
              className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors"
            >
              {sending ? 'Sending...' : 'Announce'}
            </button>
            
            <button
              onClick={handleTest}
              disabled={!isAvailable || sending}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-gray-200 font-semibold rounded-lg transition-colors"
            >
              Test Announcement
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

