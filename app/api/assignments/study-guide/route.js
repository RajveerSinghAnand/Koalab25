import { NextResponse } from 'next/server';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';
import { generateStudyGuide } from '@/utils/claude';
import { buildContextForChat } from '@/utils/claude-context';

// POST /api/assignments/study-guide - Generate study guide from a file
export async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { fileId, fileUrl, fileName, additionalTopics, assignmentId } = body;

    if (!fileId && !fileUrl) {
      return NextResponse.json(
        { error: 'File ID or URL is required' },
        { status: 400 }
      );
    }

    const userId = user.id;

    // Try to get file from database
    let file = null;
    let fileContent = '';
    let actualFileName = fileName || 'document';

    try {
      if (fileId) {
        file = await prisma.file.findFirst({
          where: {
            id: fileId,
            ownerId: userId,
          },
        });

        if (file) {
          actualFileName = file.metadata?.originalName || file.path?.split('/').pop() || 'document';
          // Read file from filesystem
          const filePath = join(process.cwd(), file.path);
          try {
            const buffer = await readFile(filePath);
            // Check if it's a PDF - if so, keep as buffer; otherwise convert to text
            const isPdf = actualFileName.toLowerCase().endsWith('.pdf') || buffer.toString('utf-8', 0, 4) === '%PDF';
            const fileSizeMB = buffer.length / (1024 * 1024);
            console.log(`[Study Guide] File: ${actualFileName}, Size: ${fileSizeMB.toFixed(2)} MB, Type: ${isPdf ? 'PDF' : 'Text'}`);
            
            if (isPdf) {
              // Keep PDF as buffer for Claude's document API
              // Check if file is too large (Claude API limit is 32MB for entire request, PDFs are base64 encoded which increases size by ~33%)
              if (fileSizeMB > 20) {
                console.warn(`[Study Guide] ⚠️  Large PDF file (${fileSizeMB.toFixed(2)} MB). Base64 encoding will make it ~${(fileSizeMB * 1.33).toFixed(2)} MB. This may cause network timeouts.`);
              }
              fileContent = buffer;
            } else {
              // Convert text files to string
              fileContent = buffer.toString('utf-8');
            }
          } catch (readError) {
            console.warn('Error reading file:', readError);
            // If file doesn't exist locally, try to fetch from URL
            if (file.path && file.path.startsWith('http')) {
              const response = await fetch(file.path);
              const arrayBuffer = await response.arrayBuffer();
              const buffer = Buffer.from(arrayBuffer);
              const isPdf = actualFileName.toLowerCase().endsWith('.pdf') || buffer.toString('utf-8', 0, 4) === '%PDF';
              fileContent = isPdf ? buffer : buffer.toString('utf-8');
            } else {
              throw new Error('Could not read file content');
            }
          }
        }
      } else if (fileUrl) {
        // If fileUrl is provided, try to fetch it
        try {
          const response = await fetch(fileUrl);
          const arrayBuffer = await response.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const isPdf = actualFileName.toLowerCase().endsWith('.pdf') || buffer.toString('utf-8', 0, 4) === '%PDF';
          fileContent = isPdf ? buffer : buffer.toString('utf-8');
        } catch (fetchError) {
          // If it's a local path, try to read it
          if (fileUrl.startsWith('uploads/')) {
            const filePath = join(process.cwd(), fileUrl);
            const buffer = await readFile(filePath);
            const isPdf = actualFileName.toLowerCase().endsWith('.pdf') || buffer.toString('utf-8', 0, 4) === '%PDF';
            fileContent = isPdf ? buffer : buffer.toString('utf-8');
          } else {
            throw new Error('Could not fetch file content');
          }
        }
      }
    } catch (error) {
      console.error('Error reading file:', error);
      return NextResponse.json(
        { error: 'Could not read file content. Please ensure the file is accessible.' },
        { status: 500 }
      );
    }

    // Check if fileContent is valid (either string or buffer)
    const isEmpty = Buffer.isBuffer(fileContent) 
      ? fileContent.length === 0 
      : (!fileContent || fileContent.trim().length === 0);
    
    if (isEmpty) {
      return NextResponse.json(
        { error: 'File content is empty or could not be read' },
        { status: 400 }
      );
    }

    // Build database context
    let databaseContext = '';
    try {
      databaseContext = await buildContextForChat('assignments', {
        userId,
        assignmentId
      });
    } catch (error) {
      console.warn('Error building database context:', error);
      // Continue without context
    }

    // Generate study guide
    try {
      console.log('[Study Guide] Starting generation...');
      const startTime = Date.now();
      
      const studyGuide = await generateStudyGuide(
        fileContent,
        actualFileName,
        additionalTopics || '',
        databaseContext
      );
      
      const generationTime = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`[Study Guide] ✅ Generation completed in ${generationTime}s`);
      console.log(`[Study Guide] Response length: ${studyGuide.length} characters`);

      // Save the study guide as an HTML file
      const uploadsDir = join(process.cwd(), 'uploads', userId);
      if (!existsSync(uploadsDir)) {
        await mkdir(uploadsDir, { recursive: true });
      }

      // Generate unique filename
      const timestamp = Date.now();
      const baseFileName = actualFileName.replace(/\.[^/.]+$/, ''); // Remove extension
      const htmlFileName = `${timestamp}-${baseFileName} - Study Guide.html`;
      const filePath = join(uploadsDir, htmlFileName);
      const relativePath = `uploads/${userId}/${htmlFileName}`;

      // Save HTML content to file
      await writeFile(filePath, studyGuide, 'utf-8');
      const fileSize = Buffer.byteLength(studyGuide, 'utf-8');

      // Save file metadata to database
      let savedFile;
      try {
        savedFile = await prisma.file.create({
          data: {
            path: relativePath,
            type: 'AI_GENERATED',
            metadata: {
              originalName: `${baseFileName} - Study Guide.html`,
              size: fileSize,
              mimeType: 'text/html',
            },
            ownerId: userId,
            assignmentId: assignmentId || null,
          },
        });
      } catch (dbError) {
        console.warn('Database error saving study guide file:', dbError);
        // If database fails, still return the file info for manual saving
        savedFile = {
          id: `file-${timestamp}`,
          path: relativePath,
          type: 'AI_GENERATED',
          metadata: {
            originalName: `${baseFileName} - Study Guide.html`,
            size: fileSize,
            mimeType: 'text/html',
          },
          createdAt: new Date().toISOString(),
        };
      }
      
      return NextResponse.json({
        studyGuide,
        fileName: actualFileName,
        file: savedFile,
        success: true
      });
    } catch (error) {
      console.error('Error generating study guide:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to generate study guide' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error in study guide generation:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate study guide' },
      { status: 500 }
    );
  }
}

