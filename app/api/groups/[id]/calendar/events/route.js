import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

// GET /api/groups/[id]/calendar/events - Get group calendar events
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id: groupId } = resolvedParams;

    // Try database
    if (user) {
      try {
        const events = await prisma.calendarEvent.findMany({
          where: {
            groupId,
          },
          include: {
            assignment: {
              select: {
                id: true,
                title: true,
              },
            },
            group: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: {
            start: 'asc',
          },
        });

        return NextResponse.json(events);
      } catch (dbError) {
        console.warn('Database error:', dbError);
      }
    }

    // In development, try file storage
    if (process.env.NODE_ENV === 'development') {
      try {
        const fs = require('fs').promises;
        const path = require('path');
        const storagePath = path.join(process.cwd(), '.koalab-storage.json');
        const data = await fs.readFile(storagePath, 'utf-8');
        const storage = JSON.parse(data);
        const groupEvents = storage.events?.filter(e => e.groupId === groupId) || [];
        return NextResponse.json(groupEvents);
      } catch (storageError) {
        // File doesn't exist
      }
    }

    return NextResponse.json([]);
  } catch (error) {
    console.error('Error fetching events:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch events' },
      { status: 500 }
    );
  }
}

