'use client';

import { useState, useEffect } from 'react';

export default function CalendarView({ events, selectedDate, onDateSelect, viewMode, onEventClick }) {
  const [currentDate, setCurrentDate] = useState(selectedDate || new Date());

  // Sync with selectedDate prop changes
  useEffect(() => {
    if (selectedDate) {
      setCurrentDate(selectedDate);
    }
  }, [selectedDate]);

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  // Generate a consistent random light color based on event ID
  const generateEventColor = (eventId) => {
    let hash = 0;
    for (let i = 0; i < eventId.length; i++) {
      hash = eventId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash % 360);
    const saturation = 30 + (Math.abs(hash) % 20);
    const lightness = 85 + (Math.abs(hash >> 8) % 10);
    return `hsla(${hue}, ${saturation}%, ${lightness}%, 0.6)`;
  };

  const getEventsForDate = (date) => {
    if (!date) return [];
    // Create day boundaries in local timezone
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);
    
    return events.filter(event => {
      try {
        const eventStart = new Date(event.start);
        const eventEnd = new Date(event.end);
        
        // Get local date components for comparison
        const eventStartDate = new Date(eventStart.getFullYear(), eventStart.getMonth(), eventStart.getDate());
        const eventEndDate = new Date(eventEnd.getFullYear(), eventEnd.getMonth(), eventEnd.getDate());
        const dayDate = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate());
        
        // Check if event overlaps with this day by comparing date components
        return eventStartDate <= dayDate && eventEndDate >= dayDate;
      } catch (e) {
        return false;
      }
    });
  };

  const formatMonthYear = (date) => {
    return date.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  };

  const navigateMonth = (direction) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
  };

  const days = getDaysInMonth(currentDate);
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="bg-white rounded-lg shadow-[0px_4px_4px_rgba(0,0,0,0.25)]">
      {/* Calendar Header */}
      <div className="p-6 border-b border-[#736EAE]/30 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigateMonth(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full border border-[#736EAE] bg-white hover:bg-gray-50 transition-colors shadow-sm"
          >
            <svg className="w-5 h-5 text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-2xl font-semibold text-[#3B1B5C]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
            {formatMonthYear(currentDate)}
          </h2>
          <button
            onClick={() => navigateMonth(1)}
            className="w-10 h-10 flex items-center justify-center rounded-full border border-[#736EAE] bg-white hover:bg-gray-50 transition-colors shadow-sm"
          >
            <svg className="w-5 h-5 text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <button
          onClick={() => setCurrentDate(new Date())}
          className="px-4 py-2 text-sm bg-[#736EAE] text-white rounded-full hover:bg-[#5a5489] transition-colors shadow-sm"
          style={{ fontFamily: 'var(--font-inter), sans-serif' }}
        >
          Today
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="p-6">
        {/* Week day headers */}
        <div className="grid grid-cols-7 gap-2 mb-3">
          {weekDays.map(day => (
            <div
              key={day}
              className="text-center text-sm font-medium text-[#736EAE] py-2"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-2">
          {days.map((date, index) => {
            const dayEvents = getEventsForDate(date);
            const isToday = date && date.toDateString() === new Date().toDateString();
            const isSelected = date && selectedDate && date.toDateString() === selectedDate.toDateString();

            return (
              <div
                key={index}
                onClick={() => date && onDateSelect(date)}
                className={`
                  min-h-[120px] p-3 border rounded-xl transition-all
                  ${!date ? 'bg-[#EBEEF5] border-transparent' : 'bg-white border-[#736EAE]/30 hover:border-[#736EAE] hover:shadow-sm cursor-pointer'}
                  ${isToday ? 'ring-2 ring-[#736EAE] bg-[rgba(172,187,245,0.2)]' : ''}
                  ${isSelected ? 'bg-[rgba(172,187,245,0.3)] border-[#736EAE]' : ''}
                `}
              >
                {date && (
                  <>
                    <div className={`text-base font-bold mb-2 ${
                      isToday
                        ? 'text-[#736EAE]'
                        : 'text-[#574669]'
                    }`}
                    style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                      {date.getDate()}
                    </div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map(event => {
                        const eventColor = generateEventColor(event.id);
                        return (
                          <div
                            key={event.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEventClick(event);
                            }}
                            className="text-xs p-1.5 rounded-lg truncate cursor-pointer hover:opacity-80 transition-opacity font-medium"
                            style={{ backgroundColor: eventColor, color: '#3B1B5C' }}
                            title={event.title}
                          >
                            {event.title}
                          </div>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <div className="text-xs text-[#736EAE] font-medium mt-1" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                          +{dayEvents.length - 3} more
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

