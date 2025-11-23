'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';

export default function ClaudeChatModal({ isOpen, onClose, onEventCreated, events }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Initialize with welcome message
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: "Hi! I'm Claude, your calendar assistant. I can help you:\n- Add or modify events\n- Find free time slots\n- Suggest meeting times\n- Answer questions about your schedule\n\nWhat would you like to do?"
      }]);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Prepare context with current events
      const eventsContext = events.map(e => ({
        title: e.title,
        start: e.start,
        end: e.end,
        source: e.source
      }));

      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const headers = {
        'Content-Type': 'application/json',
      };
      if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
      }

      const response = await fetch('/api/calendar/claude', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: userMessage.content,
          events: eventsContext
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Show the actual error message from the API
        const errorMessage = data.error || 'Failed to get Claude response';
        console.error('Claude API error:', errorMessage);
        throw new Error(errorMessage);
      }
      
      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response || data.content || 'I apologize, but I encountered an error processing your request.'
      };

      setMessages(prev => [...prev, assistantMessage]);

      // If Claude performed any action (create, edit, delete), refresh calendar
      console.log('[ClaudeChatModal] Action performed:', data.actionPerformed, 'Action type:', data.actionType);
      if (data.actionPerformed && onEventCreated) {
        console.log('[ClaudeChatModal] Refreshing calendar...');
        onEventCreated();
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = error.message || 'Sorry, I encountered an error. Please try again.';
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Sorry, I encountered an error: ${errorMessage}\n\nPlease check:\n1. Your API key is set in .env.local\n2. Your dev server has been restarted\n3. Check the server console for detailed error messages`
      }]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl h-[600px] flex flex-col m-4">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden">
              <Image src="/pixel-art/claude_chat.png" alt="Claude" width={40} height={40} className="rounded-full" style={{ objectFit: 'contain' }} />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Claude Calendar Assistant</h2>
              <p className="text-sm text-gray-500">Ask me anything about your calendar</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  message.role === 'user'
                    ? 'bg-[#736EAE] text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >
                <p className="whitespace-pre-wrap text-sm">{message.content}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-2xl px-4 py-3">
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
        <form onSubmit={handleSend} className="p-6 border-t border-gray-200">
          <div className="flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Claude about your calendar..."
              className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#736EAE] text-sm"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-6 py-3 bg-[#736EAE] text-white rounded-xl hover:bg-[#5a5489] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

