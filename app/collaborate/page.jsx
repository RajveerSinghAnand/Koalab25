'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import UserMenu from '@/app/components/UserMenu';

export default function CollaboratePage() {
  const router = useRouter();
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [events, setEvents] = useState([]);
  const [deadlines, setDeadlines] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isGroupDropdownOpen, setIsGroupDropdownOpen] = useState(false);

  useEffect(() => {
    fetchGroups();
  }, []);

  useEffect(() => {
    if (selectedGroupId) {
      fetchGroupData();
    }
  }, [selectedGroupId]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isGroupDropdownOpen && !event.target.closest('.group-dropdown')) {
        setIsGroupDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isGroupDropdownOpen]);

  const fetchGroups = async () => {
    try {
      const response = await fetch('/api/groups');
      if (response.ok) {
        const data = await response.json();
        setGroups(data);
        if (data.length > 0 && !selectedGroupId) {
          setSelectedGroupId(data[0].id);
        }
      }
    } catch (err) {
      console.error('Error fetching groups:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGroupData = async () => {
    if (!selectedGroupId) return;

    try {
      // Fetch group details
      const groupResponse = await fetch(`/api/groups/${selectedGroupId}`);
      let groupData = null;
      if (groupResponse.ok) {
        groupData = await groupResponse.json();
        setGroup(groupData);
        setMembers(groupData.members || []);
      }

      // Fetch events (meetings)
      const eventsResponse = await fetch(`/api/groups/${selectedGroupId}/calendar/events`);
      if (eventsResponse.ok) {
        const eventsData = await eventsResponse.json();
        setEvents(eventsData);
        
        // Separate upcoming meetings and deadlines
        const now = new Date();
        const deadlineEvents = eventsData.filter(e => 
          e.title?.toLowerCase().includes('deadline') || 
          e.title?.toLowerCase().includes('due') ||
          e.title?.toLowerCase().includes('brainstorming') ||
          e.title?.toLowerCase().includes('presentation') ||
          e.title?.toLowerCase().includes('evaluation') ||
          e.source === 'AI_DETECTED'
        );
        
        // Get members for avatars
        const groupMembers = groupData?.members || [];
        const defaultAvatar = groupMembers.length > 0 ? groupMembers[0]?.user?.name?.charAt(0).toUpperCase() || '?' : '?';
        
        setDeadlines(deadlineEvents.map(e => {
          const date = new Date(e.start);
          const day = String(date.getDate()).padStart(2, '0');
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const year = String(date.getFullYear()).slice(-2);
          return {
            id: e.id,
            date: `${day}/${month}/${year}`,
            title: e.title,
            avatar: defaultAvatar
          };
        }));
        
        // Tasks are similar to deadlines for now
        setTasks(deadlineEvents.map(e => {
          const date = new Date(e.start);
          const day = String(date.getDate()).padStart(2, '0');
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const year = String(date.getFullYear()).slice(-2);
          return {
            id: e.id,
            date: `${day}/${month}/${year}`,
            title: e.title
          };
        }));
      }

      // Fetch chat messages
      const chatResponse = await fetch(`/api/groups/${selectedGroupId}/chat/messages`);
      if (chatResponse.ok) {
        const chatData = await chatResponse.json();
        setChatMessages(chatData.slice(-1)); // Last message
      }
    } catch (err) {
      console.error('Error fetching group data:', err);
    }
  };

  const handleGenerateDeadlines = async () => {
    try {
      const response = await fetch(`/api/groups/${selectedGroupId}/chat/detect-deadlines`, {
        method: 'POST',
      });
      if (response.ok) {
        await fetchGroupData(); // Refresh data
      }
    } catch (err) {
      console.error('Error generating deadlines:', err);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).replace(':', ':');
  };

  const getUpcomingMeetings = () => {
    const now = new Date();
    return events
      .filter(e => new Date(e.start) >= now)
      .filter(e => e.title?.toLowerCase().includes('meeting'))
      .slice(0, 2)
      .map(e => ({
        id: e.id,
        title: e.title || 'Group Meeting',
        course: group?.name || 'CSC289',
        time: `${formatTime(e.start)}-${formatTime(e.end)}`
      }));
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
        <div className="sticky top-0 z-10 bg-[#EBEEF5] px-8 py-4 border-b border-[#746FA7]/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Logo */}
              <img src="/pixel-art/logo.svg" alt="KoaLab" className="pixel-art" style={{ width: '50px', height: 'auto' }} />
              
              {/* Search Bar */}
              <div className="relative w-[395px]">
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2">
                  <svg className="w-5 h-5 text-[#3B1B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search To Do, Assignment, Groups ..."
                  className="w-full pl-12 pr-4 py-2.5 bg-white rounded-full border border-gray-200 shadow-[0px_3.999999761581421px_3.999999761581421px_rgba(0,0,0,0.25)] focus:outline-none focus:ring-2 focus:ring-[#736EAE] text-sm text-[#6F5C82] font-normal"
                  style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* User Profile Menu */}
              <UserMenu />
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6 relative">
          {/* Cloud Decoration */}
          <div className="absolute top-16 right-8 z-0">
            <img src="/pixel-art/clouds.png" alt="Cloud" className="pixel-art" style={{ width: '544px', height: 'auto', opacity: 0.3 }} />
            </div>

          <div className="flex gap-6 relative z-10">
            {/* Left Panel - Group Details */}
            <div className="flex-1">
              {/* Group Selector - Above Title */}
              <div className="mb-4">
                <div className="relative group-dropdown inline-block">
                  <button
                    onClick={() => setIsGroupDropdownOpen(!isGroupDropdownOpen)}
                    className="px-4 py-2 bg-transparent rounded-full border border-[#736EAE] text-[#736EAE] text-sm font-medium flex items-center gap-2 hover:bg-[#EBEEF5] transition-colors"
                    style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                  >
                    {group?.name || 'Select Group'}
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {isGroupDropdownOpen && (
                    <div className="absolute left-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-[#3B1B5C] z-20">
                      {groups.map((g) => (
                        <button
                          key={g.id}
                          onClick={() => {
                            setSelectedGroupId(g.id);
                            setIsGroupDropdownOpen(false);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-[#EBEEF5] transition-colors text-[#3B1B5C]"
                          style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                        >
                          {g.name}
                  </button>
                ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Title */}
              <h1 className="text-[48px] font-normal text-[#3B1B5C] leading-[60px] mb-8" style={{ fontFamily: 'var(--font-dx-aiter), system-ui, sans-serif' }}>
                Group Manager
              </h1>

              {loading ? (
                <div className="text-center py-12 text-[#6F5C82]">Loading...</div>
              ) : group ? (
                <div className="bg-white rounded-[32px] p-8 border border-[#574669] shadow-[4px_4px_4px_rgba(0,0,0,0.25)]">
                  {/* Group Name */}
                  <h2 className="text-[28px] font-bold text-[#574669] mb-6" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                    {group.name}
                  </h2>

                  {/* Group Members */}
                  <div className="flex items-center gap-1 mb-8">
                    {members.slice(0, 3).map((member, index) => (
                      <div
                        key={member.id || index}
                        className="w-10 h-10 rounded-full bg-[#736EAE] flex items-center justify-center text-white font-semibold text-sm overflow-hidden"
                      >
                        {member.user?.name?.charAt(0).toUpperCase() || '?'}
                      </div>
                    ))}
                    {members.length > 3 && (
                      <div className="w-6 h-6 rounded-lg bg-[#F5F5F5] flex items-center justify-center text-[#757575] font-normal text-xs px-1">
                        +{members.length - 3}
                      </div>
                    )}
                  </div>

                  {/* Upcoming Section */}
                  <div className="mb-8">
                    <h3 className="text-[20px] font-bold text-[#574669] mb-4" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                      Upcoming
                    </h3>
                    <div className="space-y-4">
                      {getUpcomingMeetings().map((meeting, index) => (
                        <div
                          key={meeting.id}
                          className="bg-[#D5DAE8] rounded-[20px] p-4 shadow-[0px_4px_4px_rgba(0,0,0,0.25)] relative"
                          style={{ width: '158px', height: '133px' }}
                        >
                          <div className="absolute left-2.5 top-4">
                            <div className="w-8 h-8 rounded-full bg-[#EA477B] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] flex items-center justify-center">
                              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                              </svg>
                            </div>
                          </div>
                          <div className="ml-16 mt-2">
                            <p className="text-sm font-bold text-[#3B1B5C] leading-5" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                              {meeting.title}
                            </p>
                            <p className="text-sm text-[#3B1B5C] leading-5 mt-1" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                              {meeting.course}
                            </p>
                            <p className="text-sm text-[#3B1B5C] leading-5" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                              {meeting.time}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Deadlines Section */}
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-[20px] font-bold text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        Deadlines
                      </h3>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleGenerateDeadlines}
                          className="px-3 py-1 bg-[#736EAE] text-white rounded-full text-[10px] font-medium hover:bg-[#5a5489] transition-colors"
                  style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                        >
                          Generate
                        </button>
                        <button className="w-6 h-6 rounded-full bg-[#736EAE] text-white flex items-center justify-center hover:bg-[#5a5489] transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                        </button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {deadlines.map((deadline) => (
                        <div key={deadline.id} className="flex items-center gap-3">
                          <div className="w-[62px] text-sm text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                            {deadline.date}
                          </div>
                          <div className="w-px h-4 bg-[#746FA7]"></div>
                          <div className="flex-1 text-sm font-bold text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                            {deadline.title}
                          </div>
                          <div className="w-6 h-6 rounded-full bg-[#736EAE] flex items-center justify-center text-white text-xs font-semibold overflow-hidden">
                            <span className="text-xs text-white">{deadline.avatar}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tasks Section */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-[20px] font-bold text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        Tasks
                      </h3>
                      <div className="flex items-center gap-2">
                <button
                          onClick={handleGenerateDeadlines}
                          className="px-3 py-1 bg-[#736EAE] text-white rounded-full text-[10px] font-medium hover:bg-[#5a5489] transition-colors"
                  style={{ fontFamily: 'var(--font-inter), sans-serif' }}
                >
                          Generate
                        </button>
                        <button className="w-6 h-6 rounded-full bg-[#736EAE] text-white flex items-center justify-center hover:bg-[#5a5489] transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                        </button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {tasks.map((task) => (
                        <div key={task.id} className="flex items-center gap-3">
                          <div className="w-[62px] text-sm text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                            {task.date}
                          </div>
                          <div className="w-px h-4 bg-[#746FA7]"></div>
                          <div className="flex-1 text-sm font-bold text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                            {task.title}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-[32px] p-8 border border-[#574669] flex items-center justify-center">
                  <p className="text-[#6F5C82]">No group selected</p>
                </div>
              )}
            </div>

            {/* Right Panel - Actions and Chat */}
            <div className="w-[418px] flex flex-col gap-4">
              {/* Action Buttons - Side by Side */}
              <div className="flex gap-4">
                <button className="flex-1 bg-white rounded-[20px] p-4 border border-[#3B1B5C] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] flex items-center gap-3 hover:bg-[#EBEEF5] transition-colors h-[61px]">
                  <img src="/pixel-art/calendar.png" alt="Calendar" className="pixel-art" style={{ width: '32px', height: 'auto' }} />
                  <span className="text-[#736EAE] font-bold text-base" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                    Create meeting
                  </span>
                </button>
                <button className="flex-1 bg-white rounded-[20px] p-4 border border-[#3B1B5C] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] flex items-center gap-3 hover:bg-[#EBEEF5] transition-colors h-[61px]">
                  <img src="/pixel-art/file.png" alt="File" className="pixel-art" style={{ width: '32px', height: 'auto' }} />
                  <span className="text-[#736EAE] font-bold text-base" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                    Group files
                  </span>
                </button>
              </div>

              {/* Chat Section */}
              <div className="flex-1 bg-white rounded-[20px] p-4 border border-[#3B1B5C] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] flex flex-col min-h-[438px]">
                <h3 className="text-[20px] font-bold text-[#574669] mb-4" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                  Chat
                </h3>
                
                {/* Chat Members */}
                <div className="flex items-center gap-1 mb-4">
                  {members.slice(0, 3).map((member, index) => (
                    <div
                      key={member.id || index}
                      className="w-10 h-10 rounded-full bg-[#736EAE] flex items-center justify-center text-white font-semibold text-sm overflow-hidden"
                    >
                      {member.user?.name?.charAt(0).toUpperCase() || '?'}
                    </div>
                  ))}
                </div>

                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto mb-4">
                  {chatMessages.length > 0 ? (
                    <div className="px-2 py-1.5 bg-[#F5F5F5] rounded-lg border border-[#D9D9D9]">
                      <p className="text-base text-[#1E1E1E]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        {chatMessages[0]?.sender?.name || 'You'}: {chatMessages[0]?.content || 'just booked a meeting for friday with u guys. we need to finish the brainstorming'}
                      </p>
                    </div>
                  ) : (
                    <div className="px-2 py-1.5 bg-[#F5F5F5] rounded-lg border border-[#D9D9D9]">
                      <p className="text-base text-[#1E1E1E]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        just booked a meeting for friday with u guys. we need to finish the brainstorming
                      </p>
                    </div>
                  )}
                </div>

                {/* Need Help Button */}
                <div className="relative">
                  <button className="w-full bg-white rounded-[40px] p-3 border border-[#736EAE] shadow-[4px_4px_0px_#736EAE] flex items-center justify-center gap-2 hover:bg-[#EBEEF5] transition-colors">
                    <img src="/pixel-art/claude_chat.png" alt="Help" className="pixel-art" style={{ width: '45px', height: '45px' }} />
                    <span className="text-[#574669] font-bold text-base" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                      Need Help?
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
