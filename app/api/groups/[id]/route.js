import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

// Mock groups for development
const getMockGroups = () => [
  {
    id: 'group-1',
    name: 'CS 225 Study Group',
    members: [
      { id: 'member-1', userId: 'mock-user', role: 'OWNER', user: { id: 'mock-user', name: 'You', email: 'you@example.com' } },
      { id: 'member-2', userId: 'user-2', role: 'MEMBER', user: { id: 'user-2', name: 'Alice', email: 'alice@example.com' } },
      { id: 'member-3', userId: 'user-3', role: 'MEMBER', user: { id: 'user-3', name: 'Bob', email: 'bob@example.com' } },
    ],
    createdAt: '2024-11-15T10:00:00Z',
    updatedAt: '2024-11-15T10:00:00Z',
  },
  {
    id: 'group-2',
    name: 'Project Team Alpha',
    members: [
      { id: 'member-4', userId: 'mock-user', role: 'MEMBER', user: { id: 'mock-user', name: 'You', email: 'you@example.com' } },
      { id: 'member-5', userId: 'user-4', role: 'OWNER', user: { id: 'user-4', name: 'Charlie', email: 'charlie@example.com' } },
    ],
    createdAt: '2024-11-10T10:00:00Z',
    updatedAt: '2024-11-10T10:00:00Z',
  },
];

// GET /api/groups/[id] - Get a specific group
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;

    // In development, try file storage first
    if (process.env.NODE_ENV === 'development') {
      try {
        const fs = require('fs').promises;
        const path = require('path');
        const storagePath = path.join(process.cwd(), '.koalab-storage.json');
        const data = await fs.readFile(storagePath, 'utf-8');
        const storage = JSON.parse(data);
        const storedGroup = storage.groups?.find(g => g.id === id);
        if (storedGroup) {
          return NextResponse.json(storedGroup);
        }
      } catch (storageError) {
        // File doesn't exist, try mock data
        console.log('No storage file found, checking mock data');
      }
      
      // Try mock data as fallback
      const mockGroup = getMockGroups().find(g => g.id === id);
      if (mockGroup) {
        return NextResponse.json(mockGroup);
      }
    }

    // Try database
    if (user) {
      try {
        const group = await prisma.group.findFirst({
          where: {
            id,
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
          return NextResponse.json(group);
        }
      } catch (dbError) {
        console.warn('Database error:', dbError);
        // In development, try mock data on database error
        if (process.env.NODE_ENV === 'development') {
          const mockGroup = getMockGroups().find(g => g.id === id);
          if (mockGroup) {
            return NextResponse.json(mockGroup);
          }
        }
      }
    }

    // In development, return first mock group if not found
    if (process.env.NODE_ENV === 'development') {
      const mockGroup = getMockGroups().find(g => g.id === id);
      if (mockGroup) {
        return NextResponse.json(mockGroup);
      }
      // If ID doesn't match any mock, return first mock as fallback
      return NextResponse.json(getMockGroups()[0]);
    }

    return NextResponse.json({ error: 'Group not found' }, { status: 404 });
  } catch (error) {
    console.error('Error fetching group:', error);
    // In development, return mock data on error
    if (process.env.NODE_ENV === 'development') {
      const resolvedParams = params instanceof Promise ? await params : params;
      const { id } = resolvedParams;
      const mockGroup = getMockGroups().find(g => g.id === id) || getMockGroups()[0];
      return NextResponse.json(mockGroup);
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch group' },
      { status: 500 }
    );
  }
}

// PATCH /api/groups/[id] - Update a group
export async function PATCH(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;
    const body = await request.json();

    // Try database first
    if (user) {
      try {
        const existing = await prisma.group.findFirst({
          where: {
            id,
            members: {
              some: {
                userId: user.id,
                role: 'OWNER',
              },
            },
          },
        });

        if (existing) {
          const group = await prisma.group.update({
            where: { id },
            data: {
              ...(body.name && { name: body.name }),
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

          return NextResponse.json(group);
        }
      } catch (dbError) {
        console.warn('Database error, using file storage:', dbError);
      }
    }

    // In development, update file storage
    if (process.env.NODE_ENV === 'development') {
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

        const groupIndex = storage.groups.findIndex(g => g.id === id);
        if (groupIndex === -1) {
          return NextResponse.json({ error: 'Group not found' }, { status: 404 });
        }

        // Update group
        const updatedGroup = {
          ...storage.groups[groupIndex],
          ...(body.name && { name: body.name }),
          updatedAt: new Date().toISOString(),
        };

        storage.groups[groupIndex] = updatedGroup;
        await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');

        return NextResponse.json(updatedGroup);
      } catch (storageError) {
        console.error('Error updating in file storage:', storageError);
      }
    }

    return NextResponse.json({ error: 'Group not found' }, { status: 404 });
  } catch (error) {
    console.error('Error updating group:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update group' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

// DELETE /api/groups/[id] - Delete a group
export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;

    // Try database first
    if (user) {
      try {
        const existing = await prisma.group.findFirst({
          where: {
            id,
            members: {
              some: {
                userId: user.id,
                role: 'OWNER',
              },
            },
          },
        });

        if (existing) {
          await prisma.group.delete({
            where: { id },
          });

          return NextResponse.json({ success: true });
        }
      } catch (dbError) {
        console.warn('Database error, using file storage:', dbError);
      }
    }

    // In development, delete from file storage
    if (process.env.NODE_ENV === 'development') {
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
          return NextResponse.json({ error: 'Group not found' }, { status: 404 });
        }

        const groupIndex = storage.groups.findIndex(g => g.id === id);
        if (groupIndex === -1) {
          return NextResponse.json({ error: 'Group not found' }, { status: 404 });
        }

        // Remove group
        storage.groups.splice(groupIndex, 1);
        await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');

        return NextResponse.json({ success: true });
      } catch (storageError) {
        console.error('Error deleting from file storage:', storageError);
      }
    }

    return NextResponse.json({ error: 'Group not found' }, { status: 404 });
  } catch (error) {
    console.error('Error deleting group:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete group' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

