'use client';

import { useState, useEffect } from 'react';
import FileBrowser from './FileBrowser';
import FileUpload from './FileUpload';
import StudySummary from './StudySummary';
import AssignmentBreakdown from './AssignmentBreakdown';
import ProblemSetViewer from './ProblemSetViewer';
import EditAssignmentModal from './EditAssignmentModal';

export default function AssignmentDetail({ assignmentId, onAssignmentUpdated, onAssignmentDeleted }) {
  const [activeTab, setActiveTab] = useState('files');
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (assignmentId) {
      fetchAssignment();
    }
  }, [assignmentId]);

  const fetchAssignment = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/assignments/${assignmentId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch assignment');
      }
      const data = await response.json();
      setAssignment(data);
    } catch (err) {
      console.error('Error fetching assignment:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'files', label: 'Files', icon: '📁' },
    { id: 'summary', label: 'Study Summary', icon: '📝' },
    { id: 'breakdown', label: 'Breakdown', icon: '📅' },
    { id: 'problems', label: 'Practice Problems', icon: '📚' },
  ];

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-950">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-800 p-6">
        {loading ? (
          <div className="text-gray-500 dark:text-gray-400">Loading...</div>
        ) : error ? (
          <div className="text-red-500 dark:text-red-400">{error}</div>
        ) : assignment ? (
          <>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {assignment.title}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {assignment.course ? assignment.course.code || assignment.course.name : 'No course'}
                  {assignment.dueDate && ` • Due: ${new Date(assignment.dueDate).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit'
                  })}`}
                </p>
              </div>
              <div className="flex items-center space-x-2 ml-4">
                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors flex items-center space-x-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => setIsDeleteConfirmOpen(true)}
                  className="px-3 py-2 text-sm bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors flex items-center space-x-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <span>Delete</span>
                </button>
              </div>
            </div>
            
            {assignment.description && (
              <p className="text-gray-600 dark:text-gray-300 mt-3">
                {assignment.description}
              </p>
            )}
          </>
        ) : null}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-800">
        <div className="flex space-x-1 px-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                px-4 py-3 text-sm font-medium transition-colors border-b-2
                ${activeTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }
              `}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'files' && (
          <div className="space-y-6">
            <FileUpload assignmentId={assignmentId} onUploadComplete={() => {
              fetchAssignment();
              // Trigger file browser refresh
              window.dispatchEvent(new Event('filesUpdated'));
            }} />
            <FileBrowser assignmentId={assignmentId} />
          </div>
        )}
        
        {activeTab === 'summary' && (
          <StudySummary assignmentId={assignmentId} />
        )}
        
        {activeTab === 'breakdown' && (
          <AssignmentBreakdown assignmentId={assignmentId} />
        )}
        
        {activeTab === 'problems' && (
          <ProblemSetViewer assignmentId={assignmentId} />
        )}
      </div>

      {/* Edit Modal */}
      <EditAssignmentModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        assignment={assignment}
        onSuccess={(updatedAssignment) => {
          setAssignment(updatedAssignment);
          if (onAssignmentUpdated) {
            onAssignmentUpdated(updatedAssignment);
          }
        }}
      />

      {/* Delete Confirmation Modal */}
      {isDeleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-md m-4">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Delete Assignment
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Are you sure you want to delete "{assignment?.title}"? This action cannot be undone.
              </p>
              <div className="flex items-center justify-end space-x-3">
                <button
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  disabled={isDeleting}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  async function handleDelete() {
    if (!assignment) return;
    
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/assignments/${assignment.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete assignment');
      }

      if (onAssignmentDeleted) {
        onAssignmentDeleted(assignment.id);
      }
    } catch (err) {
      console.error('Error deleting assignment:', err);
      alert(`Failed to delete assignment: ${err.message}`);
    } finally {
      setIsDeleting(false);
      setIsDeleteConfirmOpen(false);
    }
  }
}

