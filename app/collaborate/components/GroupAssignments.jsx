'use client';

import { useState, useEffect } from 'react';

export default function GroupAssignments({ groupId }) {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (groupId) {
      fetchAssignments();
    }
  }, [groupId]);

  const fetchAssignments = async () => {
    try {
      const response = await fetch(`/api/groups/${groupId}/assignments`);
      if (!response.ok) {
        throw new Error('Failed to fetch assignments');
      }
      const data = await response.json();
      setAssignments(data);
    } catch (err) {
      console.error('Error fetching assignments:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500 dark:text-gray-400">
        Loading assignments...
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Group Assignments ({assignments.length})
        </h2>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm">
          + Create Assignment
        </button>
      </div>

      <div className="space-y-3">
        {assignments.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No group assignments yet
          </div>
        ) : (
          assignments.map((assignment) => (
            <div
              key={assignment.id}
              className="border border-gray-200 dark:border-gray-800 rounded-lg p-4 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
            >
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                {assignment.title}
              </h3>
              {assignment.description && (
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                  {assignment.description}
                </p>
              )}
              {assignment.dueDate && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Due: {new Date(assignment.dueDate).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

