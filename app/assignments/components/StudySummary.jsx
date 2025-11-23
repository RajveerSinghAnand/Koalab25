'use client';

export default function StudySummary({ assignmentId }) {
  // Mock study summary data
  const summary = {
    generated: false,
    content: null,
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Study Summary
        </h2>
        {!summary.generated && (
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
            Generate Summary
          </button>
        )}
      </div>

      {summary.generated ? (
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-6 bg-white dark:bg-gray-900">
          <div className="prose dark:prose-invert max-w-none">
            {/* LaTeX-rendered content would go here */}
            <p className="text-gray-600 dark:text-gray-300">
              Study summary content will be displayed here...
            </p>
          </div>
          <div className="mt-4 flex space-x-2">
            <button className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-sm font-medium">
              Export PDF
            </button>
            <button className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-sm font-medium">
              Print
            </button>
          </div>
        </div>
      ) : (
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-12 text-center bg-gray-50 dark:bg-gray-900">
          <div className="text-4xl mb-4">📝</div>
          <p className="text-gray-600 dark:text-gray-400 mb-2">
            No study summary generated yet
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Click "Generate Summary" to create a study summary from your syllabus and assignment files
          </p>
        </div>
      )}
    </div>
  );
}

