import { NextResponse } from 'next/server';
import { readFile, unlink } from 'fs/promises';
import { join } from 'path';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

// GET /api/files/[id] - Get file metadata
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;

    const file = await prisma.file.findFirst({
      where: {
        id,
        ownerId: user.id,
      },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    return NextResponse.json(file);
  } catch (error) {
    console.error('Error fetching file:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch file' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

// GET /api/files/[id]/download - Download file
export async function download(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;

    const file = await prisma.file.findFirst({
      where: {
        id,
        ownerId: user.id,
      },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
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

// DELETE /api/files/[id] - Delete file
export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;

    const file = await prisma.file.findFirst({
      where: {
        id,
        ownerId: user.id,
      },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Delete file from filesystem
    try {
      const filePath = join(process.cwd(), file.path);
      await unlink(filePath);
    } catch (fsError) {
      console.warn('File not found on filesystem, continuing with DB deletion');
    }

    // Delete from database
    await prisma.file.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete file' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

