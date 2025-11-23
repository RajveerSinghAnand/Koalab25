import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

// GET /api/files - Get files for current user or assignment
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const assignmentId = searchParams.get('assignmentId');

    const where = {
      ownerId: user.id,
      ...(assignmentId && { assignmentId }),
    };

    const files = await prisma.file.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(files || []);
  } catch (error) {
    console.error('Error fetching files:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch files' },
      { status: 500 }
    );
  }
}

