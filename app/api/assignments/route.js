import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';

// GET /api/assignments - Get all assignments for current user
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const assignments = await prisma.assignment.findMany({
      where: {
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
          select: {
            id: true,
            path: true,
            type: true,
            metadata: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        dueDate: 'asc',
      },
    });

    return NextResponse.json(assignments || []);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch assignments' },
      { status: 500 }
    );
  }
}

// POST /api/assignments - Create a new assignment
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
    const { title, description, dueDate, courseId, courseCode, courseName, targetType, groupId } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Handle course - create or find if courseCode provided
    let finalCourseId = courseId;

    if (courseCode && courseCode.trim() && !courseId) {
      // Try to find or create course
      let course = await prisma.course.findFirst({
        where: { code: courseCode.trim() },
      });

      if (!course) {
        // Create new course
        course = await prisma.course.create({
          data: {
            code: courseCode.trim(),
            name: courseName || courseCode.trim(),
          },
        });
      }
      finalCourseId = course.id;
    } else if (!courseId && !courseCode) {
      // If no course code provided, assign to default "Assignments" course
      let defaultCourse = await prisma.course.findFirst({
        where: { code: 'Assignments' },
      });

      if (!defaultCourse) {
        // Create default "Assignments" course
        defaultCourse = await prisma.course.create({
          data: {
            code: 'Assignments',
            name: 'Assignments',
          },
        });
      }
      finalCourseId = defaultCourse.id;
    }

    const assignment = await prisma.assignment.create({
      data: {
        title,
        description,
        dueDate: dueDate ? new Date(dueDate) : null,
        courseId: finalCourseId || null,
        targetType: targetType || 'USER',
        userId: targetType === 'USER' ? user.id : null,
        groupId: targetType === 'GROUP' ? groupId : null,
      },
      include: {
        course: true,
        files: true,
      },
    });

    return NextResponse.json(assignment, { status: 201 });
  } catch (error) {
    console.error('Error creating assignment:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create assignment' },
      { status: error.message === 'Unauthorized' ? 401 : 500 }
    );
  }
}

