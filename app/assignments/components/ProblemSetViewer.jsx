'use client';

import { useState } from 'react';

export default function ProblemSetViewer({ assignmentId }) {
  const [expandedHints, setExpandedHints] = useState(new Set());
  const [expandedSolutions, setExpandedSolutions] = useState(new Set());

  // Mock problem set data
  const problemSet = {
    generated: false,
    problems: [],
  };

  const toggleHint = (problemId) => {
    const newSet = new Set(expandedHints);
    if (newSet.has(problemId)) {
      newSet.delete(problemId);
    } else {
      newSet.add(problemId);
    }
    setExpandedHints(newSet);
  };

  const toggleSolution = (problemId) => {
    const newSet = new Set(expandedSolutions);
    if (newSet.has(problemId)) {
      newSet.delete(problemId);
    } else {
      newSet.add(problemId);
    }
    setExpandedSolutions(newSet);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Practice Problems
        </h2>
        {!problemSet.generated && (
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
            Generate Practice Problems
          </button>
        )}
      </div>

      {problemSet.generated ? (
        <div className="space-y-6">
          {problemSet.problems.map((problem, index) => (
            <div
              key={problem.id}
              className="border border-gray-200 dark:border-gray-800 rounded-lg p-6 bg-white dark:bg-gray-900"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Problem {index + 1}
                </h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => toggleHint(problem.id)}
                    className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    {expandedHints.has(problem.id) ? 'Hide Hint' : 'Show Hint'}
                  </button>
                  <button
                    onClick={() => toggleSolution(problem.id)}
                    className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    {expandedSolutions.has(problem.id) ? 'Hide Solution' : 'Show Solution'}
                  </button>
                </div>
              </div>

              <div className="prose dark:prose-invert max-w-none mb-4">
                <p className="text-gray-700 dark:text-gray-300">{problem.text}</p>
              </div>

              {/* Annotation area - would be a canvas component */}
              <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4 bg-gray-50 dark:bg-gray-900 min-h-[200px] mb-4">
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                  Annotation area - draw or write here
                </p>
              </div>

              {expandedHints.has(problem.id) && (
                <div className="border-l-4 border-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded mb-4">
                  <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Hint</h4>
                  <p className="text-gray-700 dark:text-gray-300">{problem.hint}</p>
                </div>
              )}

              {expandedSolutions.has(problem.id) && (
                <div className="border-l-4 border-green-400 bg-green-50 dark:bg-green-900/20 p-4 rounded">
                  <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Solution</h4>
                  <div className="prose dark:prose-invert max-w-none">
                    <p className="text-gray-700 dark:text-gray-300">{problem.solution}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-12 text-center bg-gray-50 dark:bg-gray-900">
          <div className="text-4xl mb-4">📚</div>
          <p className="text-gray-600 dark:text-gray-400 mb-2">
            No practice problems generated yet
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Click "Generate Practice Problems" to create practice problems based on your course materials
          </p>
        </div>
      )}
    </div>
  );
}

