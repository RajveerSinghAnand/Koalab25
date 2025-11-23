'use client';

export default function AssignmentBreakdown({ assignmentId }) {
  // Mock breakdown data
  const breakdown = {
    generated: false,
    days: [],
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Day-by-Day Breakdown
        </h2>
        {!breakdown.generated && (
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
            Generate Breakdown
          </button>
        )}
      </div>

      {breakdown.generated ? (
        <div className="space-y-4">
          {/* Timeline view would go here */}
          <div className="border-l-2 border-gray-300 dark:border-gray-700 pl-6 space-y-6">
            {breakdown.days.map((day, index) => (
              <div key={index} className="relative">
                <div className="absolute -left-8 top-0 w-4 h-4 bg-blue-600 rounded-full border-2 border-white dark:border-gray-900"></div>
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    Day {index + 1}: {day.date}
                  </h3>
                  <ul className="space-y-1">
                    {day.tasks.map((task, taskIndex) => (
                      <li key={taskIndex} className="text-sm text-gray-600 dark:text-gray-300">
                        • {task}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-12 text-center bg-gray-50 dark:bg-gray-900">
          <div className="text-4xl mb-4">📅</div>
          <p className="text-gray-600 dark:text-gray-400 mb-2">
            No breakdown generated yet
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Click "Generate Breakdown" to get a day-by-day plan for completing this assignment
          </p>
        </div>
      )}
    </div>
  );
}

