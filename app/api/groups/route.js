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

// GET /api/groups - Get all groups for current user
export async function GET(request) {
  try {
    let user = null;
    try {
      user = await getCurrentUser(request);
    } catch (authError) {
      console.warn('Error getting current user:', authError);
      // In development, continue with mock user
      if (process.env.NODE_ENV === 'development') {
        user = { id: 'mock-user', email: 'mock@example.com', name: 'Mock User' };
      }
    }

    // Try database first if user exists
    if (user) {
      try {
        const groups = await prisma.group.findMany({
          where: {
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
          orderBy: {
            updatedAt: 'desc',
          },
        });

        return NextResponse.json(groups);
      } catch (dbError) {
        console.warn('Database error:', dbError);
      }
    }

    // In development mode, try file storage or return mock data
    if (process.env.NODE_ENV === 'development') {
      try {
        const fs = require('fs').promises;
        const path = require('path');
        const storagePath = path.join(process.cwd(), '.koalab-storage.json');
        const data = await fs.readFile(storagePath, 'utf-8');
        const storage = JSON.parse(data);
        if (storage.groups && storage.groups.length > 0) {
          return NextResponse.json(storage.groups);
        }
      } catch (storageError) {
        // File doesn't exist, use mock data
        console.log('No storage file found, using initial mock data');
      }
      return NextResponse.json(getMockGroups());
    }

    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  } catch (error) {
    console.error('Error fetching groups:', error);
    // Always return a response, even on error
    if (process.env.NODE_ENV === 'development') {
      try {
        return NextResponse.json(getMockGroups());
      } catch (mockError) {
        console.error('Error with mock groups:', mockError);
        return NextResponse.json([]);
      }
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch groups' },
      { status: 500 }
    );
  }
}

// POST /api/groups - Create a new group
export async function POST(request) {
  let body;
  try {
    const user = await getCurrentUser(request);
    body = await request.json();

    const { name } = body;

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const userId = user?.id || 'mock-user';

    // Try database first
    try {
      const group = await prisma.group.create({
        data: {
          name,
          members: {
            create: {
              userId,
              role: 'OWNER',
            },
          },
          chat: {
            create: {},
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

      return NextResponse.json(group, { status: 201 });
    } catch (dbError) {
      console.warn('Database error, using file storage:', dbError);

      // In development, save to file storage
      if (process.env.NODE_ENV === 'development') {
        const newGroup = {
          id: `group-${Date.now()}`,
          name,
          members: [
            {
              id: `member-${Date.now()}`,
              userId,
              role: 'OWNER',
              user: { id: userId, name: 'You', email: 'you@example.com' },
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Save to file storage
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

          storage.groups.unshift(newGroup);
          await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');
        } catch (storageError) {
          console.error('Error saving to file storage:', storageError);
        }

        return NextResponse.json(newGroup, { status: 201 });
      }
      throw dbError;
    }
  } catch (error) {
    console.error('Error creating group:', error);
    if (process.env.NODE_ENV === 'development' && body) {
      const { name } = body;
      const userId = 'mock-user';
      const newGroup = {
        id: `group-${Date.now()}`,
        name,
        members: [{ id: `member-${Date.now()}`, userId, role: 'OWNER', user: { id: userId, name: 'You', email: 'you@example.com' } }],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Try to save to file storage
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

        storage.groups.unshift(newGroup);
        await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');
      } catch (storageError) {
        console.error('Error saving to file storage:', storageError);
      }

      return NextResponse.json(newGroup, { status: 201 });
    }
    return NextResponse.json(
      { error: error.message || 'Failed to create group' },
      { status: 500 }
    );
  }
}

