import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';
import { callClaude, SYSTEM_PROMPTS } from '@/utils/claude';
import { getAssignmentContext } from '@/utils/claude-context';

// POST /api/assignments/[id]/claude - Get Claude AI assistance for an assignment
export async function POST(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id: assignmentId } = resolvedParams;
    const body = await request.json();

    const { message } = body;

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const userId = user?.id || 'mock-user';

    // Verify user has access to this assignment
    try {
      const assignment = await prisma.assignment.findFirst({
        where: {
          id: assignmentId,
          OR: [
            { userId },
            {
              group: {
                members: {
                  some: { userId }
                }
              }
            }
          ]
        }
      });

      if (!assignment) {
        return NextResponse.json(
          { error: 'Assignment not found or access denied' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.warn('Error verifying assignment access:', error);
    }

    // Build assignment context
    const databaseContext = await getAssignmentContext(userId, assignmentId);

    // Call Claude with assignment context
    const response = await callClaude(message, [], {
      systemPrompt: SYSTEM_PROMPTS.ASSIGNMENTS,
      databaseContext,
      maxTokens: 4096
    });

    return NextResponse.json({ response });
  } catch (error) {
    console.error('Error getting Claude response for assignment:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get Claude response' },
      { status: 500 }
    );
  }
}

