import { NextResponse } from 'next/server';
import { callClaude, SYSTEM_PROMPTS } from '@/utils/claude';
import { getCurrentUser } from '@/utils/auth';
import { getComprehensiveUserContext } from '@/utils/claude-context';

// POST /api/claude - General Claude endpoint with comprehensive user data
export async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    const body = await request.json();
    const { message, context = [] } = body;

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const userId = user?.id || 'mock-user';

    // Build comprehensive database context with ALL user data
    let databaseContext = '';
    try {
      databaseContext = await getComprehensiveUserContext(userId);
      
      // Log context availability (only in development)
      if (process.env.NODE_ENV === 'development') {
        console.log('[Claude] Comprehensive context:', databaseContext ? 'Available' : 'Empty');
        if (databaseContext) {
          console.log('[Claude] Context length:', databaseContext.length, 'characters');
        }
      }
    } catch (error) {
      console.error('Error building comprehensive context:', error);
      // Continue with empty context rather than failing
      databaseContext = '';
    }

    // Call Claude with comprehensive context
    const claudeResponse = await callClaude(message, context, {
      systemPrompt: SYSTEM_PROMPTS.GENERAL,
      databaseContext,
      maxTokens: 4096
    });

    return NextResponse.json({ 
      response: claudeResponse,
      contextAvailable: !!databaseContext
    });
  } catch (error) {
    console.error('Error getting Claude response:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get Claude response' },
      { status: 500 }
    );
  }
}

