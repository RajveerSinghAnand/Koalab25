import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

// GET /api/groups/[id]/assignments - Get group assignments
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id: groupId } = resolvedParams;

    // Try database
    if (user) {
      try {
        const assignments = await prisma.assignment.findMany({
          where: {
            groupId,
            targetType: 'GROUP',
          },
          include: {
            course: true,
            files: true,
          },
          orderBy: {
            dueDate: 'asc',
          },
        });

        return NextResponse.json(assignments);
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
        const groupAssignments = storage.assignments?.filter(a => a.groupId === groupId && a.targetType === 'GROUP') || [];
        return NextResponse.json(groupAssignments);
      } catch (storageError) {
        // File doesn't exist
      }
    }

    return NextResponse.json([]);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch assignments' },
      { status: 500 }
    );
  }
}

