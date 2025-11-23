'use client';

import { useState, useEffect } from 'react';

export default function MeetingManager({ groupId }) {
  const [isMeetingActive, setIsMeetingActive] = useState(false);
  const [meetingNotes, setMeetingNotes] = useState('');
  const [participants, setParticipants] = useState([]);
  const [meetingStartTime, setMeetingStartTime] = useState(null);
  const [autoNotes, setAutoNotes] = useState([]);

  useEffect(() => {
    if (groupId) {
      fetchParticipants();
    }
  }, [groupId]);

  const fetchParticipants = async () => {
    try {
      const response = await fetch(`/api/groups/${groupId}/members`);
      if (response.ok) {
        const members = await response.json();
        setParticipants(members.map(m => m.user));
      }
    } catch (err) {
      console.error('Error fetching participants:', err);
    }
  };

  const startMeeting = () => {
    setIsMeetingActive(true);
    setMeetingStartTime(new Date());
    setMeetingNotes('');
    setAutoNotes([]);
    
    // Start auto-note taking simulation
    // In real implementation, this would use speech-to-text or real-time transcription
    simulateAutoNotes();
  };

  const stopMeeting = async () => {
    setIsMeetingActive(false);
    
    // Generate meeting summary using Claude
    if (meetingNotes || autoNotes.length > 0) {
      await generateMeetingSummary();
    }
  };

  const simulateAutoNotes = () => {
    // Simulate Claude taking notes
    const sampleNotes = [
      { time: '00:05', speaker: 'Alice', content: 'Discussed project timeline' },
      { time: '00:12', speaker: 'Bob', content: 'Assigned research task to Alice' },
      { time: '00:18', speaker: 'You', content: 'Deadline set for December 20th' },
    ];

    sampleNotes.forEach((note, index) => {
      setTimeout(() => {
        setAutoNotes(prev => [...prev, note]);
      }, (index + 1) * 2000);
    });
  };

  const generateMeetingSummary = async () => {
    try {
      const response = await fetch(`/api/groups/${groupId}/meetings/summary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          notes: meetingNotes,
          autoNotes: autoNotes,
          participants: participants,
          duration: meetingStartTime ? Math.floor((new Date() - meetingStartTime) / 1000 / 60) : 0,
        }),
      });

      if (response.ok) {
        const summary = await response.json();
        // Show summary in a modal or update UI
        alert('Meeting summary generated! Check the meeting notes tab.');
      }
    } catch (err) {
      console.error('Error generating summary:', err);
    }
  };

  const formatDuration = () => {
    if (!meetingStartTime) return '00:00';
    const duration = Math.floor((new Date() - meetingStartTime) / 1000);
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Meeting Manager
        </h2>
        {!isMeetingActive ? (
          <button
            onClick={startMeeting}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
          >
            🎙️ Start Meeting
          </button>
        ) : (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Recording • {formatDuration()}
              </span>
            </div>
            <button
              onClick={stopMeeting}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
            >
              Stop Meeting
            </button>
          </div>
        )}
      </div>

      {isMeetingActive && (
        <div className="space-y-4">
          {/* Auto Notes Sidebar */}
          <div className="grid grid-cols-2 gap-4">
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4 bg-white dark:bg-gray-900">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center space-x-2">
                <span>🤖</span>
                <span>Claude's Auto Notes</span>
              </h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {autoNotes.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Claude is listening and will take notes automatically...
                  </p>
                ) : (
                  autoNotes.map((note, index) => (
                    <div key={index} className="text-xs border-l-2 border-blue-500 pl-2 py-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-semibold text-blue-600 dark:text-blue-400">
                          {note.time}
                        </span>
                        <span className="text-gray-600 dark:text-gray-400">
                          {note.speaker}:
                        </span>
                      </div>
                      <p className="text-gray-700 dark:text-gray-300">{note.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Manual Notes */}
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4 bg-white dark:bg-gray-900">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Your Notes
              </h3>
              <textarea
                value={meetingNotes}
                onChange={(e) => setMeetingNotes(e.target.value)}
                placeholder="Take your own notes here..."
                className="w-full h-96 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm"
              />
            </div>
          </div>

          {/* Participants */}
          <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4 bg-white dark:bg-gray-900">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
              Participants ({participants.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {participants.map((participant) => (
                <div
                  key={participant.id}
                  className="px-3 py-1.5 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm text-gray-700 dark:text-gray-300"
                >
                  {participant.name}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!isMeetingActive && (
        <div className="text-center py-12 border border-gray-200 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-900">
          <div className="text-4xl mb-4">🎙️</div>
          <p className="text-gray-600 dark:text-gray-400 mb-2">
            No active meeting
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Start a meeting to enable Claude's automatic note-taking and deadline detection
          </p>
        </div>
      )}
    </div>
  );
}

