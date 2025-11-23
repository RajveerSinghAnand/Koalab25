'use client';

import { createContext, useContext, useState } from 'react';

const ClaudeChatContext = createContext();

export function ClaudeChatProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);

  const toggleChat = () => {
    setIsOpen(prev => !prev);
  };

  const addMessage = (message) => {
    setMessages(prev => [...prev, message]);
  };

  const clearMessages = () => {
    setMessages([]);
  };

  return (
    <ClaudeChatContext.Provider value={{
      isOpen,
      toggleChat,
      messages,
      setMessages,
      addMessage,
      clearMessages
    }}>
      {children}
    </ClaudeChatContext.Provider>
  );
}

export function useClaudeChat() {
  const context = useContext(ClaudeChatContext);
  if (!context) {
    throw new Error('useClaudeChat must be used within ClaudeChatProvider');
  }
  return context;
}

