'use client';

import { useState } from 'react';

export default function CreateAssignmentModal({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: '',
    courseCode: '',
    courseName: '',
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

      const response = await fetch('/api/assignments', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: formData.title,
          description: formData.description || null,
          dueDate: formData.dueDate || null,
          courseCode: formData.courseCode || null,
          courseName: formData.courseName || formData.courseCode || null,
          targetType: 'USER',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create assignment');
      }

      const newAssignment = await response.json();
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        dueDate: '',
        courseCode: '',
        courseName: '',
      });

      if (onSuccess) {
        onSuccess(newAssignment);
      }
      onClose();
    } catch (err) {
      console.error('Error creating assignment:', err);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-[20px] shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#3B1B5C]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
              Create New Assignment
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-[#3B1B5C] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
              Assignment Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-[#736EAE] rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              placeholder="e.g., Linear Algebra Problem Set 3"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-[#3B1B5C] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
              className="w-full px-4 py-2 border border-[#736EAE] rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent resize-none"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              placeholder="Describe the assignment requirements..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dueDate" className="block text-sm font-medium text-[#3B1B5C] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                Due Date
              </label>
              <input
                type="datetime-local"
                id="dueDate"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-[#736EAE] rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent"
                style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              />
            </div>

            <div>
              <label htmlFor="courseCode" className="block text-sm font-medium text-[#3B1B5C] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                Course Code
              </label>
              <input
                type="text"
                id="courseCode"
                name="courseCode"
                value={formData.courseCode}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-[#736EAE] rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent"
                style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                placeholder="e.g., MATH 240"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-[#736EAE] bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !formData.title.trim()}
              className="px-4 py-2 bg-[#736EAE] text-white rounded-lg hover:bg-[#5a5489] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
            >
              {loading ? 'Creating...' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

