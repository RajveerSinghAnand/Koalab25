'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext';
import UserMenu from '@/app/components/UserMenu';
import SearchBar from '@/app/components/SearchBar';
import CalendarWeekView from './components/CalendarWeekView';
import CalendarView from './components/CalendarView';
import CreateEventModal from './components/CreateEventModal';
import EditEventModal from './components/EditEventModal';

export default function CalendarPage() {
  const router = useRouter();
  const { loggedIn, loading: authLoading } = useAuth();
  const [events, setEvents] = useState([]);
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [viewMode, setViewMode] = useState('week'); // 'today', 'week', 'month'
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const getAuthHeaders = () => {
    const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    const headers = {};
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }
    return headers;
  };

  const fetchEventsRef = useRef(null);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      const authHeaders = getAuthHeaders();
      // Fetch events, groups, and assignments with error handling
      const [userEventsRes, groupsRes, assignmentsRes] = await Promise.allSettled([
        fetch('/api/calendar/events', { headers: authHeaders }).catch(err => {
          console.error('Error fetching calendar events:', err);
          return { ok: false, json: () => Promise.resolve([]) };
        }),
        fetch('/api/groups', { headers: authHeaders }).catch(err => {
          console.error('Error fetching groups:', err);
          return { ok: false, json: () => Promise.resolve([]) };
        }),
        fetch('/api/assignments', { headers: authHeaders }).catch(err => {
          console.error('Error fetching assignments:', err);
          return { ok: false, json: () => Promise.resolve([]) };
        }),
      ]);

      let userEvents = [];
      let groupEvents = [];
      let assignmentEvents = [];

      // Handle user events
      if (userEventsRes.status === 'fulfilled' && userEventsRes.value.ok) {
        try {
          userEvents = await userEventsRes.value.json();
        } catch (err) {
          console.error('Error parsing user events:', err);
        }
      }

      // Handle groups and group events
      if (groupsRes.status === 'fulfilled' && groupsRes.value.ok) {
        try {
          const groups = await groupsRes.value.json();
          if (Array.isArray(groups) && groups.length > 0) {
            // Fetch events for each group
            const groupEventsPromises = groups.map(group =>
              fetch(`/api/groups/${group.id}/calendar/events`, { headers: authHeaders })
                .then(r => r.ok ? r.json() : [])
                .catch(err => {
                  console.error(`Error fetching events for group ${group.id}:`, err);
                  return [];
                })
            );
            const allGroupEvents = await Promise.all(groupEventsPromises);
            groupEvents = allGroupEvents.flat();
          }
        } catch (err) {
          console.error('Error processing groups:', err);
        }
      }

      // Convert assignments with due dates to events
      if (assignmentsRes.status === 'fulfilled' && assignmentsRes.value.ok) {
        try {
          const assignments = await assignmentsRes.value.json();
          if (Array.isArray(assignments)) {
            assignmentEvents = assignments
              .filter(assignment => assignment && assignment.dueDate)
              .map(assignment => ({
                id: `assignment-${assignment.id}`,
                title: assignment.title,
                start: assignment.dueDate,
                end: new Date(new Date(assignment.dueDate).getTime() + 60 * 60 * 1000).toISOString(), // 1 hour duration
                source: 'USER',
                assignmentId: assignment.id,
                assignment: {
                  id: assignment.id,
                  title: assignment.title,
                },
                groupId: assignment.groupId || null,
              }));
          }
        } catch (err) {
          console.error('Error processing assignments:', err);
        }
      }

      // Combine and deduplicate
      const allEvents = [...userEvents, ...groupEvents, ...assignmentEvents];
      setEvents(allEvents);
    } catch (err) {
      console.error('Error fetching events:', err);
      // Set empty array on error to prevent crashes
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Store the latest fetchEvents in ref
  fetchEventsRef.current = fetchEvents;

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !loggedIn) {
      router.push('/login');
    }
  }, [loggedIn, authLoading, router]);

  // Fetch events when logged in
  useEffect(() => {
    if (loggedIn && !authLoading) {
      fetchEventsRef.current?.();
      // Refresh events every minute to update current time indicator
      const interval = setInterval(() => {
        fetchEventsRef.current?.();
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [loggedIn, authLoading]);

  // Listen for Claude actions that require calendar refresh
  useEffect(() => {
    const handleClaudeAction = () => {
      if (loggedIn && !authLoading) {
        fetchEventsRef.current?.();
      }
    };
    window.addEventListener('claude-action-performed', handleClaudeAction);
    return () => {
      window.removeEventListener('claude-action-performed', handleClaudeAction);
    };
  }, [loggedIn, authLoading]);

  if (authLoading) {
    return (
      <div className="flex h-screen bg-[#EBEEF5] items-center justify-center">
        <div className="text-[#3B1B5C]">Loading...</div>
      </div>
    );
  }

  if (!loggedIn) {
    return null;
  }

  const handleEventCreated = () => {
    fetchEvents();
  };

  const handleEventClick = (event) => {
    setSelectedEvent(event);
    setIsEditModalOpen(true);
  };

  const handleEventUpdated = () => {
    fetchEvents();
    setIsEditModalOpen(false);
    setSelectedEvent(null);
  };

  const handleEventDeleted = () => {
    fetchEvents();
    setIsEditModalOpen(false);
    setSelectedEvent(null);
  };

  const getWeekRange = (date) => {
    const start = new Date(date);
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
    start.setDate(diff);
    
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    
    return { start, end };
  };

  const formatWeekRange = (date) => {
    const { start, end } = getWeekRange(date);
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    
    if (start.getMonth() === end.getMonth()) {
      return `${monthNames[start.getMonth()]} ${start.getDate()}-${end.getDate()}`;
    }
    return `${monthNames[start.getMonth()]} ${start.getDate()} - ${monthNames[end.getMonth()]} ${end.getDate()}`;
  };

  const navigateWeek = (direction) => {
    setCurrentWeek(prev => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() + (direction * 7));
      return newDate;
    });
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentWeek(today);
    setViewMode('today');
  };

  return (
    <div className="flex h-screen bg-[#EBEEF5] overflow-hidden">
      {/* Left Sidebar Navigation */}
      <div className="w-24 flex flex-col items-center justify-center bg-[#EBEEF5] border-r border-[#746FA7]">
        {/* Logo */}
        <div className="mb-auto mt-8">
          <img src="/pixel-art/logo.svg" alt="KoaLab" className="pixel-art" style={{ width: '60px', height: 'auto' }} />
        </div>

        {/* Navigation Icons - Centered */}
        <nav className="flex flex-col gap-6 flex-1 justify-center">
          <button
            onClick={() => router.push('/')}
            className="w-14 h-14 flex items-center justify-center rounded-full transition-colors group"
            title="Home"
          >
            <Image src="/icons/home.png" alt="Home" width={44} height={44} className="group-hover:hidden" />
            <Image src="/icons/home_hover.png" alt="Home" width={56} height={56} className="hidden group-hover:block" />
          </button>

          <button
            onClick={() => router.push('/calendar')}
            className="w-14 h-14 flex items-center justify-center rounded-full transition-colors group"
            title="Calendar"
          >
            <Image src="/icons/calender.png" alt="Calendar" width={44} height={44} className="group-hover:hidden" />
            <Image src="/icons/calender_hover.png" alt="Calendar" width={56} height={56} className="hidden group-hover:block" />
          </button>

          <button
            onClick={() => router.push('/assignments')}
            className="w-14 h-14 flex items-center justify-center rounded-full transition-colors group"
            title="Courses"
          >
            <Image src="/icons/courses.png" alt="Courses" width={44} height={44} className="group-hover:hidden" />
            <Image src="/icons/courses_hover.png" alt="Courses" width={56} height={56} className="hidden group-hover:block" />
          </button>
        </nav>

      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#EBEEF5]">
        {/* Top Header */}
        <div className="bg-[#EBEEF5] px-8 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <h1 className="text-lg text-[#6F5C82] font-normal" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>Calendar</h1>
              
              {/* Search Bar */}
              <SearchBar />
            </div>

            <div className="flex items-center gap-4">
              {/* User Profile Menu */}
              <UserMenu />
            </div>
          </div>

          {/* Top Row: Title and Action Buttons */}
          <div className="flex items-center justify-between mb-3">
            {/* Title with Calendar Icon */}
            <div className="flex items-center gap-3">
              <h2 className="text-[48px] font-medium text-[#3B1B5C] leading-[60px]" style={{ fontFamily: 'var(--font-dx-lactos), system-ui, sans-serif' }}>
                Keep on track
              </h2>
              <div className="text-[32px] font-medium text-[#3B1B5C]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
            </div>

            {/* Action Buttons - Top Row */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="px-6 py-2.5 bg-[#736EAE] text-white rounded-full font-medium hover:bg-[#5a5489] transition-colors shadow-[0px_4px_4px_rgba(0,0,0,0.25)] text-base"
                style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              >
                Add Event
              </button>
              
              <button
                onClick={fetchEvents}
                className="w-11 h-11 rounded-full border border-[#736EAE] bg-white flex items-center justify-center hover:bg-gray-50 transition-colors shadow-sm"
              >
                <svg className="w-5 h-5 text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
          </div>

          {/* Bottom Row: Date Selector and View Mode Buttons */}
          <div className="flex items-center justify-between">
            {/* Date Range Selector */}
            {viewMode !== 'month' && (
              <div className="flex items-center gap-2 px-4 py-2 border border-[#736EAE] rounded-full bg-[#EBEEF5] shadow-sm">
                <span className="text-sm text-[#736EAE] font-medium" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                  {viewMode === 'today' 
                    ? new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
                    : formatWeekRange(currentWeek)
                  }
                </span>
                {viewMode === 'week' && (
                  <>
                    <button onClick={() => navigateWeek(-1)} className="text-[#736EAE] hover:text-[#3B1B5C] transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button onClick={() => navigateWeek(1)} className="text-[#736EAE] hover:text-[#3B1B5C] transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            )}
            {viewMode === 'month' && <div></div>}

            {/* View Mode Buttons - Bottom Row */}
            <div className="flex items-center gap-2">
              <button
                onClick={goToToday}
                className={`px-4 py-2 text-xs font-medium rounded-full border transition-colors ${
                  viewMode === 'today'
                    ? 'bg-[#736EAE] text-white border-[#736EAE]'
                    : 'bg-[#EBEEF5] text-[#736EAE] border-[#736EAE]'
                } shadow-sm`}
                style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              >
                Today
              </button>
              <button
                onClick={() => setViewMode('week')}
                className={`px-4 py-2 text-xs font-medium rounded-full border transition-colors ${
                  viewMode === 'week'
                    ? 'bg-[#736EAE] text-white border-[#736EAE]'
                    : 'bg-[#EBEEF5] text-[#736EAE] border-[#736EAE]'
                } shadow-sm`}
                style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              >
                Week
              </button>
              <button
                onClick={() => setViewMode('month')}
                className={`px-4 py-2 text-xs font-medium rounded-full border transition-colors ${
                  viewMode === 'month'
                    ? 'bg-[#736EAE] text-white border-[#736EAE]'
                    : 'bg-[#EBEEF5] text-[#736EAE] border-[#736EAE]'
                } shadow-sm`}
                style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              >
                Month
              </button>
            </div>
          </div>
        </div>

        {/* Calendar Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6 bg-[#EBEEF5] relative">
          {/* Cloud Decoration - Bottom Right */}
          <div className="absolute bottom-4 right-4 z-10 pointer-events-none">
            <img 
              src="/pixel-art/clouds.png" 
              alt="Cloud" 
              className="pixel-art" 
              style={{ width: '320px', height: 'auto' }} 
            />
          </div>
          {loading ? (
            <div className="text-center py-8 text-gray-500">
              Loading calendar...
            </div>
          ) : (
            <div className="overflow-y-auto max-h-full">
              {viewMode === 'month' ? (
                <CalendarView
                  events={events}
                  selectedDate={currentWeek}
                  onDateSelect={(date) => {
                    setCurrentWeek(date);
                    setViewMode('week');
                  }}
                  viewMode={viewMode}
                  onEventClick={handleEventClick}
                />
              ) : (
                <CalendarWeekView
                  events={events}
                  currentWeek={viewMode === 'today' ? new Date() : currentWeek}
                  onEventClick={handleEventClick}
                  showSingleDay={viewMode === 'today'}
                />
              )}
            </div>
          )}
        </div>
      </div>


      {/* Create Event Modal */}
      <CreateEventModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleEventCreated}
      />

      {/* Edit Event Modal */}
      <EditEventModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedEvent(null);
        }}
        event={selectedEvent}
        onSuccess={handleEventUpdated}
        onDelete={handleEventDeleted}
      />

    </div>
  );
}
