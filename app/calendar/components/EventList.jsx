'use client';

export default function EventList({ events, selectedDate, onEventClick }) {
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Sort events by start time
  const sortedEvents = [...events].sort((a, b) => {
    return new Date(a.start) - new Date(b.start);
  });

  // Filter upcoming events (next 30 days)
  const upcomingEvents = sortedEvents.filter(event => {
    const eventDate = new Date(event.start);
    const today = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(today.getDate() + 30);
    return eventDate >= today && eventDate <= thirtyDaysFromNow;
  });

  return (
    <div className="space-y-3">
      {upcomingEvents.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No upcoming events
        </div>
      ) : (
        upcomingEvents.map((event) => (
          <div
            key={event.id}
            onClick={() => onEventClick(event)}
            className="border border-gray-200 dark:border-gray-800 rounded-lg p-3 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700 cursor-pointer transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                  {event.title}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                  {formatDate(event.start)} • {formatTime(event.start)} - {formatTime(event.end)}
                </p>
              </div>
              {event.source === 'AI_DETECTED' && (
                <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full ml-2">
                  Claude
                </span>
              )}
            </div>
            {event.assignment && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                📋 {event.assignment.title}
              </p>
            )}
          </div>
        ))
      )}
    </div>
  );
}

