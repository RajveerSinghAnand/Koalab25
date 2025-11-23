'use client';

import { AuthProvider } from '@/contexts/AuthContext';
import { ClaudeChatProvider } from '@/contexts/ClaudeChatContext';
import ClaudeSideChat from '@/app/components/ClaudeSideChat';
import ClaudeChatButton from '@/app/components/ClaudeChatButton';

export default function Providers({ children }) {
  return (
    <AuthProvider>
      <ClaudeChatProvider>
        {children}
        <ClaudeSideChat />
        <ClaudeChatButton />
      </ClaudeChatProvider>
    </AuthProvider>
  );
}

