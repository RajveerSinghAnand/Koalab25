import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { getCurrentUser } from '@/utils/auth';
import { generateMeetingNotes } from '@/utils/claude';
import { buildContextForChat } from '@/utils/claude-context';

// POST /api/groups/[id]/meetings/summary - Generate meeting summary
export async function POST(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    const resolvedParams = params instanceof Promise ? await params : params;
    const { id: groupId } = resolvedParams;
    const body = await request.json();

    const { notes, autoNotes, participants, duration } = body;

    // Get group members if participants not provided
    let meetingParticipants = participants;
    if (!meetingParticipants || meetingParticipants.length === 0) {
      try {
        const group = await prisma.group.findFirst({
          where: { id: groupId },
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
        meetingParticipants = group?.members.map(m => m.user) || [];
      } catch (error) {
        console.warn('Error fetching participants:', error);
      }
    }

    // Combine notes
    const allNotes = [
      ...autoNotes.map(n => ({ sender: { name: n.speaker }, content: n.content })),
      ...(notes ? [{ sender: { name: 'Notes' }, content: notes }] : []),
    ];

    // Build database context
    const userId = user?.id || 'mock-user';
    const databaseContext = await buildContextForChat('group_chat', {
      userId,
      groupId
    });

    // Generate structured meeting notes using Claude with database context
    const meetingSummary = await generateMeetingNotes(allNotes, meetingParticipants, databaseContext);

    // Save meeting notes as a file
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

      // Create meeting notes file entry
      const meetingNotesFile = {
        id: `meeting-notes-${Date.now()}`,
        path: `meetings/${groupId}/notes-${Date.now()}.md`,
        type: 'MEETING_NOTES',
        metadata: {
          originalName: `Meeting Notes - ${new Date().toLocaleDateString()}.md`,
          size: meetingSummary.length,
          mimeType: 'text/markdown',
        },
        ownerId: user?.id || 'mock-user',
        groupId,
        createdAt: new Date().toISOString(),
      };

      if (!storage.files) storage.files = [];
      storage.files.push(meetingNotesFile);

      // Also create AIContent entry
      if (!storage.aiContent) storage.aiContent = [];
      storage.aiContent.push({
        id: `ai-content-${Date.now()}`,
        type: 'MEETING_NOTES',
        data: {
          summary: meetingSummary,
          participants: meetingParticipants.map(p => p.name),
          duration,
          notes: allNotes,
        },
        fileId: meetingNotesFile.id,
        createdAt: new Date().toISOString(),
      });

      await fs.writeFile(storagePath, JSON.stringify(storage, null, 2), 'utf-8');
    } catch (storageError) {
      console.error('Error saving meeting notes:', storageError);
    }

    return NextResponse.json({
      summary: meetingSummary,
      participants: meetingParticipants.map(p => p.name),
      duration,
    });
  } catch (error) {
    console.error('Error generating meeting summary:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate meeting summary' },
      { status: 500 }
    );
  }
}

