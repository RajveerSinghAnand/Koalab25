'use client';

import Image from 'next/image';
import { useClaudeChat } from '@/contexts/ClaudeChatContext';

export default function ClaudeChatButton() {
  const { toggleChat } = useClaudeChat();

  return (
    <button
      onClick={toggleChat}
      className="fixed bottom-8 right-8 w-16 h-16 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-110 active:scale-95 flex items-center justify-center z-50 p-0 group"
      title="Chat with Claude"
    >
      <Image 
        src="/pixel-art/claude_chat.png" 
        alt="Chat with Claude" 
        width={64} 
        height={64} 
        className="rounded-full group-active:hidden" 
        style={{ objectFit: 'contain' }} 
      />
      <Image 
        src="/pixel-art/claude_chat_pressed.png" 
        alt="Chat with Claude" 
        width={64} 
        height={64} 
        className="rounded-full hidden group-active:block" 
        style={{ objectFit: 'contain' }} 
      />
    </button>
  );
}

