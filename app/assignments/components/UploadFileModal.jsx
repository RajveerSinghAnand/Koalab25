'use client';

import { useState, useRef, useEffect } from 'react';

export default function UploadFileModal({ isOpen, onClose, onSuccess, assignmentId: initialAssignmentId, courses = [], assignments = [] }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(initialAssignmentId || '');
  const fileInputRef = useRef(null);

  // Update selected assignment when initialAssignmentId changes
  useEffect(() => {
    if (isOpen) {
      setSelectedAssignmentId(initialAssignmentId || '');
      setSelectedCourseId('');
      setFile(null);
      setError(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [isOpen, initialAssignmentId]);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      setError(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (selectedAssignmentId) {
        formData.append('assignmentId', selectedAssignmentId);
      }
      if (selectedCourseId && !selectedAssignmentId) {
        formData.append('courseId', selectedCourseId);
      }
      formData.append('fileType', 'GENERIC');

      const accessToken = localStorage.getItem('accessToken');
      const response = await fetch('/api/files/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upload file');
      }

      const uploadedFile = await response.json();
      
      // Reset form
      setFile(null);
      setSelectedCourseId('');
      setSelectedAssignmentId('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      if (onSuccess) {
        onSuccess(uploadedFile);
      }
      onClose();
    } catch (err) {
      console.error('Error uploading file:', err);
      setError(err.message || 'Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-[20px] shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl text-[#3B1B5C] font-bold" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
            Upload File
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="border-2 border-dashed border-[#736EAE] rounded-lg p-8 text-center hover:border-[#5a5489] transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
            />
            {file ? (
              <div className="space-y-2">
                <svg className="w-12 h-12 text-[#736EAE] mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-sm text-[#3B1B5C] font-medium" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                  {file.name}
                </p>
                <p className="text-xs text-gray-500">
                  Click to select a different file
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <svg className="w-12 h-12 text-[#736EAE] mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-sm text-[#3B1B5C] font-medium" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                  Drag and drop a file here
                </p>
                <p className="text-xs text-gray-500">
                  or click to browse
                </p>
              </div>
            )}
          </div>

          {/* Course/Assignment Selection */}
          <div className="space-y-4">
            <div>
              <label htmlFor="assignment" className="block text-sm font-medium text-[#3B1B5C] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                Link to Assignment (Optional)
              </label>
              <select
                id="assignment"
                value={selectedAssignmentId}
                onChange={(e) => {
                  setSelectedAssignmentId(e.target.value);
                  setSelectedCourseId(''); // Clear course selection when assignment is selected
                }}
                className="w-full px-4 py-2 border border-[#736EAE] rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent"
                style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              >
                <option value="">None - Standalone file</option>
                {assignments.map((assignment) => (
                  <option key={assignment.id} value={assignment.id}>
                    {assignment.title} {assignment.course ? `(${assignment.course.code})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {!selectedAssignmentId && (
              <div>
                <label htmlFor="course" className="block text-sm font-medium text-[#3B1B5C] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                  Link to Course (Optional)
                </label>
                <select
                  id="course"
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full px-4 py-2 border border-[#736EAE] rounded-lg bg-white text-[#3B1B5C] focus:ring-2 focus:ring-[#736EAE] focus:border-transparent"
                  style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                >
                  <option value="">None - Standalone file</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code || course.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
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
              disabled={uploading || !file}
              className="px-4 py-2 bg-[#736EAE] text-white rounded-lg hover:bg-[#5a5489] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
            >
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

