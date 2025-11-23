import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

// GET /api/groups/[id]/members - Get group members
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
        const storedGroup = storage.groups?.find(g => g.id === groupId);
        if (storedGroup?.members) {
          return NextResponse.json(storedGroup.members);
        }
      } catch (storageError) {
        // File doesn't exist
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
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
        });

        if (group) {
          return NextResponse.json(group.members);
        }
      } catch (dbError) {
        console.warn('Database error:', dbError);
      }
    }

    return NextResponse.json([]);
  } catch (error) {
    console.error('Error fetching members:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch members' },
      { status: 500 }
    );
  }
}

