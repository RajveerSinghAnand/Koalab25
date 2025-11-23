'use client';

import { useState, useEffect, useRef } from 'react';

export default function GroupChat({ groupId }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);

  useEffect(() => {
    if (groupId) {
      fetchMessages();
      // Set up polling for new messages
      const interval = setInterval(fetchMessages, 2000);
      return () => clearInterval(interval);
    }
  }, [groupId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = async () => {
    try {
      const response = await fetch(`/api/groups/${groupId}/chat/messages`);
      if (!response.ok) {
        throw new Error('Failed to fetch messages');
      }
      const data = await response.json();
      setMessages(data);
    } catch (err) {
      console.error('Error fetching messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    try {
      const response = await fetch(`/api/groups/${groupId}/chat/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: newMessage,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const message = await response.json();
      setMessages((prev) => [...prev, message]);
      setNewMessage('');
      
      // Check if message mentions Claude or asks a question
      if (newMessage.toLowerCase().includes('claude') || newMessage.includes('?')) {
        // Trigger Claude response
        setTimeout(() => {
          handleClaudeResponse(newMessage);
        }, 1000);
      }

      // Auto-detect deadlines in messages (check for date patterns)
      const datePattern = /\b(deadline|due|by|before)\s+([A-Za-z]+\s+\d{1,2}|\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2})/i;
      if (datePattern.test(newMessage)) {
        // Auto-detect and add deadlines
        setTimeout(() => {
          handleAutoDetectDeadlines();
        }, 2000);
      }
    } catch (err) {
      console.error('Error sending message:', err);
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleClaudeResponse = async (userMessage) => {
    try {
      const response = await fetch(`/api/groups/${groupId}/chat/claude`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          context: messages.slice(-10), // Last 10 messages for context
        }),
      });

      if (response.ok) {
        const claudeMessage = await response.json();
        setMessages((prev) => [...prev, claudeMessage]);
      }
    } catch (err) {
      console.error('Error getting Claude response:', err);
    }
  };

  const handleRequestSummary = async () => {
    try {
      const response = await fetch(`/api/groups/${groupId}/chat/summary`, {
        method: 'POST',
      });

      if (response.ok) {
        const summary = await response.json();
        // Add summary as a Claude message
        const summaryMessage = {
          id: `summary-${Date.now()}`,
          content: `📝 **Chat Summary**\n\n${summary.summary}`,
          senderType: 'AI',
          sender: null,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, summaryMessage]);
      }
    } catch (err) {
      console.error('Error getting summary:', err);
    }
  };

  const handleAutoDetectDeadlines = async () => {
    try {
      const response = await fetch(`/api/groups/${groupId}/chat/detect-deadlines`, {
        method: 'POST',
      });

      if (response.ok) {
        const result = await response.json();
        if (result.eventsCreated > 0) {
          // Add notification message from Claude
          const notificationMessage = {
            id: `deadline-${Date.now()}`,
            content: `📅 I detected ${result.eventsCreated} deadline(s) in the conversation and added them to the group calendar!`,
            senderType: 'AI',
            sender: null,
            createdAt: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, notificationMessage]);
        }
      }
    } catch (err) {
      console.error('Error detecting deadlines:', err);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="h-full flex flex-col">
      {/* Chat Header with Actions */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Group Chat
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            with Claude AI
          </span>
        </div>
        <button
          onClick={handleRequestSummary}
          className="px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          📝 Summarize Chat
        </button>
      </div>

      {/* Messages Area */}
      <div 
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {loading ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <p className="mb-2">No messages yet</p>
            <p className="text-sm">Start a conversation or ask Claude a question!</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.senderType === 'AI' ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className={`max-w-[70%] rounded-lg p-3 ${
                  message.senderType === 'AI'
                    ? 'bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800'
                    : 'bg-gray-100 dark:bg-gray-800'
                }`}
              >
                {message.senderType === 'AI' && (
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      Claude
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatTime(message.createdAt)}
                    </span>
                  </div>
                )}
                {message.senderType === 'USER' && message.sender && (
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {message.sender.name}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatTime(message.createdAt)}
                    </span>
                  </div>
                )}
                <p className="text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap">
                  {message.content}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-800">
        <form onSubmit={handleSendMessage} className="flex items-end space-x-2">
          <div className="flex-1">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder="Type a message... (Mention Claude or ask a question to get AI help)"
              rows={1}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
          💡 Tip: Mention "Claude" or ask a question to get AI assistance
        </p>
      </div>
    </div>
  );
}

