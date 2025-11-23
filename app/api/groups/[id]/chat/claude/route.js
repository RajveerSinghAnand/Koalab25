import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';
import { callClaude, SYSTEM_PROMPTS } from '@/utils/claude';
import { buildContextForChat, getChatHistoryContext } from '@/utils/claude-context';

// POST /api/groups/[id]/chat/claude - Get Claude AI response
export async function POST(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id: groupId } = resolvedParams;
    const body = await request.json();

    const { message, context = [] } = body;

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Build database context for Claude
    const userId = user?.id || 'mock-user';
    const databaseContext = await buildContextForChat('group_chat', {
      userId,
      groupId
    });

    // Get recent chat messages for conversation context
    let chatContext = [];
    try {
      const chat = await prisma.groupChat.findUnique({
        where: { groupId },
        include: {
          messages: {
            include: {
              sender: {
                select: {
                  id: true,
                  name: true
                }
              }
            },
            orderBy: { createdAt: 'desc' },
            take: 10
          }
        }
      });

      if (chat && chat.messages) {
        // Reverse to get chronological order
        chatContext = chat.messages.reverse().map(msg => ({
          content: msg.content,
          senderType: msg.senderType,
          sender: msg.sender ? { name: msg.sender.name } : null
        }));
      }
    } catch (error) {
      console.warn('Error fetching chat context:', error);
    }

    // Merge with provided context (if any)
    const fullContext = [...chatContext, ...context];

    // Get Claude's response with database context
    const claudeResponse = await callClaude(message, fullContext, {
      systemPrompt: SYSTEM_PROMPTS.GROUP_CHAT,
      databaseContext,
      maxTokens: 4096
    });

    // Save Claude's message to chat
    const userId = user?.id || 'mock-user';

    try {
      // Ensure chat exists
      let chat = await prisma.groupChat.findUnique({
        where: { groupId },
      });

      if (!chat) {
        chat = await prisma.groupChat.create({
          data: { groupId },
        });
      }

      const aiMessage = await prisma.chatMessage.create({
        data: {
          chatId: chat.id,
          senderId: null,
          senderType: 'AI',
          content: claudeResponse,
        },
      });

      return NextResponse.json(aiMessage);
    } catch (dbError) {
      console.warn('Database error, using file storage:', dbError);

      // In development, save to file storage
      if (process.env.NODE_ENV === 'development') {
        const aiMessage = {
          id: `msg-ai-${Date.now()}`,
          chatId: `chat-${groupId}`,
          senderId: null,
          senderType: 'AI',
          content: claudeResponse,
          sender: null,
          createdAt: new Date().toISOString(),
        };

        // Save to file storage
        try {
          const fs = require('fs').promises;
          const path = require('path');
          const storagePath = path.join(process.cwd(), '.koalab-storage.json');

          let storage = { assignments: [], files: [], groups: [], messages: [] };
          try {
            const data = await fs.readFile(storagePath, 'utf-8');
            storage = JSON.parse(data);
          } catch {
            // File doesn't exist
          }

          if (!storage.messages) storage.messages = [];
          storage.messages.push({ ...aiMessage, groupId });
          await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');
        } catch (storageError) {
          console.error('Error saving to file storage:', storageError);
        }

        return NextResponse.json(aiMessage);
      }
      throw dbError;
    }
  } catch (error) {
    console.error('Error getting Claude response:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get Claude response' },
      { status: 500 }
    );
  }
}

