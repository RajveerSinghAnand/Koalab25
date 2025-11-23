'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext';
import UserMenu from '@/app/components/UserMenu';
import SearchBar from '@/app/components/SearchBar';

export default function OverviewPage() {
  const router = useRouter();
  const { loggedIn, loading: authLoading } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [files, setFiles] = useState([]);
  const [upcomingItems, setUpcomingItems] = useState([]);
  
  // Mood & Journal State
  const [selectedMood, setSelectedMood] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('selectedMood') || null;
    }
    return null;
  });
  const [journalText, setJournalText] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('journalText') || '';
    }
    return '';
  });
  const [moodHistory, setMoodHistory] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [userName, setUserName] = useState('');

  // Pomodoro Timer State
  const [pomodoroMinutes, setPomodoroMinutes] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pomodoroMinutes');
      return saved ? parseInt(saved, 10) : 25;
    }
    return 25;
  });
  const [breakMinutes, setBreakMinutes] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('breakMinutes');
      return saved ? parseInt(saved, 10) : 5;
    }
    return 5;
  });
  const [timeRemaining, setTimeRemaining] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('timeRemaining');
      return saved ? parseInt(saved, 10) : 25 * 60;
    }
    return 25 * 60;
  });
  const [isRunning, setIsRunning] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('isRunning');
      return saved === 'true';
    }
    return false;
  });
  const [isPomodoro, setIsPomodoro] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('isPomodoro');
      return saved !== 'false'; // default to true
    }
    return true;
  });
  const [showSettings, setShowSettings] = useState(false);
  const [lastUpdateTime, setLastUpdateTime] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lastUpdateTime');
      return saved ? parseInt(saved, 10) : Date.now();
    }
    return Date.now();
  });
  const startTimeRef = useRef((() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('timerStartTime');
      return saved ? parseInt(saved, 10) : null;
    }
    return null;
  })());

  const fetchData = async () => {
    try {
      // Get authentication headers
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const authHeaders = {};
      if (accessToken) {
        authHeaders['Authorization'] = `Bearer ${accessToken}`;
      }

      // Fetch meetings, assignments, notifications, and files
      const [meetingsRes, assignmentsRes, filesRes] = await Promise.allSettled([
        fetch('/api/calendar/events', { headers: authHeaders }).catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch('/api/assignments', { headers: authHeaders }).catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch('/api/files', { headers: authHeaders }).catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
      ]);

      let allEvents = [];
      let allAssignments = [];

      if (meetingsRes.status === 'fulfilled' && meetingsRes.value.ok) {
        const events = await meetingsRes.value.json();
        // Get all events for upcoming section
        allEvents = events;
        // Only show GROUP events in meetings section
        setMeetings(events.filter(e => e.source === 'GROUP').slice(0, 2));
      }

      if (assignmentsRes.status === 'fulfilled' && assignmentsRes.value.ok) {
        const data = await assignmentsRes.value.json();
        allAssignments = data;
        setAssignments(data.slice(0, 1));
      }

      if (filesRes.status === 'fulfilled' && filesRes.value.ok) {
        const data = await filesRes.value.json();
        setFiles(data.slice(0, 4));
      }

      // Filter and combine items for today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayItems = [];

      // Add events for today - compare date components in local timezone
      allEvents.forEach(event => {
        if (!event.start && !event.date && !event.startTime) return;
        
        const eventDate = new Date(event.start || event.date || event.startTime);
        // Check if date is valid
        if (isNaN(eventDate.getTime())) return;
        
        const eventDateOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
        const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        if (eventDateOnly.getTime() === todayDateOnly.getTime()) {
          todayItems.push({
            type: 'event',
            title: event.title || event.name || 'Event',
            time: event.start || event.startTime || event.date,
            id: event.id,
            ...event
          });
        }
      });

      // Add assignments due today - compare date components in local timezone
      allAssignments.forEach(assignment => {
        if (assignment.dueDate) {
          const dueDate = new Date(assignment.dueDate);
          const dueDateOnly = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
          const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
          if (dueDateOnly.getTime() === todayDateOnly.getTime()) {
            todayItems.push({
              type: 'assignment',
              title: assignment.title || assignment.name || 'Assignment',
              time: assignment.dueDate,
              id: assignment.id,
              ...assignment
            });
          }
        }
      });

      // Sort by time
      todayItems.sort((a, b) => {
        const timeA = new Date(a.time).getTime();
        const timeB = new Date(b.time).getTime();
        return timeA - timeB;
      });

      setUpcomingItems(todayItems);

      // Notifications will be fetched from API in the future
      setNotifications([]);
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !loggedIn) {
      router.push('/login');
    }
  }, [loggedIn, authLoading, router]);

  // Fetch user name
  const fetchUserName = async () => {
    try {
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      if (!accessToken) return;

      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const user = await response.json();
        setUserName(user.name || '');
      }
    } catch (error) {
      console.error('Error fetching user name:', error);
    }
  };

  // Fetch data when logged in
  useEffect(() => {
    if (loggedIn && !authLoading) {
      fetchData();
      fetchMoodEntry();
      fetchMoodHistory();
      fetchUserName();
    }
  }, [loggedIn, authLoading]);


  // Fetch today's mood entry
  const fetchMoodEntry = async () => {
    try {
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      if (!accessToken) return;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dateStr = today.toISOString().split('T')[0];

      const response = await fetch(`/api/mood?date=${dateStr}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const entries = await response.json();
        if (entries.length > 0) {
          const entry = entries[0];
          // Only set mood from API if localStorage is empty
          const savedMood = typeof window !== 'undefined' ? localStorage.getItem('selectedMood') : null;
          if (!savedMood && entry.mood) {
            setSelectedMood(entry.mood);
            if (typeof window !== 'undefined') {
              localStorage.setItem('selectedMood', entry.mood);
            }
          }
          // Only set journal from API if localStorage is empty
          const savedJournal = typeof window !== 'undefined' ? localStorage.getItem('journalText') : null;
          if (!savedJournal && entry.journal) {
            setJournalText(entry.journal);
            if (typeof window !== 'undefined') {
              localStorage.setItem('journalText', entry.journal);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error fetching mood entry:', error);
    }
  };

  // Fetch mood history for calendar
  const fetchMoodHistory = async () => {
    try {
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      if (!accessToken) return;

      // Get entries for the last 30 days
      const response = await fetch('/api/mood', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const entries = await response.json();
        setMoodHistory(entries);
      }
    } catch (error) {
      console.error('Error fetching mood history:', error);
    }
  };

  // Save mood and journal
  const saveMoodEntry = async (mood, journal) => {
    try {
      setIsSaving(true);
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      if (!accessToken) return;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dateStr = today.toISOString().split('T')[0];

      const response = await fetch('/api/mood', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          date: dateStr,
          mood: mood,
          journal: journal,
        }),
      });

      if (response.ok) {
        // Refresh history to update calendar
        await fetchMoodHistory();
      }
    } catch (error) {
      console.error('Error saving mood entry:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle mood selection
  const handleMoodSelect = (mood) => {
    setSelectedMood(mood);
    // Save to localStorage immediately
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedMood', mood);
    }
    saveMoodEntry(mood, journalText);
  };

  // Handle journal text change with debounce
  const handleJournalChange = (text) => {
    setJournalText(text);
    // Save to localStorage immediately
    if (typeof window !== 'undefined') {
      localStorage.setItem('journalText', text);
    }
    // Debounce API save
    clearTimeout(window.journalSaveTimeout);
    window.journalSaveTimeout = setTimeout(() => {
      saveMoodEntry(selectedMood, text);
    }, 1000); // Save 1 second after user stops typing
  };



  // Load and restore Pomodoro timer state from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const savedStartTime = localStorage.getItem('timerStartTime');
    const savedIsRunning = localStorage.getItem('isRunning');
    const savedTimeRemaining = parseInt(localStorage.getItem('timeRemaining') || '0', 10);
    const savedIsPomodoro = localStorage.getItem('isPomodoro') !== 'false';
    const savedPomodoroMinutes = parseInt(localStorage.getItem('pomodoroMinutes') || '25', 10);
    const savedBreakMinutes = parseInt(localStorage.getItem('breakMinutes') || '5', 10);
    
    if (savedStartTime && savedIsRunning === 'true') {
      // Calculate elapsed time since timer started
      const elapsed = Math.floor((Date.now() - parseInt(savedStartTime, 10)) / 1000);
      const initialDuration = savedIsPomodoro ? savedPomodoroMinutes * 60 : savedBreakMinutes * 60;
      const newTimeRemaining = Math.max(0, initialDuration - elapsed);
      
      if (newTimeRemaining <= 0) {
        // Timer completed while away - check if it completed multiple times
        const totalDuration = savedIsPomodoro ? savedPomodoroMinutes * 60 : savedBreakMinutes * 60;
        const cyclesCompleted = Math.floor(elapsed / totalDuration);
        const remainingInCycle = elapsed % totalDuration;
        
        // Determine current mode after cycles
        let currentMode = savedIsPomodoro;
        if (cyclesCompleted % 2 === 1) {
          currentMode = !savedIsPomodoro;
        }
        
        // Calculate remaining time in current cycle
        const nextDuration = currentMode ? savedPomodoroMinutes * 60 : savedBreakMinutes * 60;
        const finalTimeRemaining = Math.max(0, nextDuration - remainingInCycle);
        
        setIsPomodoro(currentMode);
        setTimeRemaining(finalTimeRemaining);
        
        // If there's still time in the current cycle, keep running
        if (finalTimeRemaining > 0) {
          setIsRunning(true);
          const newStartTime = Date.now() - (remainingInCycle * 1000);
          startTimeRef.current = newStartTime;
          if (typeof window !== 'undefined') {
            localStorage.setItem('timerStartTime', newStartTime.toString());
          }
        } else {
          // Switch to next mode
          setIsPomodoro(!currentMode);
          setTimeRemaining(currentMode ? savedBreakMinutes * 60 : savedPomodoroMinutes * 60);
          setIsRunning(false);
          startTimeRef.current = null;
          if (typeof window !== 'undefined') {
            localStorage.removeItem('timerStartTime');
          }
        }
      } else {
        // Timer still has time remaining, continue running
        setTimeRemaining(newTimeRemaining);
        setIsRunning(true);
        // Update start time to account for elapsed time
        const newStartTime = Date.now() - (elapsed * 1000);
        startTimeRef.current = newStartTime;
        if (typeof window !== 'undefined') {
          localStorage.setItem('timerStartTime', newStartTime.toString());
        }
      }
    }
    
    setLastUpdateTime(Date.now());
  }, []); // Only run on mount

  // Save timer state to localStorage whenever it changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pomodoroMinutes', pomodoroMinutes.toString());
    }
  }, [pomodoroMinutes]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('breakMinutes', breakMinutes.toString());
    }
  }, [breakMinutes]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('timeRemaining', timeRemaining.toString());
      localStorage.setItem('lastUpdateTime', Date.now().toString());
    }
  }, [timeRemaining]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('isRunning', isRunning.toString());
      localStorage.setItem('lastUpdateTime', Date.now().toString());
    }
  }, [isRunning]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('isPomodoro', isPomodoro.toString());
    }
  }, [isPomodoro]);

  // Pomodoro Timer Effect - syncs with actual elapsed time
  useEffect(() => {
    let interval = null;
    if (isRunning && timeRemaining > 0 && startTimeRef.current) {
      interval = setInterval(() => {
        const now = Date.now();
        const elapsed = Math.floor((now - startTimeRef.current) / 1000);
        const initialDuration = isPomodoro ? pomodoroMinutes * 60 : breakMinutes * 60;
        const newTimeRemaining = Math.max(0, initialDuration - elapsed);
        
        if (newTimeRemaining <= 0) {
          setIsRunning(false);
          startTimeRef.current = null;
          if (typeof window !== 'undefined') {
            localStorage.removeItem('timerStartTime');
            localStorage.setItem('isRunning', 'false');
            localStorage.setItem('lastUpdateTime', Date.now().toString());
          }
          
          // Switch to break or pomodoro
          if (isPomodoro) {
            setIsPomodoro(false);
            const newTime = breakMinutes * 60;
            setTimeRemaining(newTime);
            if (typeof window !== 'undefined') {
              localStorage.setItem('timeRemaining', newTime.toString());
              localStorage.setItem('isPomodoro', 'false');
            }
          } else {
            setIsPomodoro(true);
            const newTime = pomodoroMinutes * 60;
            setTimeRemaining(newTime);
            if (typeof window !== 'undefined') {
              localStorage.setItem('timeRemaining', newTime.toString());
              localStorage.setItem('isPomodoro', 'true');
            }
          }
        } else {
          setTimeRemaining(newTimeRemaining);
          if (typeof window !== 'undefined') {
            localStorage.setItem('timeRemaining', newTimeRemaining.toString());
            localStorage.setItem('lastUpdateTime', Date.now().toString());
          }
        }
      }, 100); // Check more frequently for accuracy
    } else if (timeRemaining === 0 && isRunning) {
      setIsRunning(false);
      startTimeRef.current = null;
      if (typeof window !== 'undefined') {
        localStorage.setItem('isRunning', 'false');
        localStorage.setItem('lastUpdateTime', Date.now().toString());
        localStorage.removeItem('timerStartTime');
      }
    }
    return () => clearInterval(interval);
  }, [isRunning, timeRemaining, isPomodoro, pomodoroMinutes, breakMinutes]);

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

  const formatDate = () => {
    const today = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    
    const day = days[today.getDay()];
    const month = months[today.getMonth()];
    const date = today.getDate();
    const year = today.getFullYear();
    
    const suffix = date === 1 || date === 21 || date === 31 ? 'st' : 
                   date === 2 || date === 22 ? 'nd' : 
                   date === 3 || date === 23 ? 'rd' : 'th';
    
    return `${day}, ${month} ${date}${suffix}, ${year}`;
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  // Pomodoro Timer Functions
  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartPause = () => {
    if (timeRemaining === 0) {
      // Reset timer
      const resetTime = isPomodoro ? pomodoroMinutes * 60 : breakMinutes * 60;
      setTimeRemaining(resetTime);
      if (typeof window !== 'undefined') {
        localStorage.setItem('timeRemaining', resetTime.toString());
      }
    }
    
    const newIsRunning = !isRunning;
    setIsRunning(newIsRunning);
    
    if (typeof window !== 'undefined') {
      if (newIsRunning) {
        // Starting timer - save start time
        const now = Date.now();
        const initialDuration = isPomodoro ? pomodoroMinutes * 60 : breakMinutes * 60;
        const startTimeValue = now - ((initialDuration - timeRemaining) * 1000);
        startTimeRef.current = startTimeValue;
        localStorage.setItem('timerStartTime', startTimeValue.toString());
      } else {
        // Pausing timer - remove start time
        startTimeRef.current = null;
        localStorage.removeItem('timerStartTime');
      }
      localStorage.setItem('lastUpdateTime', Date.now().toString());
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    const resetTime = isPomodoro ? pomodoroMinutes * 60 : breakMinutes * 60;
    setTimeRemaining(resetTime);
    startTimeRef.current = null;
    if (typeof window !== 'undefined') {
      localStorage.setItem('timeRemaining', resetTime.toString());
      localStorage.setItem('lastUpdateTime', Date.now().toString());
      localStorage.removeItem('timerStartTime');
    }
  };

  const handlePomodoroTimeChange = (minutes) => {
    setPomodoroMinutes(minutes);
    if (isPomodoro && !isRunning) {
      setTimeRemaining(minutes * 60);
      if (typeof window !== 'undefined') {
        localStorage.setItem('timeRemaining', (minutes * 60).toString());
      }
    }
  };

  const handleBreakTimeChange = (minutes) => {
    setBreakMinutes(minutes);
    if (!isPomodoro && !isRunning) {
      setTimeRemaining(minutes * 60);
      if (typeof window !== 'undefined') {
        localStorage.setItem('timeRemaining', (minutes * 60).toString());
      }
    }
  };

  const handleSkip = () => {
    setIsRunning(false);
    startTimeRef.current = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('timerStartTime');
      localStorage.setItem('isRunning', 'false');
    }
    
    // Switch to the opposite mode
    if (isPomodoro) {
      setIsPomodoro(false);
      const newTime = breakMinutes * 60;
      setTimeRemaining(newTime);
      if (typeof window !== 'undefined') {
        localStorage.setItem('timeRemaining', newTime.toString());
        localStorage.setItem('isPomodoro', 'false');
      }
    } else {
      setIsPomodoro(true);
      const newTime = pomodoroMinutes * 60;
      setTimeRemaining(newTime);
      if (typeof window !== 'undefined') {
        localStorage.setItem('timeRemaining', newTime.toString());
        localStorage.setItem('isPomodoro', 'true');
      }
    }
  };

  // Calculate progress for circular loading effect
  const totalSeconds = isPomodoro ? pomodoroMinutes * 60 : breakMinutes * 60;
  const progress = 1 - (timeRemaining / totalSeconds); // 0 to 1
  // For pomodoro: drain downwards (progress increases, fill decreases)
  // For break: refill upwards (progress increases, fill increases)
  const fillPercentage = isPomodoro ? (1 - progress) * 100 : progress * 100;

  return (
    <div className="flex h-screen bg-[#EBEEF5] overflow-hidden relative">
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
            title="Overview"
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
        {/* Sticky Top Header */}
        <div className="sticky top-0 z-10 bg-[#EBEEF5] px-8 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <h1 className="text-lg text-[#6F5C82] font-normal" style={{ fontFamily: 'var(--font-dx-figgle), sans-serif' }}>Overview</h1>
              
              {/* Search Bar */}
              <SearchBar />
            </div>

            <div className="flex items-center gap-4">
              {/* User Profile Menu */}
              <UserMenu />
            </div>
          </div>

          {/* Date Display */}
          <h2 className="text-[48px] font-normal text-[#3B1B5C] leading-[60px]" style={{ fontFamily: 'var(--font-dx-figgle), system-ui, sans-serif' }}>
            {formatDate()}
          </h2>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-10 py-8 relative">
          <div className="flex gap-12 h-full relative">
            {/* Left Column - How are you Feeling? (Full Height) */}
            <div className="w-1/2 bg-white rounded-[32px] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] border border-[#736EAE] p-6 flex flex-col">
              <h3 className="text-[36px] text-[#574669] font-bold mb-6" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                How are you Feeling?
              </h3>

              {/* Mood Selector */}
              <div className="mb-6">
                <div className="flex items-center justify-center gap-4 mb-4">
                  {[
                    { value: 'TERRIBLE', emoji: '😢', label: 'Terrible' },
                    { value: 'BAD', emoji: '😕', label: '' },
                    { value: 'NEUTRAL', emoji: '😐', label: '' },
                    { value: 'GOOD', emoji: '🙂', label: '' },
                    { value: 'GREAT', emoji: '😄', label: 'Great' },
                  ].map((mood) => (
                    <button
                      key={mood.value}
                      onClick={() => handleMoodSelect(mood.value)}
                      className={`flex flex-col items-center gap-2 transition-all ${
                        selectedMood === mood.value
                          ? 'scale-110'
                          : 'hover:scale-105'
                      }`}
                      disabled={isSaving}
                    >
                      <div
                        className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl border-2 transition-all ${
                          selectedMood === mood.value
                            ? 'bg-[#736EAE] border-[#736EAE] shadow-lg'
                            : 'bg-[#EBEEF5] border-[#736EAE]/30 hover:border-[#736EAE]'
                        }`}
                      >
                        {mood.emoji}
                      </div>
                      {mood.label && (
                        <span
                          className={`text-sm font-normal ${
                            selectedMood === mood.value
                              ? 'text-[#3B1B5C] font-bold'
                              : 'text-[#6F5C82]'
                          }`}
                          style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                        >
                          {mood.label}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Journal Text Area */}
              <div className="mb-6 flex-1 flex flex-col">
                <label
                  className="text-sm text-[#3B1B5C] font-bold mb-2"
                  style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                >
                  Journal Your Day
                </label>
                <textarea
                  value={journalText}
                  onChange={(e) => handleJournalChange(e.target.value)}
                  placeholder={userName ? `What do you want to accomplish today ${userName}?` : 'What do you want to accomplish today?'}
                  className="flex-1 w-full p-4 bg-[#EBEEF5] rounded-[16px] border border-[#736EAE]/30 focus:outline-none focus:ring-2 focus:ring-[#736EAE] focus:border-[#736EAE] resize-none text-[#3B1B5C]"
                  style={{ fontFamily: 'var(--font-inter), sans-serif', minHeight: '150px' }}
                />
              </div>

              {/* Calendar Grid - Mood History */}
              <div className="mt-auto">
                <h4
                  className="text-lg text-[#574669] font-bold mb-3"
                  style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                >
                  Mood History
                </h4>
                {/* Days of week */}
                <div className="grid grid-cols-7 gap-2 mb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div
                      key={day}
                      className="text-center text-xs text-[#3B1B5C] font-normal"
                      style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Dates with Mood Indicators */}
                <div className="grid grid-cols-7 gap-2">
                  {(() => {
                    const today = new Date();
                    const currentDate = new Date(today);
                    currentDate.setDate(currentDate.getDate() - 6); // Start 6 days ago
                    
                    const dates = [];
                    for (let i = 0; i < 7; i++) {
                      const date = new Date(currentDate);
                      date.setDate(date.getDate() + i);
                      dates.push(date);
                    }

                    return dates.map((date, index) => {
                      const dateStr = date.toISOString().split('T')[0];
                      const entry = moodHistory.find((e) => {
                        const entryDate = new Date(e.date);
                        return entryDate.toISOString().split('T')[0] === dateStr;
                      });

                      const isToday =
                        date.toDateString() === today.toDateString();

                      const moodEmojis = {
                        TERRIBLE: '😢',
                        BAD: '😕',
                        NEUTRAL: '😐',
                        GOOD: '🙂',
                        GREAT: '😄',
                      };

                      return (
                        <div
                          key={index}
                          className={`flex flex-col items-center justify-center p-2 rounded-lg ${
                            isToday
                              ? 'bg-[#ACBBF5] border-2 border-[#736EAE]'
                              : 'bg-[#EBEEF5]'
                          }`}
                        >
                          <div
                            className={`text-xs font-normal mb-1 ${
                              isToday ? 'text-[#3B1B5C] font-bold' : 'text-[#6F5C82]'
                            }`}
                            style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                          >
                            {date.getDate()}
                          </div>
                          {entry?.mood && (
                            <div className="text-lg">
                              {moodEmojis[entry.mood]}
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>

            {/* Right Column - Pomodoro and Upcoming */}
            <div className="w-1/2 flex flex-col gap-8">
              {/* Pomodoro */}
              <div className="bg-white rounded-[32px] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] border border-[#736EAE] p-6 relative">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-[36px] text-[#574669] font-bold flex items-center gap-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                    {isPomodoro ? (
                      <>
                        Pomodoro
                        <span className="inline-block w-8 h-8 rounded-full bg-[#E63946] relative" style={{
                          boxShadow: 'inset -2px -2px 0px rgba(0,0,0,0.2), 2px 2px 0px rgba(255,255,255,0.3)'
                        }}>
                          <span className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-[#2D5016] rounded-full"></span>
                        </span>
                      </>
                    ) : (
                      'Break'
                    )}
                </h3>
                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="w-8 h-8 rounded-full border border-[#736EAE] flex items-center justify-center hover:bg-[#EBEEF5] transition-colors"
                    title="Settings"
                  >
                    <svg className="w-4 h-4 text-[#3B1B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </button>
                </div>

                {/* Settings Menu */}
                {showSettings && (
                  <div className="absolute top-20 right-6 bg-white rounded-[20px] border border-[#736EAE] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] p-4 z-10 min-w-[200px]">
                    <div className="mb-4">
                      <label className="text-sm text-[#3B1B5C] font-bold mb-2 block" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        Pomodoro (minutes)
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handlePomodoroTimeChange(Math.max(1, pomodoroMinutes - 1))}
                          className="w-8 h-8 rounded-full border border-[#736EAE] flex items-center justify-center hover:bg-[#EBEEF5]"
                          disabled={isRunning}
                        >
                          <span className="text-[#3B1B5C]">-</span>
                        </button>
                        <input
                          type="number"
                          min="1"
                          max="60"
                          value={pomodoroMinutes}
                          onChange={(e) => handlePomodoroTimeChange(Math.max(1, Math.min(60, parseInt(e.target.value) || 1)))}
                          disabled={isRunning}
                          className="w-16 text-center text-[#3B1B5C] font-bold border border-[#736EAE] rounded-full px-2 py-1"
                          style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                        />
                        <button
                          onClick={() => handlePomodoroTimeChange(Math.min(60, pomodoroMinutes + 1))}
                          className="w-8 h-8 rounded-full border border-[#736EAE] flex items-center justify-center hover:bg-[#EBEEF5]"
                          disabled={isRunning}
                        >
                          <span className="text-[#3B1B5C]">+</span>
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-[#3B1B5C] font-bold mb-2 block" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        Break (minutes)
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleBreakTimeChange(Math.max(1, breakMinutes - 1))}
                          className="w-8 h-8 rounded-full border border-[#736EAE] flex items-center justify-center hover:bg-[#EBEEF5]"
                          disabled={isRunning}
                        >
                          <span className="text-[#3B1B5C]">-</span>
                        </button>
                        <input
                          type="number"
                          min="1"
                          max="60"
                          value={breakMinutes}
                          onChange={(e) => handleBreakTimeChange(Math.max(1, Math.min(60, parseInt(e.target.value) || 1)))}
                          disabled={isRunning}
                          className="w-16 text-center text-[#3B1B5C] font-bold border border-[#736EAE] rounded-full px-2 py-1"
                          style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                        />
                        <button
                          onClick={() => handleBreakTimeChange(Math.min(60, breakMinutes + 1))}
                          className="w-8 h-8 rounded-full border border-[#736EAE] flex items-center justify-center hover:bg-[#EBEEF5]"
                          disabled={isRunning}
                        >
                          <span className="text-[#3B1B5C]">+</span>
                        </button>
                      </div>
                </div>
              </div>
                )}
                
                <div className="flex items-center gap-6">
                  {/* Circular Progress Indicator */}
                  <div className="relative w-32 h-32">
                    <svg className="w-32 h-32" viewBox="0 0 120 120">
                      <defs>
                        {/* Clip path to show progress from bottom (draining/filling effect) */}
                        <clipPath id={`progress-clip-${isPomodoro ? 'pomo' : 'break'}`}>
                          <rect 
                            x="0" 
                            y={120 - (120 * fillPercentage / 100)} 
                            width="120" 
                            height={120 * fillPercentage / 100} 
                            style={{ transition: 'y 0.3s ease-out, height 0.3s ease-out' }}
                          />
                        </clipPath>
                      </defs>
                      {/* Background circle border */}
                      <circle
                        cx="60"
                        cy="60"
                        r="54"
                        fill="none"
                        stroke="#EBEEF5"
                        strokeWidth="8"
                      />
                      {/* Filled circle that gets clipped to show drain/fill effect */}
                      <circle
                        cx="60"
                        cy="60"
                        r="54"
                        fill={isPomodoro ? "#736EAE" : "#ACBBF5"}
                        clipPath={`url(#progress-clip-${isPomodoro ? 'pomo' : 'break'})`}
                        style={{
                          transition: 'fill 0.3s ease-out',
                        }}
                      />
                    </svg>
                    {/* Center content */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-xs text-[#3B1B5C] font-bold mb-1" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                          {isPomodoro ? 'Work' : 'Break'}
                        </div>
                        <div className="text-lg text-[#3B1B5C] font-bold" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                          {Math.round(fillPercentage)}%
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Digital Timer and Controls */}
                  <div className="flex-1">
                    <div className="bg-white rounded-full px-6 py-3 mb-4 border border-[#736EAE] shadow-[0px_2px_2px_rgba(0,0,0,0.25)]">
                      <div className="text-2xl text-[#3B1B5C] font-bold text-center" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        {formatTimer(timeRemaining)}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={handleStartPause}
                        className="bg-[#736EAE] text-white px-6 py-2 rounded-full text-sm font-bold hover:bg-[#5a4f8a] transition-colors" 
                        style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                      >
                        {isRunning ? 'Pause' : timeRemaining === 0 ? 'Restart' : 'Start'}
                      </button>
                      <button 
                        onClick={handleSkip}
                        className="w-8 h-8 rounded-full border border-[#736EAE] flex items-center justify-center hover:bg-[#EBEEF5] transition-colors"
                        title="Skip"
                      >
                        <svg className="w-4 h-4 text-[#3B1B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                      <button 
                        onClick={handleReset}
                        className="w-8 h-8 rounded-full border border-[#736EAE] flex items-center justify-center hover:bg-[#EBEEF5] transition-colors"
                        title="Reset"
                      >
                        <svg className="w-4 h-4 text-[#3B1B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Upcoming */}
              <div className="bg-white rounded-[32px] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] border border-[#736EAE] p-6 flex-1 flex flex-col relative">
                {/* Cloud Decoration */}
                <div className="absolute -top-8 -right-8 z-10 pointer-events-none">
                  <img 
                    src="/pixel-art/clouds.png" 
                    alt="Cloud" 
                    className="pixel-art" 
                    style={{ width: '250px', height: 'auto' }} 
                  />
                </div>
                <h3 className="text-[36px] text-[#574669] font-bold mb-6" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                  Today
                </h3>
                
                {/* Upcoming items list */}
                <div className="flex-1 overflow-y-auto">
                  {upcomingItems.length === 0 ? (
                    <div className="flex items-center justify-center h-full min-h-[200px]">
                      <p className="text-[#6F5C82] text-lg text-center" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        Nothing planned for today
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {upcomingItems.map((item, index) => (
                        <div
                          key={`${item.type}-${item.id || index}`}
                          className="bg-[#EBEEF5] rounded-[16px] p-4 border border-[#736EAE]/30 hover:border-[#736EAE] transition-colors"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                                  item.type === 'event' 
                                    ? 'bg-[#736EAE] text-white' 
                                    : 'bg-[#ACBBF5] text-[#3B1B5C]'
                                }`} style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                  {item.type === 'event' ? 'Event' : 'Assignment'}
                                </span>
                              </div>
                              <h4 className="text-[#3B1B5C] font-bold text-lg mb-1" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                {item.title}
                              </h4>
                              {item.time && (
                                <p className="text-[#6F5C82] text-sm" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                  {item.type === 'event' 
                                    ? formatTime(item.time)
                                    : `Due: ${formatTime(item.time)}`
                                  }
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

