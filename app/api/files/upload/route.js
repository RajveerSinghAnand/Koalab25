import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

export async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    const formData = await request.formData();
    const file = formData.get('file');
    const assignmentId = formData.get('assignmentId');
    const courseId = formData.get('courseId');
    const fileType = formData.get('fileType') || 'GENERIC';

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = user.id;

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), 'uploads', userId);
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const originalName = file.name;
    const extension = originalName.split('.').pop();
    const fileName = `${timestamp}-${originalName}`;
    const filePath = join(uploadsDir, fileName);

    // Save file to filesystem
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Get file size
    const fileSize = buffer.length;

    // Save file metadata to database or file storage
    const relativePath = `uploads/${userId}/${fileName}`;
    let dbFile;
    
    // Try database first
    try {
      dbFile = await prisma.file.create({
        data: {
          path: relativePath,
          type: fileType,
          metadata: {
            originalName,
            size: fileSize,
            mimeType: file.type,
          },
          ownerId: userId,
          assignmentId: assignmentId || null,
          courseId: courseId || null,
        },
      });
    } catch (dbError) {
      console.warn('Database error, using file storage:', dbError);
      
      // In development, save to file storage
      if (process.env.NODE_ENV === 'development') {
        dbFile = {
          id: `file-${timestamp}`,
          path: relativePath,
          type: fileType,
          metadata: {
            originalName,
            size: fileSize,
            mimeType: file.type,
          },
          ownerId: userId,
          assignmentId: assignmentId || null,
          createdAt: new Date().toISOString(),
        };

        // Save to file storage
        try {
          const fs = require('fs').promises;
          const path = require('path');
          const storagePath = path.join(process.cwd(), '.koalab-storage.json');
          
          let storage = { assignments: [], files: [] };
          try {
            const data = await fs.readFile(storagePath, 'utf-8');
            storage = JSON.parse(data);
          } catch {
            // File doesn't exist, use empty storage
          }

          storage.files.unshift(dbFile);
          await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');
        } catch (storageError) {
          console.error('Error saving to file storage:', storageError);
        }
      } else {
        throw dbError;
      }
    }

    return NextResponse.json({
      id: dbFile.id,
      path: dbFile.path,
      type: dbFile.type,
      metadata: dbFile.metadata,
      createdAt: dbFile.createdAt,
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload file' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

