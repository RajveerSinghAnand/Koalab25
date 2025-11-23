import { readFile } from 'fs/promises';
import { join } from 'path';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';
import { NextResponse } from 'next/server';

// GET /api/files/[id]/serve - Serve file for preview
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;

    if (!id) {
      return NextResponse.json({ error: 'File ID is required' }, { status: 400 });
    }

    let file = null;

    // Try database first if user exists
    if (user) {
      try {
        console.log(`Looking for file: id=${id}, userId=${user.id}`);
        // First try with ownerId
        file = await prisma.file.findFirst({
          where: {
            id,
            ownerId: user.id,
          },
        });
        
        if (file) {
          console.log(`Found file with ownerId:`, { id: file.id, path: file.path, ownerId: file.ownerId });
        } else {
          // If not found, try without ownerId check (in case file doesn't have ownerId set)
          console.log(`File not found with ownerId, trying without ownerId check...`);
          file = await prisma.file.findFirst({
            where: {
              id,
            },
          });
          if (file) {
            console.log(`Found file without ownerId check:`, { id: file.id, path: file.path, ownerId: file.ownerId });
          }
        }
      } catch (dbError) {
        console.error('Database error:', dbError);
      }
    } else {
      // Even without user, try to find file (for development)
      try {
        console.log(`Looking for file without user: id=${id}`);
        file = await prisma.file.findFirst({
          where: {
            id,
          },
        });
        if (file) {
          console.log(`Found file without user:`, { id: file.id, path: file.path });
        }
      } catch (dbError) {
        console.error('Database error (no user):', dbError);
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
        console.warn('Storage error:', storageError);
      }
    }

    if (!file) {
      console.error(`File not found: id=${id}, user=${user?.id}`);
      return NextResponse.json({ error: 'File not found', requestedId: id }, { status: 404 });
    }

    // In production, require auth
    if (!user && process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if file path exists
    if (!file.path) {
      console.error(`File path is missing for file id=${id}`);
      return NextResponse.json({ error: 'File path is missing' }, { status: 404 });
    }

    const filePath = join(process.cwd(), file.path);
    
    // Check if file exists on filesystem
    const { existsSync } = require('fs');
    if (!existsSync(filePath)) {
      console.error(`File does not exist on filesystem: ${filePath}`);
      return NextResponse.json({ error: 'File does not exist on filesystem' }, { status: 404 });
    }

    const fileBuffer = await readFile(filePath);
    const fileName = file.metadata?.originalName || file.path?.split('/').pop() || 'file';

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': file.metadata?.mimeType || 'application/octet-stream',
        'Content-Disposition': `inline; filename="${fileName}"`,
      },
    });
  } catch (error) {
    console.error('Error serving file:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to serve file' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

