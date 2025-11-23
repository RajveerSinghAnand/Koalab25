import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

// GET /api/groups/[id]/chat/messages - Get chat messages
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id: groupId } = resolvedParams;

    // In development, try file storage
    if (process.env.NODE_ENV === 'development') {
      try {
        const fs = require('fs').promises;
        const path = require('path');
        const storagePath = path.join(process.cwd(), '.koalab-storage.json');
        const data = await fs.readFile(storagePath, 'utf-8');
        const storage = JSON.parse(data);
        const groupMessages = storage.messages?.filter(m => m.groupId === groupId) || [];
        return NextResponse.json(groupMessages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
      } catch (storageError) {
        // Return empty array if no storage
        return NextResponse.json([]);
      }
    }

    // Try database
    if (user) {
      try {
        const group = await prisma.group.findFirst({
          where: {
            id: groupId,
            members: {
              some: { userId: user.id },
            },
          },
          include: {
            chat: {
              include: {
                messages: {
                  include: {
                    sender: {
                      select: {
                        id: true,
                        name: true,
                        email: true,
                      },
                    },
                  },
                  orderBy: {
                    createdAt: 'asc',
                  },
                },
              },
            },
          },
        });

        if (group?.chat) {
          return NextResponse.json(group.chat.messages);
        }
      } catch (dbError) {
        console.warn('Database error:', dbError);
      }
    }

    return NextResponse.json([]);
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}

// POST /api/groups/[id]/chat/messages - Send a message
export async function POST(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id: groupId } = resolvedParams;
    const body = await request.json();

    const { content } = body;

    if (!content) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 });
    }

    const userId = user?.id || 'mock-user';

    // Try database first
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

      const message = await prisma.chatMessage.create({
        data: {
          chatId: chat.id,
          senderId: userId,
          senderType: 'USER',
          content,
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      return NextResponse.json(message, { status: 201 });
    } catch (dbError) {
      console.warn('Database error, using file storage:', dbError);

      // In development, save to file storage
      if (process.env.NODE_ENV === 'development') {
        const newMessage = {
          id: `msg-${Date.now()}`,
          chatId: `chat-${groupId}`,
          senderId: userId,
          senderType: 'USER',
          content,
          sender: { id: userId, name: 'You', email: 'you@example.com' },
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
          storage.messages.push({ ...newMessage, groupId });
          await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');
        } catch (storageError) {
          console.error('Error saving to file storage:', storageError);
        }

        return NextResponse.json(newMessage, { status: 201 });
      }
      throw dbError;
    }
  } catch (error) {
    console.error('Error sending message:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send message' },
      { status: 500 }
    );
  }
}

