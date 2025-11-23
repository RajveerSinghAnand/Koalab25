'use client';

import { useState, useEffect } from 'react';

export default function CalendarWeekView({ events, currentWeek, onEventClick, showSingleDay = false }) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [weekDays, setWeekDays] = useState([]);

  useEffect(() => {
    // Update current time every minute
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (showSingleDay) {
      // Show only today
      const today = new Date();
      setWeekDays([today]);
    } else {
      // Calculate week days (Monday to Sunday)
      const start = new Date(currentWeek);
      const day = start.getDay();
      const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
      start.setDate(diff);
      
      const days = [];
      for (let i = 0; i < 7; i++) {
        const date = new Date(start);
        date.setDate(start.getDate() + i);
        days.push(date);
      }
      setWeekDays(days);
    }
  }, [currentWeek, showSingleDay]);

  // Time slots from 00:00 to 23:00 (full day)
  const timeSlots = [];
  for (let hour = 0; hour <= 23; hour++) {
    timeSlots.push(hour);
  }

  const getEventsForDayAndTime = (day, hour) => {
    return events.filter(event => {
      try {
        const eventStart = new Date(event.start);
        const eventEnd = new Date(event.end);
        
        // Compare date components in local timezone
        const eventStartDate = new Date(eventStart.getFullYear(), eventStart.getMonth(), eventStart.getDate());
        const dayDate = new Date(day.getFullYear(), day.getMonth(), day.getDate());
        
        // Check if event overlaps with this time slot
        return (
          eventStartDate.getTime() === dayDate.getTime() &&
          eventStart.getHours() <= hour &&
          eventEnd.getHours() > hour
        );
      } catch (e) {
        console.error('Error parsing event date:', e, event);
        return false;
      }
    });
  };

  const getEventPosition = (event, day) => {
    try {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      const dayStart = new Date(day);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(day);
      dayEnd.setHours(23, 59, 59, 999);
      
      // Check if event overlaps with this day
      if (eventStart > dayEnd || eventEnd < dayStart) return null;

      // Calculate the visible portion of the event for this day
      const visibleStart = new Date(Math.max(eventStart.getTime(), dayStart.getTime()));
      const visibleEnd = new Date(Math.min(eventEnd.getTime(), dayEnd.getTime()));
      
      const startHour = visibleStart.getHours() + visibleStart.getMinutes() / 60;
      const endHour = visibleEnd.getHours() + visibleEnd.getMinutes() / 60;
      
      // Clamp to visible time range (0-23)
      const clampedStart = Math.max(0, startHour);
      const clampedEnd = Math.min(23, endHour);
      
      if (clampedStart >= clampedEnd) return null;

      // Use 60px per hour for better spacing
      const top = clampedStart * 60;
      const height = (clampedEnd - clampedStart) * 60;

      return { top, height };
    } catch (e) {
      console.error('Error calculating event position:', e, event);
      return null;
    }
  };

  const formatTime = (hour) => {
    return `${hour.toString().padStart(2, '0')}:00`;
  };

  const formatEventTime = (start, end) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const startTime = `${startDate.getHours().toString().padStart(2, '0')}:${startDate.getMinutes().toString().padStart(2, '0')}`;
    const endTime = `${endDate.getHours().toString().padStart(2, '0')}:${endDate.getMinutes().toString().padStart(2, '0')}`;
    return `${startTime}-${endTime}`;
  };

  // Generate a consistent random light color based on event ID
  const generateEventColor = (eventId) => {
    // Use event ID as seed for consistent colors
    let hash = 0;
    for (let i = 0; i < eventId.length; i++) {
      hash = eventId.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    // Generate hue (0-360) - using warm, pleasant tones
    const hue = Math.abs(hash % 360);
    
    // Light, pastel colors with transparency
    const saturation = 30 + (Math.abs(hash) % 20); // 30-50% saturation
    const lightness = 85 + (Math.abs(hash >> 8) % 10); // 85-95% lightness
    
    // Background with transparency
    const bg = `hsla(${hue}, ${saturation}%, ${lightness}%, 0.6)`;
    
    // Icon color - slightly more saturated version
    const iconHue = hue;
    const iconSaturation = Math.min(60, saturation + 20);
    const iconLightness = Math.max(40, lightness - 40);
    const icon = `hsl(${iconHue}, ${iconSaturation}%, ${iconLightness}%)`;
    
    return {
      bg,
      icon,
      text: '#3B1B5C'
    };
  };

  const getEventColor = (event) => {
    return generateEventColor(event.id);
  };

  const isToday = (date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const getCurrentTimePosition = () => {
    const today = new Date();
    const currentDayIndex = weekDays.findIndex(day => day.toDateString() === today.toDateString());
    if (currentDayIndex === -1) return null;

    const currentHour = today.getHours() + today.getMinutes() / 60;
    if (currentHour < 0 || currentHour > 23) return null;

    const top = currentHour * 60;
    return { dayIndex: currentDayIndex, top };
  };

  const currentTimePos = getCurrentTimePosition();
  const currentTimeString = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;

  return (
    <div className="relative">
      {/* Week Day Headers */}
      <div className="flex gap-2 mb-4">
        <div className="w-24"></div> {/* Time column spacer */}
        {weekDays.map((day, index) => {
          const dayNames = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
          const isCurrentDay = isToday(day);
          
          return (
            <div
              key={index}
              className={`flex-1 rounded-xl p-4 text-center transition-all ${
                isCurrentDay ? 'bg-[rgba(172,187,245,0.4)]' : 'bg-white'
              } shadow-[0px_4px_4px_rgba(0,0,0,0.25)] hover:shadow-[0px_6px_8px_rgba(0,0,0,0.3)] cursor-pointer`}
            >
              <div className="text-xs text-[#6F5C82] font-light mb-1 uppercase" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                {dayNames[day.getDay() === 0 ? 6 : day.getDay() - 1]}
              </div>
              <div className="text-base font-bold text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                {day.getDate()}
              </div>
            </div>
          );
        })}
      </div>

      {/* Calendar Grid */}
      <div className="relative flex">
        {/* Time Column */}
        <div className="w-24 flex-shrink-0">
          {timeSlots.map((hour, index) => (
            <div
              key={hour}
              className="h-[60px] flex items-start justify-end pr-2 pt-2"
            >
              <span className="text-sm text-[#736EAE] font-medium" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                {formatTime(hour)}
              </span>
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="flex-1 flex relative gap-2">
          {weekDays.map((day, dayIndex) => {
            const dayEvents = events.filter(event => {
              try {
                const eventStart = new Date(event.start);
                const eventEnd = new Date(event.end);
                
                // Get local date components for comparison
                const eventStartDate = new Date(eventStart.getFullYear(), eventStart.getMonth(), eventStart.getDate());
                const eventEndDate = new Date(eventEnd.getFullYear(), eventEnd.getMonth(), eventEnd.getDate());
                const dayDate = new Date(day.getFullYear(), day.getMonth(), day.getDate());
                
                // Check if event overlaps with this day by comparing date components
                return eventStartDate <= dayDate && eventEndDate >= dayDate;
              } catch (e) {
                console.error('Error filtering events for day:', e, event);
                return false;
              }
            });

            return (
              <div
                key={dayIndex}
                className="flex-1 relative"
                style={{ minHeight: `${timeSlots.length * 60}px` }}
              >
                {/* Time slot grid lines */}
                {timeSlots.map((hour) => (
                  <div
                    key={hour}
                    className="h-[60px] border-b border-[#736EAE]/30"
                  />
                ))}

                {/* Current time indicator */}
                {currentTimePos && currentTimePos.dayIndex === dayIndex && (
                  <div
                    className="absolute left-0 right-0 z-10"
                    style={{ top: `${currentTimePos.top}px` }}
                  >
                    <div className="flex items-center">
                      <div className="w-12 h-6 bg-[#3B1B5C] rounded-full flex items-center justify-center">
                        <span className="text-xs text-white font-medium" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>{currentTimeString}</span>
                      </div>
                      <div className="flex-1 h-0.5 bg-[#3B1B5C] border-dashed border-t border-[#3B1B5C]"></div>
                    </div>
                  </div>
                )}

                {/* Events */}
                {dayEvents.map((event) => {
                  const position = getEventPosition(event, day);
                  if (!position) return null;

                  const colors = getEventColor(event);
                  const isGroupEvent = event.source === 'GROUP';
                  const minHeight = 40; // Minimum height for clickability
                  const actualHeight = Math.max(position.height, minHeight);

                  return (
                    <div
                      key={event.id}
                      onClick={() => onEventClick && onEventClick(event)}
                      className="absolute left-0 right-0 rounded-xl p-1.5 cursor-pointer hover:opacity-90 hover:shadow-md transition-all z-20"
                      style={{
                        top: `${position.top}px`,
                        height: `${actualHeight}px`,
                        minHeight: `${minHeight}px`,
                        backgroundColor: colors.bg,
                      }}
                      title={`${event.title} - Click to edit`}
                    >
                      <div className="flex items-center gap-1.5 h-full">
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: colors.icon }}
                        >
                          {isGroupEvent ? (
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                          ) : (
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          <div className="text-xs font-bold text-[#3B1B5C] truncate leading-tight" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                            {event.title}
                          </div>
                          {actualHeight >= 60 && (
                            <>
                              {event.group && (
                                <div className="text-[10px] text-[#3B1B5C] font-medium mt-0.5 truncate" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                  {event.group.name || 'Group'}
                                </div>
                              )}
                              {event.assignment && (
                                <div className="text-[10px] text-[#3B1B5C] font-medium mt-0.5 truncate" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                  {event.assignment.title || event.assignment.code || 'Assignment'}
                                </div>
                              )}
                              {event.course && (
                                <div className="text-[10px] text-[#3B1B5C] font-medium mt-0.5 truncate" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                  {event.course.code || event.course.name}
                                </div>
                              )}
                              <div className="text-[10px] text-[#3B1B5C] mt-0.5" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                {formatEventTime(event.start, event.end)}
                              </div>
                            </>
                          )}
                          {actualHeight < 60 && (
                            <div className="text-[10px] text-[#3B1B5C] mt-0.5" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                              {formatEventTime(event.start, event.end)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

