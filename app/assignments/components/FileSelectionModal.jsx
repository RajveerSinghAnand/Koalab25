'use client';

import { useState, useRef, useEffect } from 'react';

export default function FileSelectionModal({ isOpen, onClose, type, onFileSelected, assignment, files = [], assignments = [] }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [dueDate, setDueDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('upload'); // 'upload' or 'browse'
  const [additionalTopics, setAdditionalTopics] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedFile(null);
      setUploadFile(null);
      setAdditionalTopics('');
      setStartDate('');
      setDueDate('');
      setActiveTab('upload');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setUploadFile(file);
      setSelectedFile({
        name: file.name,
        type: file.type,
        url: URL.createObjectURL(file),
      });
    }
  };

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
    const file = e.dataTransfer.files[0];
    if (file) {
      setUploadFile(file);
      setSelectedFile({
        name: file.name,
        type: file.type,
        url: URL.createObjectURL(file),
      });
    }
  };

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleBrowseFileSelect = (file) => {
    setSelectedFile({
      name: file.metadata?.originalName || file.path?.split('/').pop() || 'File',
      type: file.type || 'application/pdf',
      url: file.path || file.url,
      id: file.id,
    });
    setUploadFile(null); // Clear upload file since we're using an existing file
  };

  const handleBrowseAssignmentSelect = (assignment) => {
    // For assignments, we'll use the assignment's files or the assignment itself
    // For now, let's treat the assignment as a file source
    setSelectedFile({
      name: assignment.title,
      type: 'assignment',
      url: assignment.id,
      id: assignment.id,
    });
    setUploadFile(null);
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      alert('Please select a file');
      return;
    }

    // Validate dates for study-planner
    if (type === 'study-planner') {
      if (!startDate || !dueDate) {
        alert('Please enter both start date and due date');
        return;
      }
    }

    setIsUploading(true);

    try {
      // If file is uploaded, upload it first
      let fileUrl = selectedFile.url;
      if (uploadFile) {
        const formData = new FormData();
        formData.append('file', uploadFile);
        formData.append('assignmentId', assignment?.id || '');
        formData.append('dueDate', dueDate);
        formData.append('featureType', type);
        if (additionalTopics) {
          formData.append('additionalTopics', additionalTopics);
        }

        const uploadResponse = await fetch('/api/files/upload', {
          method: 'POST',
          body: formData,
        });

        if (uploadResponse.ok) {
          const uploadedFile = await uploadResponse.json();
          fileUrl = uploadedFile.url || uploadedFile.path;
        }
      }

      // Call the callback with file info
      // If it's an existing file (not uploaded), use the file object directly
      const fileToSubmit = uploadFile 
        ? {
            ...selectedFile,
            url: fileUrl,
          }
        : {
            ...selectedFile,
            url: selectedFile.url || selectedFile.path,
          }; // For existing files, ensure we have the URL/path

      onFileSelected(
        fileToSubmit,
        type === 'study-planner' ? { startDate, dueDate } : null,
        type,
        additionalTopics
      );

      // Reset form
      setSelectedFile(null);
      setUploadFile(null);
      setDueDate('');
      setStartDate('');
      setAdditionalTopics('');
      setActiveTab('upload');
    } catch (err) {
      console.error('Error uploading file:', err);
      alert('Error uploading file. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const featureNames = {
    'study-guide': 'Study Guide Maker',
    'extra-practice': 'Extra Practice',
    'study-planner': 'Assignment Planner',
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-[20px] p-8 w-[500px] max-w-[90vw] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#3B1B5C]" style={{ fontFamily: 'var(--font-dx-lactos), system-ui, sans-serif' }}>
            {featureNames[type] || 'Select File'}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
          >
            <svg className="w-5 h-5 text-[#3B1B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          {/* Upload/Browse Tabs */}
          <div className="flex gap-3">
            <button
              onClick={() => setActiveTab('upload')}
              className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-colors ${
                activeTab === 'upload'
                  ? 'bg-[#736EAE] text-white'
                  : 'bg-white text-[#736EAE] border-2 border-[#736EAE]'
              }`}
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
            >
              Upload
            </button>
            <button
              onClick={() => setActiveTab('browse')}
              className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-colors ${
                activeTab === 'browse'
                  ? 'bg-[#736EAE] text-white'
                  : 'bg-white text-[#736EAE] border-2 border-[#736EAE]'
              }`}
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
            >
              Browse
            </button>
          </div>

          {/* File Upload Area */}
          {activeTab === 'upload' && (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleFileClick}
              className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#736EAE] bg-[#EBEEF5]'
                  : 'border-gray-300 hover:border-[#736EAE] hover:bg-gray-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileSelect}
                accept=".pdf,.doc,.docx,.txt"
              />
              <div className="flex flex-col items-center gap-4">
                <svg
                  className="w-16 h-16 text-[#736EAE]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <div>
                  <p className="text-sm font-medium text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                    Drag file here or click to upload
                  </p>
                  {selectedFile && uploadFile && (
                    <p className="text-xs text-[#736EAE] mt-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                      Selected: {selectedFile.name}
                    </p>
                  )}
                  {selectedFile && !uploadFile && (
                    <p className="text-xs text-[#736EAE] mt-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                      Using: {selectedFile.name} (from Browse)
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Browse Files Area */}
          {activeTab === 'browse' && (
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 max-h-[300px] overflow-y-auto">
              {files.length === 0 && assignments.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                    No files or assignments available
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Assignments Section */}
                  {assignments.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#574669] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        Assignments
                      </h3>
                      <div className="space-y-2">
                        {assignments.map((assignment) => {
                          const isSelected = selectedFile?.id === assignment.id && selectedFile?.type === 'assignment';
                          return (
                            <button
                              key={assignment.id}
                              onClick={() => handleBrowseAssignmentSelect(assignment)}
                              className={`w-full text-left px-3 py-2 rounded-lg border-2 transition-colors ${
                                isSelected
                                  ? 'border-[#736EAE] bg-[#EBEEF5]'
                                  : 'border-gray-200 hover:border-[#736EAE] hover:bg-gray-50'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span className="text-sm text-[#574669] font-medium truncate" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                  {assignment.title}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Files Section */}
                  {files.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#574669] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        Files
                      </h3>
                      <div className="space-y-2">
                        {files.map((file) => {
                          const fileName = file.metadata?.originalName || file.path?.split('/').pop() || 'File';
                          const isSelected = selectedFile?.id === file.id && selectedFile?.type !== 'assignment';
                          return (
                            <button
                              key={file.id}
                              onClick={() => handleBrowseFileSelect(file)}
                              className={`w-full text-left px-3 py-2 rounded-lg border-2 transition-colors ${
                                isSelected
                                  ? 'border-[#736EAE] bg-[#EBEEF5]'
                                  : 'border-gray-200 hover:border-[#736EAE] hover:bg-gray-50'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span className="text-sm text-[#574669] font-medium truncate" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                  {fileName}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Additional Topics - for study-guide and extra-practice */}
          {(type === 'study-guide' || type === 'extra-practice') && (
            <div>
              <label className="block text-sm font-medium text-[#574669] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                Additional Topics
              </label>
              <input
                type="text"
                value={additionalTopics}
                onChange={(e) => setAdditionalTopics(e.target.value)}
                placeholder={type === 'study-guide' 
                  ? "What else to include in the Study Guide?"
                  : "What else do you want to Practice?"}
                className="w-full px-4 py-3 border border-[#736EAE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#736EAE] text-sm"
                style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              />
            </div>
          )}

          {/* Input Deadline - for study-planner */}
          {type === 'study-planner' && (
            <div>
              <label className="block text-sm font-medium text-[#574669] mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                Input Deadline
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input
                    type="text"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    placeholder="Start Date (yyyy/mm/dd)"
                    className="w-full px-4 py-3 border border-[#736EAE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#736EAE] text-sm"
                    style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    placeholder="Due Date (yyyy/mm/dd)"
                    className="w-full px-4 py-3 border border-[#736EAE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#736EAE] text-sm"
                    style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Generate Button */}
          <button
            onClick={handleSubmit}
            disabled={
              !selectedFile || 
              isUploading || 
              (type === 'study-planner' && (!startDate || !dueDate))
            }
            className="w-full px-6 py-3 bg-[#736EAE] text-white rounded-lg font-medium hover:bg-[#5a5489] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ fontFamily: 'var(--font-inter), sans-serif' }}
          >
            {isUploading ? 'Generating...' : 'Generate'}
          </button>
        </div>
      </div>
    </div>
  );
}

