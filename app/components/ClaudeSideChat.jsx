'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { useClaudeChat } from '@/contexts/ClaudeChatContext';
import { useRouter, usePathname } from 'next/navigation';

export default function ClaudeSideChat() {
  const { isOpen, toggleChat, messages, setMessages, addMessage } = useClaudeChat();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Initialize with welcome message
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: "Hi! I'm Claude, your assistant. I can help you with:\n- Calendar events\n- Assignments\n- Study planning\n- General questions\n\nWhat would you like to do?"
      }]);
    }
  }, [isOpen, messages.length, setMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getContextForPage = async () => {
    // Get context based on current page
    if (pathname === '/calendar') {
      try {
        const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
        const headers = {};
        if (accessToken) {
          headers['Authorization'] = `Bearer ${accessToken}`;
        }
        const response = await fetch('/api/calendar/events', { headers });
        if (response.ok) {
          const events = await response.json();
          return { events: events.map(e => ({
            title: e.title,
            start: e.start,
            end: e.end,
            source: e.source
          })) };
        }
      } catch (error) {
        console.error('Error fetching calendar events:', error);
      }
    }
    return {};
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim()
    };

    addMessage(userMessage);
    setInput('');
    setLoading(true);

    try {
      const context = await getContextForPage();
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const headers = {
        'Content-Type': 'application/json',
      };
      if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
      }

      // Determine which API endpoint to use based on current page
      let apiEndpoint = '/api/claude';
      if (pathname === '/calendar') {
        apiEndpoint = '/api/calendar/claude';
      }

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: userMessage.content,
          ...context
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error || 'Failed to get Claude response';
        throw new Error(errorMessage);
      }
      
      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response || data.content || 'I apologize, but I encountered an error processing your request.'
      };

      addMessage(assistantMessage);

      // Refresh page data if action was performed
      if (data.actionPerformed) {
        // Trigger a custom event that pages can listen to
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('claude-action-performed', { 
            detail: { pathname, actionType: data.actionType } 
          }));
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = error.message || 'Sorry, I encountered an error. Please try again.';
      addMessage({
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Sorry, I encountered an error: ${errorMessage}`
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Side Chat Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-96 bg-white shadow-2xl z-[60] transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        } flex flex-col`}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-[#EBEEF5]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden">
              <Image src="/pixel-art/claude_chat.png" alt="Claude" width={40} height={40} className="rounded-full" style={{ objectFit: 'contain' }} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Claude</h2>
              <p className="text-xs text-gray-500">Your AI Assistant</p>
            </div>
          </div>
          <button
            onClick={toggleChat}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#EBEEF5]">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                  message.role === 'user'
                    ? 'bg-[#736EAE] text-white'
                    : 'bg-white text-gray-900 border border-gray-200'
                }`}
              >
                <p className="whitespace-pre-wrap text-sm">{message.content}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-white rounded-2xl px-4 py-3 border border-gray-200">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-4 border-t border-gray-200 bg-white">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Claude..."
              className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#736EAE] text-sm"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-4 py-2.5 bg-[#736EAE] text-white rounded-xl hover:bg-[#5a5489] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
            >
              Send
            </button>
          </div>
        </form>
      </div>

    </>
  );
}

