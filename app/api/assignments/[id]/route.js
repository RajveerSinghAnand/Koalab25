import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

// Mock assignment data
const getMockAssignment = (id) => {
  const mockAssignments = [
    {
      id: 'mock-1',
      title: 'Linear Algebra Problem Set 3',
      description: 'Complete problems 1-10 from Chapter 5. Show all work and submit as PDF.',
      dueDate: '2024-12-15T23:59:00',
      course: {
        id: 'course-1',
        name: 'Linear Algebra',
        code: 'MATH 240',
      },
      courseId: 'course-1',
      targetType: 'USER',
      userId: 'mock-user',
      files: [
        {
          id: 'file-1',
          path: 'uploads/mock/example.pdf',
          type: 'ASSIGNMENT_INSTRUCTION',
          metadata: {
            originalName: 'Problem_Set_3.pdf',
            size: 2457600,
            mimeType: 'application/pdf',
          },
          createdAt: '2024-11-20T10:00:00Z',
        },
        {
          id: 'file-2',
          path: 'uploads/mock/lecture-notes.pdf',
          type: 'COURSE_MATERIAL',
          metadata: {
            originalName: 'Lecture_Notes_Week_5.pdf',
            size: 1835008,
            mimeType: 'application/pdf',
          },
          createdAt: '2024-11-18T14:00:00Z',
        },
      ],
      createdAt: '2024-11-15T10:00:00Z',
      updatedAt: '2024-11-15T10:00:00Z',
    },
    {
      id: 'mock-2',
      title: 'Data Structures Final Project',
      description: 'Implement a binary search tree with insert, delete, and search operations. Include unit tests.',
      dueDate: '2024-12-20T23:59:00',
      course: {
        id: 'course-2',
        name: 'Data Structures',
        code: 'CS 225',
      },
      courseId: 'course-2',
      targetType: 'USER',
      userId: 'mock-user',
      files: [
        {
          id: 'file-3',
          path: 'uploads/mock/project-spec.pdf',
          type: 'ASSIGNMENT_INSTRUCTION',
          metadata: {
            originalName: 'Project_Specification.pdf',
            size: 1835008,
            mimeType: 'application/pdf',
          },
          createdAt: '2024-11-18T14:00:00Z',
        },
      ],
      createdAt: '2024-11-10T10:00:00Z',
      updatedAt: '2024-11-10T10:00:00Z',
    },
    {
      id: 'mock-3',
      title: 'Organic Chemistry Lab Report',
      description: 'Write a detailed lab report on the synthesis experiment. Include methodology, results, and analysis.',
      dueDate: '2024-12-10T23:59:00',
      course: {
        id: 'course-3',
        name: 'Organic Chemistry',
        code: 'CHEM 232',
      },
      courseId: 'course-3',
      targetType: 'USER',
      userId: 'mock-user',
      files: [],
      createdAt: '2024-11-05T10:00:00Z',
      updatedAt: '2024-11-05T10:00:00Z',
    },
  ];
  return mockAssignments.find(a => a.id === id);
};

// GET /api/assignments/[id] - Get a specific assignment
export async function GET(request, { params }) {
  try {
    // Handle params which might be a Promise in Next.js 16
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;

    // In development, try file storage first, then mock data
    if (process.env.NODE_ENV === 'development') {
      try {
        const fs = require('fs').promises;
        const path = require('path');
        const storagePath = path.join(process.cwd(), '.koalab-storage.json');
        const data = await fs.readFile(storagePath, 'utf-8');
        const storage = JSON.parse(data);
        const storedAssignment = storage.assignments?.find(a => a.id === id);
        if (storedAssignment) {
          return NextResponse.json(storedAssignment);
        }
      } catch (storageError) {
        // File doesn't exist, continue to mock data
      }
      
      const mockAssignment = getMockAssignment(id);
      if (mockAssignment) {
        return NextResponse.json(mockAssignment);
      }
    }

    const user = await getCurrentUser(request);

    // If no user, return mock data in development or error
    if (!user) {
      if (process.env.NODE_ENV === 'development') {
        // Already tried mock data above, so return error
        return NextResponse.json(
          { error: 'Assignment not found' },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    try {
      const assignment = await prisma.assignment.findFirst({
        where: {
          id,
          OR: [
            { userId: user.id, targetType: 'USER' },
            {
              targetType: 'GROUP',
              group: {
                members: {
                  some: { userId: user.id },
                },
              },
            },
          ],
        },
        include: {
          course: true,
          files: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!assignment) {
        return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
      }

      return NextResponse.json(assignment);
    } catch (dbError) {
      // If database error, return mock data in development
      if (process.env.NODE_ENV === 'development') {
        const mockAssignment = getMockAssignment(id);
        if (mockAssignment) {
          return NextResponse.json(mockAssignment);
        }
      }
      throw dbError;
    }
  } catch (error) {
    console.error('Error fetching assignment:', error);
    // In development, try mock data on error
    if (process.env.NODE_ENV === 'development') {
      try {
        const resolvedParams = params instanceof Promise ? await params : params;
        const { id } = resolvedParams;
        const mockAssignment = getMockAssignment(id);
        if (mockAssignment) {
          return NextResponse.json(mockAssignment);
        }
      } catch (paramError) {
        console.error('Error resolving params:', paramError);
      }
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch assignment' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

// PATCH /api/assignments/[id] - Update an assignment
export async function PATCH(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;
    const body = await request.json();

    // Try database first
    if (user) {
      try {
        const existing = await prisma.assignment.findFirst({
          where: {
            id,
            OR: [
              { userId: user.id, targetType: 'USER' },
              {
                targetType: 'GROUP',
                group: {
                  members: {
                    some: { userId: user.id },
                  },
                },
              },
            ],
          },
        });

        if (existing) {
          const assignment = await prisma.assignment.update({
            where: { id },
            data: {
              ...(body.title && { title: body.title }),
              ...(body.description !== undefined && { description: body.description }),
              ...(body.dueDate && { dueDate: new Date(body.dueDate) }),
              ...(body.courseId !== undefined && { courseId: body.courseId }),
            },
            include: {
              course: true,
              files: true,
            },
          });

          return NextResponse.json(assignment);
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
        
        let storage = { assignments: [], files: [] };
        try {
          const data = await fs.readFile(storagePath, 'utf-8');
          storage = JSON.parse(data);
        } catch {
          // File doesn't exist
        }

        const assignmentIndex = storage.assignments.findIndex(a => a.id === id);
        if (assignmentIndex === -1) {
          return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
        }

        // Update assignment
        const updatedAssignment = {
          ...storage.assignments[assignmentIndex],
          ...(body.title && { title: body.title }),
          ...(body.description !== undefined && { description: body.description }),
          ...(body.dueDate && { dueDate: body.dueDate }),
          updatedAt: new Date().toISOString(),
        };

        storage.assignments[assignmentIndex] = updatedAssignment;
        await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');

        return NextResponse.json(updatedAssignment);
      } catch (storageError) {
        console.error('Error updating in file storage:', storageError);
      }
    }

    return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
  } catch (error) {
    console.error('Error updating assignment:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update assignment' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

// DELETE /api/assignments/[id] - Delete an assignment
export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id } = resolvedParams;

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const existing = await prisma.assignment.findFirst({
      where: {
        id,
        userId: user.id,
        targetType: 'USER',
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
    }

    await prisma.assignment.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting assignment:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete assignment' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

