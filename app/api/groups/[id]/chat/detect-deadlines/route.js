import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';
import { detectDeadlines } from '@/utils/claude';
import { buildContextForChat } from '@/utils/claude-context';

// POST /api/groups/[id]/chat/detect-deadlines - Detect and add deadlines from chat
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
                  orderBy: {
                    createdAt: 'desc',
                  },
                  take: 20,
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
      return NextResponse.json({ deadlines: [] });
    }

    // Build database context
    const userId = user?.id || 'mock-user';
    const databaseContext = await buildContextForChat('group_chat', {
      userId,
      groupId
    });

    // Detect deadlines using Claude with database context
    const deadlines = await detectDeadlines(messages, groupId, databaseContext);

    // Create calendar events for detected deadlines
    const createdEvents = [];
    for (const deadline of deadlines) {
      try {
        // Try database first
        try {
          const event = await prisma.calendarEvent.create({
            data: {
              title: deadline.title || 'Deadline',
              start: new Date(deadline.dueDate),
              end: new Date(new Date(deadline.dueDate).getTime() + 60 * 60 * 1000), // 1 hour duration
              source: 'AI_DETECTED',
              groupId,
            },
          });
          createdEvents.push(event);
        } catch (dbError) {
          // In development, save to file storage
          if (process.env.NODE_ENV === 'development') {
            const event = {
              id: `event-${Date.now()}-${Math.random()}`,
              title: deadline.title || 'Deadline',
              start: deadline.dueDate,
              end: new Date(new Date(deadline.dueDate).getTime() + 60 * 60 * 1000).toISOString(),
              source: 'AI_DETECTED',
              groupId,
              createdAt: new Date().toISOString(),
            };

            // Save to file storage
            try {
              const fs = require('fs').promises;
              const path = require('path');
              const storagePath = path.join(process.cwd(), '.koalab-storage.json');

              let storage = { assignments: [], files: [], groups: [], messages: [], events: [] };
              try {
                const data = await fs.readFile(storagePath, 'utf-8');
                storage = JSON.parse(data);
              } catch {
                // File doesn't exist
              }

              if (!storage.events) storage.events = [];
              storage.events.push(event);
              await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');
              
              createdEvents.push(event);
            } catch (storageError) {
              console.error('Error saving to file storage:', storageError);
            }
          }
        }
      } catch (error) {
        console.error('Error creating deadline event:', error);
      }
    }

    return NextResponse.json({
      deadlines: deadlines,
      eventsCreated: createdEvents.length,
    });
  } catch (error) {
    console.error('Error detecting deadlines:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to detect deadlines' },
      { status: 500 }
    );
  }
}

