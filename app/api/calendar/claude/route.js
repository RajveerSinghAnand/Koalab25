import { NextResponse } from 'next/server';
import { callClaude, SYSTEM_PROMPTS } from '@/utils/claude';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';
import { buildContextForChat } from '@/utils/claude-context';

// POST /api/calendar/claude - Get Claude AI response for calendar
export async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    const body = await request.json();
    const { message, events = [] } = body;

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const userId = user?.id || 'mock-user';

    // Build database context with real calendar data (include past events)
    let databaseContext = '';
    try {
      // Check if user is asking about past events
      const messageLower = message.toLowerCase();
      const askingAboutPast = messageLower.includes('past') || 
                             messageLower.includes('previous') || 
                             messageLower.includes('before') ||
                             messageLower.includes('history') ||
                             messageLower.includes('did i have') ||
                             messageLower.includes('had i');

      databaseContext = await buildContextForChat('calendar', {
        userId
      });

      // If asking about past, rebuild context with past events included
      if (askingAboutPast) {
        const { getCalendarContext } = await import('@/utils/claude-context');
        databaseContext = await getCalendarContext(userId, true, true);
      }
    } catch (error) {
      console.error('Error building calendar context:', error);
      // Continue with empty context rather than failing
      databaseContext = '';
    }

    // Log context for debugging (only in development)
    if (process.env.NODE_ENV === 'development') {
      console.log('Calendar context:', databaseContext ? 'Available' : 'Empty');
    }

    // Get all events to help Claude identify event IDs
    let allEvents = [];
    try {
      if (userId !== 'mock-user') {
        allEvents = await prisma.calendarEvent.findMany({
          where: { userId },
          select: {
            id: true,
            title: true,
            start: true,
            end: true
          },
          orderBy: { start: 'desc' },
          take: 50
        });
      }
    } catch (error) {
      console.error('Error fetching events for context:', error);
    }

    // Add event IDs to context
    let eventsContext = '';
    if (allEvents.length > 0) {
      eventsContext = '\n\nEvent IDs for reference:\n' + allEvents.map(e => {
        const start = new Date(e.start).toLocaleString();
        return `- "${e.title}" (${start}) - ID: ${e.id}`;
      }).join('\n');
    }

    // Create a prompt for Claude
    // If we have database context, it will be prepended automatically
    const prompt = `User's question: ${message}${eventsContext}

Please help them with their calendar. You can CREATE, EDIT, or DELETE events.

CRITICAL: If you need to perform an action (create/edit/delete), respond with ONLY valid JSON (no markdown code blocks, no explanations). The JSON must be parseable. Here are the formats:

CREATE:
{
  "action": "create_event",
  "event": {
    "title": "Event Title",
    "start": "2024-11-20T09:00:00",
    "end": "2024-11-20T10:00:00"
  },
  "response": "I've created the event for you!"
}

EDIT:
{
  "action": "edit_event",
  "eventId": "event-id-here",
  "event": {
    "title": "Updated Title",
    "start": "2024-11-20T09:00:00",
    "end": "2024-11-20T10:00:00"
  },
  "response": "I've updated the event for you!"
}

IMPORTANT: When creating events, use dates in the format "YYYY-MM-DDTHH:mm:ss" (without Z suffix) to ensure they are interpreted in the user's local timezone (EST). For example, if the user says "today at 2pm", use today's date with "14:00:00" as the time.

DELETE:
{
  "action": "delete_event",
  "eventId": "event-id-here",
  "response": "I've deleted the event for you!"
}

Otherwise, provide a helpful response about their calendar. If you have access to their calendar data, use it to answer their question accurately. When referencing events, include their IDs so you can edit or delete them if needed.`;

    const claudeResponse = await callClaude(prompt, [], {
      systemPrompt: SYSTEM_PROMPTS.CALENDAR,
      databaseContext,
      maxTokens: 4096,
      model: 'claude-haiku-4-5-20251001' // Use Haiku model for calendar
    });

    // Try to parse JSON from response and handle actions
    let actionPerformed = false;
    let actionType = null;
    let eventData = null;
    let actionResponse = claudeResponse;

    // Log the raw response for debugging
    console.log('[Calendar Claude] Raw response:', claudeResponse.substring(0, 500));

    try {
      // Try to find JSON in the response - look for code blocks or standalone JSON
      let jsonMatch = claudeResponse.match(/```json\s*(\{[\s\S]*?\})\s*```/);
      if (!jsonMatch) {
        jsonMatch = claudeResponse.match(/```\s*(\{[\s\S]*?\})\s*```/);
      }
      if (!jsonMatch) {
        jsonMatch = claudeResponse.match(/\{[\s\S]*\}/);
      }
      
      if (jsonMatch) {
        const jsonString = jsonMatch[1] || jsonMatch[0];
        console.log('[Calendar Claude] Found JSON:', jsonString);
        const parsed = JSON.parse(jsonString);
        console.log('[Calendar Claude] Parsed JSON:', parsed);
        const userId = user?.id || 'mock-user';

        if (parsed.action === 'create_event' && parsed.event) {
          actionType = 'create';
          eventData = parsed.event;
          actionPerformed = true;

          console.log('[Calendar Claude] Creating event:', eventData);

          // Create the event
          try {
            // Ensure user is authenticated
            if (!user || userId === 'mock-user') {
              throw new Error('User not authenticated');
            }

            // Parse dates and ensure they're interpreted correctly
            // If the date string is in ISO format with Z (UTC), we need to handle it properly
            // For dates like "2024-11-23", interpret as local timezone at midnight
            const parseDate = (dateString) => {
              if (!dateString) return null;
              
              // If it's just a date (YYYY-MM-DD), add time and interpret as local
              if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
                return new Date(dateString + 'T00:00:00');
              }
              
              // If it ends with Z (UTC), convert to local time but preserve the date
              if (dateString.endsWith('Z')) {
                const utcDate = new Date(dateString);
                // Get the date components from UTC
                const year = utcDate.getUTCFullYear();
                const month = utcDate.getUTCMonth();
                const day = utcDate.getUTCDate();
                const hours = utcDate.getUTCHours();
                const minutes = utcDate.getUTCMinutes();
                const seconds = utcDate.getUTCSeconds();
                // Create a new date in local timezone with those components
                return new Date(year, month, day, hours, minutes, seconds);
              }
              
              // Otherwise, parse normally (will be interpreted as local time)
              return new Date(dateString);
            };

            const event = await prisma.calendarEvent.create({
              data: {
                title: eventData.title,
                start: parseDate(eventData.start),
                end: parseDate(eventData.end),
                source: 'AI_DETECTED',
                user: {
                  connect: { id: user.id }
                },
              },
            });
            
            console.log('[Calendar Claude] Event created successfully:', event.id);
            eventData = event;
            actionResponse = parsed.response || claudeResponse;
          } catch (dbError) {
            console.error('[Calendar Claude] Database error creating event:', dbError);
            actionPerformed = false;
            actionResponse = `I tried to create the event but encountered an error: ${dbError.message}. Please try again.`;
          }
        } else if (parsed.action === 'edit_event' && parsed.eventId && parsed.event) {
          actionType = 'edit';
          actionPerformed = true;

          console.log('[Calendar Claude] Editing event:', parsed.eventId, parsed.event);

          // Verify event exists and belongs to user
          try {
            if (!user || userId === 'mock-user') {
              throw new Error('User not authenticated');
            }

            const existingEvent = await prisma.calendarEvent.findFirst({
              where: {
                id: parsed.eventId,
                userId,
              },
            });

            if (!existingEvent) {
              actionPerformed = false;
              actionResponse = `I couldn't find an event with that ID. Please check the event ID and try again.`;
            } else {
              // Parse dates with the same logic as create
              const parseDate = (dateString) => {
                if (!dateString) return null;
                
                if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
                  return new Date(dateString + 'T00:00:00');
                }
                
                if (dateString.endsWith('Z')) {
                  const utcDate = new Date(dateString);
                  const year = utcDate.getUTCFullYear();
                  const month = utcDate.getUTCMonth();
                  const day = utcDate.getUTCDate();
                  const hours = utcDate.getUTCHours();
                  const minutes = utcDate.getUTCMinutes();
                  const seconds = utcDate.getUTCSeconds();
                  return new Date(year, month, day, hours, minutes, seconds);
                }
                
                return new Date(dateString);
              };

              const event = await prisma.calendarEvent.update({
                where: { id: parsed.eventId },
                data: {
                  ...(parsed.event.title && { title: parsed.event.title }),
                  ...(parsed.event.start && { start: parseDate(parsed.event.start) }),
                  ...(parsed.event.end && { end: parseDate(parsed.event.end) }),
                },
              });
              console.log('[Calendar Claude] Event edited successfully:', event.id);
              eventData = event;
              actionResponse = parsed.response || claudeResponse;
            }
          } catch (dbError) {
            console.error('[Calendar Claude] Database error editing event:', dbError);
            actionPerformed = false;
            actionResponse = `I tried to edit the event but encountered an error: ${dbError.message}`;
          }
        } else if (parsed.action === 'delete_event' && parsed.eventId) {
          actionType = 'delete';
          actionPerformed = true;

          console.log('[Calendar Claude] Deleting event:', parsed.eventId);

          // Verify event exists and belongs to user
          try {
            if (!user || userId === 'mock-user') {
              throw new Error('User not authenticated');
            }

            const existingEvent = await prisma.calendarEvent.findFirst({
              where: {
                id: parsed.eventId,
                userId,
              },
            });

            if (!existingEvent) {
              actionPerformed = false;
              actionResponse = `I couldn't find an event with that ID. Please check the event ID and try again.`;
            } else {
              await prisma.calendarEvent.delete({
                where: { id: parsed.eventId },
              });
              console.log('[Calendar Claude] Event deleted successfully:', parsed.eventId);
              eventData = { id: parsed.eventId, deleted: true };
              actionResponse = parsed.response || claudeResponse;
            }
          } catch (dbError) {
            console.error('[Calendar Claude] Database error deleting event:', dbError);
            actionPerformed = false;
            actionResponse = `I tried to delete the event but encountered an error: ${dbError.message}`;
          }
        } else {
          console.log('[Calendar Claude] No matching action found. Parsed:', parsed);
        }
      }
    } catch (parseError) {
      // Not JSON, that's fine - just return the response
      console.log('[Calendar Claude] Response is not JSON or parse failed:', parseError.message);
      console.log('[Calendar Claude] Full response:', claudeResponse);
    }

    return NextResponse.json({
      response: actionResponse,
      actionPerformed,
      actionType,
      event: eventData,
    });
  } catch (error) {
    console.error('Error getting Claude response:', error);
    console.error('Error stack:', error.stack);
    
    // Return detailed error message
    const errorMessage = error.message || 'Failed to get Claude response';
    const isApiKeyError = errorMessage.includes('ANTHROPIC_API_KEY');
    const isApiError = errorMessage.includes('API') || errorMessage.includes('Claude');
    
    return NextResponse.json(
      { 
        error: errorMessage,
        details: isApiKeyError 
          ? 'Please set ANTHROPIC_API_KEY in .env.local and restart your server'
          : isApiError
          ? 'There was an error calling the Anthropic API. Check your API key and credits.'
          : 'An unexpected error occurred. Check server logs for details.'
      },
      { status: 500 }
    );
  }
}

