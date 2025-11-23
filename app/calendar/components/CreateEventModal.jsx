'use client';

import { useState } from 'react';

export default function CreateEventModal({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    title: '',
    start: '',
    end: '',
    description: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const headers = {
        'Content-Type': 'application/json',
      };
      if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
      }

      // Convert datetime-local to ISO string with timezone
      // datetime-local format: "2024-11-23T09:00" (local time, no timezone)
      // We need to convert it to ISO format with timezone: "2024-11-23T09:00:00-05:00"
      const convertToISO = (datetimeLocal) => {
        if (!datetimeLocal) return null;
        // Create a date object from the datetime-local string (interpreted as local time)
        const localDate = new Date(datetimeLocal);
        // Convert to ISO string which includes timezone offset
        return localDate.toISOString();
      };

      const response = await fetch('/api/calendar/events', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: formData.title,
          start: convertToISO(formData.start),
          end: convertToISO(formData.end),
          description: formData.description || null,
          source: 'USER',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create event');
      }

      const newEvent = await response.json();
      setFormData({ title: '', start: '', end: '', description: '' });
      
      if (onSuccess) {
        onSuccess(newEvent);
      }
      onClose();
    } catch (err) {
      console.error('Error creating event:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(212, 216, 224, 0.85)' }}>
      <div className="rounded-lg shadow-xl w-full max-w-md m-4" style={{ backgroundColor: '#F5F5F5' }}>
        <div className="p-6 border-b border-gray-300">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#3B1B5C]">
              Create Event
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-[#3B1B5C] mb-2">
              Event Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="start" className="block text-sm font-medium text-[#3B1B5C] mb-2">
                Start <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                id="start"
                name="start"
                value={formData.start}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent"
              />
            </div>
            <div>
              <label htmlFor="end" className="block text-sm font-medium text-[#3B1B5C] mb-2">
                End <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                id="end"
                name="end"
                value={formData.end}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-[#3B1B5C] mb-2">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent resize-none"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-300">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-[#3B1B5C] bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !formData.title.trim() || !formData.start || !formData.end}
              className="px-4 py-2 bg-[#736EAE] text-white rounded-lg hover:bg-[#5a4f8a] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

