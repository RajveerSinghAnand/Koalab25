'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SearchBar() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Search functionality
  const performSearch = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    setIsSearching(true);
    try {
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const authHeaders = {};
      if (accessToken) {
        authHeaders['Authorization'] = `Bearer ${accessToken}`;
      }

      // Search across all resources
      const [assignmentsRes, filesRes, groupsRes, eventsRes] = await Promise.allSettled([
        fetch('/api/assignments', { headers: authHeaders }).catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch('/api/files', { headers: authHeaders }).catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch('/api/groups', { headers: authHeaders }).catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch('/api/calendar/events', { headers: authHeaders }).catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
      ]);

      const results = [];
      const queryLower = query.toLowerCase();

      // Process assignments
      if (assignmentsRes.status === 'fulfilled' && assignmentsRes.value.ok) {
        const assignments = await assignmentsRes.value.json();
        assignments.forEach(assignment => {
          if (assignment.title?.toLowerCase().includes(queryLower) ||
              assignment.description?.toLowerCase().includes(queryLower)) {
            results.push({
              type: 'assignment',
              id: assignment.id,
              title: assignment.title,
              subtitle: assignment.course?.name || 'Assignment',
              route: '/assignments',
            });
          }
        });
      }

      // Process files
      if (filesRes.status === 'fulfilled' && filesRes.value.ok) {
        const files = await filesRes.value.json();
        files.forEach(file => {
          const fileName = file.path?.split('/').pop() || '';
          if (fileName.toLowerCase().includes(queryLower)) {
            results.push({
              type: 'file',
              id: file.id,
              title: fileName,
              subtitle: 'File',
              route: '/assignments',
            });
          }
        });
      }

      // Process groups
      if (groupsRes.status === 'fulfilled' && groupsRes.value.ok) {
        const groups = await groupsRes.value.json();
        groups.forEach(group => {
          if (group.name?.toLowerCase().includes(queryLower)) {
            results.push({
              type: 'group',
              id: group.id,
              title: group.name,
              subtitle: 'Group',
              route: '/collaborate',
            });
          }
        });
      }

      // Process calendar events
      if (eventsRes.status === 'fulfilled' && eventsRes.value.ok) {
        const events = await eventsRes.value.json();
        events.forEach(event => {
          if (event.title?.toLowerCase().includes(queryLower)) {
            const eventDate = new Date(event.start);
            results.push({
              type: 'event',
              id: event.id,
              title: event.title,
              subtitle: `Event - ${eventDate.toLocaleDateString()}`,
              route: '/calendar',
            });
          }
        });
      }

      setSearchResults(results);
      setShowSearchResults(results.length > 0);
    } catch (error) {
      console.error('Error performing search:', error);
      setSearchResults([]);
      setShowSearchResults(false);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    // Debounce search
    clearTimeout(window.searchTimeout);
    window.searchTimeout = setTimeout(() => {
      performSearch(query);
    }, 300);
  };

  const handleSearchResultClick = (result) => {
    setSearchQuery('');
    setShowSearchResults(false);
    setSearchResults([]);
    
    // Navigate to the appropriate page
    if (result.type === 'assignment' || result.type === 'file') {
      router.push('/assignments');
    } else if (result.type === 'group') {
      router.push('/collaborate');
    } else if (result.type === 'event') {
      router.push('/calendar');
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchResults.length > 0) {
      handleSearchResultClick(searchResults[0]);
    } else if (e.key === 'Escape') {
      setShowSearchResults(false);
      setSearchQuery('');
    }
  };

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showSearchResults && !event.target.closest('.search-container')) {
        setShowSearchResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showSearchResults]);

  return (
    <div className="relative w-[395px] search-container">
      <div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
        <svg className="w-5 h-5 text-[#3B1B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      <input
        type="text"
        value={searchQuery}
        onChange={handleSearchChange}
        onKeyDown={handleSearchKeyDown}
        onFocus={() => searchResults.length > 0 && setShowSearchResults(true)}
        placeholder="Search To Do, Assignment, Groups ..."
        className="w-full pl-12 pr-4 py-2.5 bg-white rounded-full border border-gray-200 shadow-[0px_3.999999761581421px_3.999999761581421px_rgba(0,0,0,0.25)] focus:outline-none focus:ring-2 focus:ring-[#736EAE] text-sm text-[#6F5C82] font-normal"
        style={{ fontFamily: 'var(--font-inter), sans-serif' }}
      />
      
      {/* Search Results Dropdown */}
      {showSearchResults && searchResults.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-[16px] border border-[#736EAE] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] z-50 max-h-96 overflow-y-auto">
          {searchResults.map((result, index) => (
            <button
              key={`${result.type}-${result.id}-${index}`}
              onClick={() => handleSearchResultClick(result)}
              className="w-full text-left px-4 py-3 hover:bg-[#EBEEF5] transition-colors border-b border-[#736EAE]/10 last:border-b-0"
            >
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  {result.type === 'assignment' && '📝'}
                  {result.type === 'file' && '📄'}
                  {result.type === 'group' && '👥'}
                  {result.type === 'event' && '📅'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#3B1B5C] truncate" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                    {result.title}
                  </div>
                  <div className="text-xs text-[#6F5C82] mt-1" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                    {result.subtitle}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
      
      {isSearching && (
        <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
          <div className="w-4 h-4 border-2 border-[#736EAE] border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
    </div>
  );
}

