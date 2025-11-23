'use client';

import { useState, useRef } from 'react';

export default function FileUpload({ assignmentId, onUploadComplete }) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    handleFiles(files);
    // Reset input
    e.target.value = '';
  };

  const handleFiles = async (files) => {
    if (!files.length) return;

    setUploading(true);
    const uploadPromises = files.map(async (file) => {
      try {
        const formData = new FormData();
        formData.append('file', file);
        if (assignmentId) {
          formData.append('assignmentId', assignmentId);
        }
        
        // Determine file type based on assignment context
        const fileType = assignmentId ? 'ASSIGNMENT_INSTRUCTION' : 'GENERIC';
        formData.append('fileType', fileType);

        const response = await fetch('/api/files/upload', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Failed to upload ${file.name}`);
        }

        const result = await response.json();
        setUploadProgress((prev) => ({
          ...prev,
          [file.name]: 'success',
        }));
        return result;
      } catch (error) {
        console.error(`Error uploading ${file.name}:`, error);
        setUploadProgress((prev) => ({
          ...prev,
          [file.name]: 'error',
        }));
        throw error;
      }
    });

    try {
      await Promise.all(uploadPromises);
      // Trigger file browser refresh
      window.dispatchEvent(new Event('filesUpdated'));
      if (onUploadComplete) {
        onUploadComplete();
      }
      // Clear progress after a delay
      setTimeout(() => {
        setUploadProgress({});
      }, 3000);
    } catch (error) {
      console.error('Error uploading files:', error);
      alert(`Failed to upload some files. Please try again.`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
        Upload Files
      </h2>
      
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
          ${isDragging
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
            : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600'
          }
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />
        
        <div className="space-y-2">
          <div className="text-4xl">📤</div>
          <p className="text-gray-600 dark:text-gray-300 font-medium">
            {uploading ? 'Uploading...' : isDragging ? 'Drop files here' : 'Drag and drop files here'}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {uploading ? 'Please wait' : 'or click to browse'}
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
            PDF, Images, Documents, and more
          </p>
          {Object.keys(uploadProgress).length > 0 && (
            <div className="mt-4 space-y-1">
              {Object.entries(uploadProgress).map(([fileName, status]) => (
                <div
                  key={fileName}
                  className={`text-xs ${
                    status === 'success'
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {fileName}: {status === 'success' ? '✓ Uploaded' : '✗ Failed'}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

