import { readFile } from 'fs/promises';
import { join } from 'path';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';
import { NextResponse } from 'next/server';

// GET /api/files/[id]/download - Download file
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;

    let file = null;

    // Try database first if user exists
    if (user) {
      try {
        file = await prisma.file.findFirst({
          where: {
            id,
            ownerId: user.id,
          },
        });
      } catch (dbError) {
        console.warn('Database error:', dbError);
      }
    }

    // In development, try file storage
    if (!file && process.env.NODE_ENV === 'development') {
      try {
        const fs = require('fs').promises;
        const path = require('path');
        const storagePath = path.join(process.cwd(), '.koalab-storage.json');
        const data = await fs.readFile(storagePath, 'utf-8');
        const storage = JSON.parse(data);
        file = storage.files?.find(f => f.id === id);
      } catch (storageError) {
        // File doesn't exist or error reading
      }
    }

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // In production, require auth
    if (!user && process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const filePath = join(process.cwd(), file.path);
    const fileBuffer = await readFile(filePath);
    const fileName = file.metadata?.originalName || 'file';

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': file.metadata?.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch (error) {
    console.error('Error downloading file:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to download file' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

