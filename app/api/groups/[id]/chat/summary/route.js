import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';
import { generateChatSummary } from '@/utils/claude';
import { buildContextForChat } from '@/utils/claude-context';

// POST /api/groups/[id]/chat/summary - Generate chat summary
export async function POST(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id: groupId } = resolvedParams;

    // Get recent messages
    let messages = [];

    // Try file storage first in development
    if (process.env.NODE_ENV === 'development') {
      try {
        const fs = require('fs').promises;
        const path = require('path');
        const storagePath = path.join(process.cwd(), '.koalab-storage.json');
        const data = await fs.readFile(storagePath, 'utf-8');
        const storage = JSON.parse(data);
        messages = storage.messages?.filter(m => m.groupId === groupId) || [];
      } catch (storageError) {
        // No storage file
      }
    }

    // Try database
    if (user && messages.length === 0) {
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
                    createdAt: 'desc',
                  },
                  take: 50,
                },
              },
            },
          },
        });

        if (group?.chat) {
          messages = group.chat.messages.reverse();
        }
      } catch (dbError) {
        console.warn('Database error:', dbError);
      }
    }

    if (messages.length === 0) {
      return NextResponse.json({ summary: 'No messages to summarize yet.' });
    }

    // Build database context
    const userId = user?.id || 'mock-user';
    const databaseContext = await buildContextForChat('group_chat', {
      userId,
      groupId
    });

    // Generate summary using Claude with database context
    const summary = await generateChatSummary(messages, databaseContext);

    return NextResponse.json({ summary });
  } catch (error) {
    console.error('Error generating summary:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate summary' },
      { status: 500 }
    );
  }
}

