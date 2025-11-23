// Database context helpers for Claude AI integration
import { prisma } from './prisma';

/**
 * Get user context for Claude
 */
export async function getUserContext(userId) {
  try {
    // Skip database queries for mock users in development
    if (userId === 'mock-user' && process.env.NODE_ENV === 'development') {
      return 'User Information:\n- Name: Developer\n- Email: developer@example.com\n- Enrolled Courses: None\n- Recent Files: 0 files';
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        courses: {
          include: {
            course: true
          }
        },
        files: {
          take: 10,
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!user) return '';

    const context = `User Information:
- Name: ${user.name}
- Email: ${user.email}
- Enrolled Courses: ${user.courses.map(e => `${e.course.name} (${e.course.code})`).join(', ') || 'None'}
- Recent Files: ${user.files.length} files`;

    return context;
  } catch (error) {
    console.error('Error getting user context:', error);
    // Return empty context instead of failing
    return '';
  }
}

/**
 * Get group context for Claude
 */
export async function getGroupContext(groupId) {
  try {
    // Skip database queries for invalid group IDs in development
    if (!groupId || (groupId.startsWith('mock-') && process.env.NODE_ENV === 'development')) {
      return 'Group Information:\n- Name: Development Group\n- Members (0):\nNo members\n\n- Assignments (0):\nNo assignments\n\n- Upcoming Events (0):\nNo upcoming events\n\n- Files: 0 files available';
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        },
        assignments: {
          take: 10,
          orderBy: { dueDate: 'asc' },
          include: {
            files: {
              take: 5
            }
          }
        },
        events: {
          take: 10,
          orderBy: { start: 'asc' },
          where: {
            start: {
              gte: new Date()
            }
          }
        },
        files: {
          take: 10,
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!group) return '';

    const members = group.members.map(m => {
      const role = m.role === 'OWNER' ? 'Owner' : m.role === 'MANAGER' ? 'Manager' : 'Member';
      return `- ${m.user.name} (${role})`;
    }).join('\n');

    const assignments = group.assignments.map(a => {
      const dueDate = a.dueDate ? new Date(a.dueDate).toLocaleDateString() : 'No due date';
      return `- ${a.title} (Due: ${dueDate})`;
    }).join('\n');

    const upcomingEvents = group.events.map(e => {
      const start = new Date(e.start).toLocaleString();
      const end = new Date(e.end).toLocaleString();
      return `- ${e.title} (${start} - ${end})`;
    }).join('\n');

    const context = `Group Information:
- Name: ${group.name}
- Members (${group.members.length}):
${members}

- Assignments (${group.assignments.length}):
${assignments || 'No assignments'}

- Upcoming Events (${group.events.length}):
${upcomingEvents || 'No upcoming events'}

- Files: ${group.files.length} files available`;

    return context;
  } catch (error) {
    console.error('Error getting group context:', error);
    return '';
  }
}

/**
 * Get calendar context for Claude
 */
export async function getCalendarContext(userId, includeGroupEvents = true, includePast = true) {
  try {
    // Skip database queries for mock users in development
    if (userId === 'mock-user' && process.env.NODE_ENV === 'development') {
      return 'Calendar Information:\n\nPersonal Events (0):\nNo personal events\n\nGroup Events (0):\nNo group events\n\nUpcoming Assignments (0):\nNo upcoming assignments\n\nPast Assignments (0):\nNo past assignments';
    }

    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Build where clause for events - include past if requested
    const eventWhere = includePast 
      ? {
          userId,
          start: {
            gte: thirtyDaysAgo,
            lte: thirtyDaysFromNow
          }
        }
      : {
          userId,
          start: {
            gte: now,
            lte: thirtyDaysFromNow
          }
        };

    // Get user events (both past and future)
    const userEvents = await prisma.calendarEvent.findMany({
      where: eventWhere,
      include: {
        assignment: {
          select: {
            id: true,
            title: true,
            dueDate: true
          }
        }
      },
      orderBy: { start: 'asc' },
      take: 20
    });

    // Get group events if requested
    let groupEvents = [];
    if (includeGroupEvents) {
      const userGroups = await prisma.groupMember.findMany({
        where: { userId },
        select: { groupId: true }
      });

      if (userGroups.length > 0) {
        const groupEventWhere = includePast
          ? {
              groupId: {
                in: userGroups.map(g => g.groupId)
              },
              start: {
                gte: thirtyDaysAgo,
                lte: thirtyDaysFromNow
              }
            }
          : {
              groupId: {
                in: userGroups.map(g => g.groupId)
              },
              start: {
                gte: now,
                lte: thirtyDaysFromNow
              }
            };

        groupEvents = await prisma.calendarEvent.findMany({
          where: groupEventWhere,
          include: {
            group: {
              select: {
                id: true,
                name: true
              }
            },
            assignment: {
              select: {
                id: true,
                title: true,
                dueDate: true
              }
            }
          },
          orderBy: { start: 'asc' },
          take: 20
        });
      }
    }

    // Get assignments - both past and future if includePast is true
    const assignmentWhere = includePast
      ? {
          OR: [
            { userId },
            {
              groupId: {
                in: includeGroupEvents ? (await prisma.groupMember.findMany({
                  where: { userId },
                  select: { groupId: true }
                })).map(g => g.groupId) : []
              }
            }
          ],
          dueDate: {
            gte: thirtyDaysAgo,
            lte: thirtyDaysFromNow
          }
        }
      : {
          OR: [
            { userId },
            {
              groupId: {
                in: includeGroupEvents ? (await prisma.groupMember.findMany({
                  where: { userId },
                  select: { groupId: true }
                })).map(g => g.groupId) : []
              }
            }
          ],
          dueDate: {
            gte: now,
            lte: thirtyDaysFromNow
          }
        };

    const assignments = await prisma.assignment.findMany({
      where: assignmentWhere,
      orderBy: { dueDate: 'asc' },
      take: 20
    });

    // Separate past and future events/assignments
    const pastEvents = userEvents.filter(e => new Date(e.start) < now);
    const futureEvents = userEvents.filter(e => new Date(e.start) >= now);
    const pastGroupEvents = groupEvents.filter(e => new Date(e.start) < now);
    const futureGroupEvents = groupEvents.filter(e => new Date(e.start) >= now);
    const pastAssignments = assignments.filter(a => a.dueDate && new Date(a.dueDate) < now);
    const futureAssignments = assignments.filter(a => !a.dueDate || new Date(a.dueDate) >= now);

    const formatEvent = (e, includePast = false) => {
      const start = new Date(e.start).toLocaleString();
      const end = new Date(e.end).toLocaleString();
      const assignmentNote = e.assignment ? ` (Related to assignment: ${e.assignment.title})` : '';
      const pastNote = includePast && new Date(e.start) < now ? ' [PAST]' : '';
      return `- ${e.title} (${start} - ${end})${assignmentNote}${pastNote}`;
    };

    const formatGroupEvent = (e, includePast = false) => {
      const start = new Date(e.start).toLocaleString();
      const end = new Date(e.end).toLocaleString();
      const groupName = e.group ? ` [${e.group.name}]` : '';
      const pastNote = includePast && new Date(e.start) < now ? ' [PAST]' : '';
      return `- ${e.title}${groupName} (${start} - ${end})${pastNote}`;
    };

    const formatAssignment = (a) => {
      const dueDate = a.dueDate ? new Date(a.dueDate).toLocaleString() : 'No due date';
      const pastNote = a.dueDate && new Date(a.dueDate) < now ? ' [PAST]' : '';
      return `- ${a.title} (Due: ${dueDate})${pastNote}`;
    };

    const pastEventsList = pastEvents.map(e => formatEvent(e, true)).join('\n');
    const futureEventsList = futureEvents.map(e => formatEvent(e)).join('\n');
    const pastGroupEventsList = pastGroupEvents.map(e => formatGroupEvent(e, true)).join('\n');
    const futureGroupEventsList = futureGroupEvents.map(e => formatGroupEvent(e)).join('\n');
    const pastAssignmentsList = pastAssignments.map(formatAssignment).join('\n');
    const futureAssignmentsList = futureAssignments.map(formatAssignment).join('\n');

    let context = `Calendar Information:\n\n`;

    if (includePast) {
      context += `Past Personal Events (${pastEvents.length}):\n${pastEventsList || 'No past events'}\n\n`;
      context += `Upcoming Personal Events (${futureEvents.length}):\n${futureEventsList || 'No upcoming events'}\n\n`;
      context += `Past Group Events (${pastGroupEvents.length}):\n${pastGroupEventsList || 'No past group events'}\n\n`;
      context += `Upcoming Group Events (${futureGroupEvents.length}):\n${futureGroupEventsList || 'No upcoming group events'}\n\n`;
      context += `Past Assignments (${pastAssignments.length}):\n${pastAssignmentsList || 'No past assignments'}\n\n`;
      context += `Upcoming Assignments (${futureAssignments.length}):\n${futureAssignmentsList || 'No upcoming assignments'}`;
    } else {
      context += `Personal Events (${userEvents.length}):\n${futureEventsList || 'No personal events'}\n\n`;
      context += `Group Events (${groupEvents.length}):\n${futureGroupEventsList || 'No group events'}\n\n`;
      context += `Upcoming Assignments (${assignments.length}):\n${futureAssignmentsList || 'No upcoming assignments'}`;
    }

    return context;
  } catch (error) {
    console.error('Error getting calendar context:', error);
    return '';
  }
}

/**
 * Get assignment context
 */
export async function getAssignmentContext(userId, assignmentId = null) {
  try {
    // Skip database queries for mock users in development
    if (userId === 'mock-user' && process.env.NODE_ENV === 'development') {
      if (assignmentId) {
        return 'Assignment Details:\n- Title: Sample Assignment\n- Description: This is a sample assignment for development\n- Due Date: No due date\n- Course: No course\n- Owner: Developer\n- Files (0):\nNo files\n- Related Events (0):\nNo related events';
      }
      return 'User Assignments (0):\nNo assignments';
    }

    let assignments;
    
    if (assignmentId) {
      // Get specific assignment
      const assignment = await prisma.assignment.findUnique({
        where: { id: assignmentId },
        include: {
          files: true,
          course: true,
          events: true,
          user: {
            select: {
              id: true,
              name: true
            }
          },
          group: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      if (!assignment) return '';

      const files = assignment.files.map(f => `- ${f.path.split('/').pop()} (${f.type})`).join('\n');
      const events = assignment.events.map(e => {
        const start = new Date(e.start).toLocaleString();
        return `- ${e.title} (${start})`;
      }).join('\n');

      const context = `Assignment Details:
- Title: ${assignment.title}
- Description: ${assignment.description || 'No description'}
- Due Date: ${assignment.dueDate ? new Date(assignment.dueDate).toLocaleString() : 'No due date'}
- Course: ${assignment.course ? `${assignment.course.name} (${assignment.course.code})` : 'No course'}
- Owner: ${assignment.user ? assignment.user.name : assignment.group ? assignment.group.name : 'Unknown'}
- Files (${assignment.files.length}):
${files || 'No files'}
- Related Events (${assignment.events.length}):
${events || 'No related events'}`;

      return context;
    } else {
      // Get all user assignments
      const userGroups = await prisma.groupMember.findMany({
        where: { userId },
        select: { groupId: true }
      });

      assignments = await prisma.assignment.findMany({
        where: {
          OR: [
            { userId },
            {
              groupId: {
                in: userGroups.map(g => g.groupId)
              }
            }
          ]
        },
        include: {
          course: true,
          files: {
            take: 3
          }
        },
        orderBy: [
          { dueDate: 'asc' },
          { createdAt: 'desc' }
        ],
        take: 20
      });

      const assignmentsList = assignments.map(a => {
        const dueDate = a.dueDate ? new Date(a.dueDate).toLocaleString() : 'No due date';
        const course = a.course ? ` [${a.course.code}]` : '';
        const filesCount = a.files.length > 0 ? ` (${a.files.length} files)` : '';
        return `- ${a.title}${course} (Due: ${dueDate})${filesCount}`;
      }).join('\n');

      const context = `User Assignments (${assignments.length}):
${assignmentsList || 'No assignments'}`;

      return context;
    }
  } catch (error) {
    console.error('Error getting assignment context:', error);
    return '';
  }
}

/**
 * Get chat history context
 */
export async function getChatHistoryContext(groupId, limit = 20) {
  try {
    // Skip database queries for invalid group IDs in development
    if (!groupId || (groupId.startsWith('mock-') && process.env.NODE_ENV === 'development')) {
      return 'No chat history available.';
    }

    const chat = await prisma.groupChat.findUnique({
      where: { groupId },
      include: {
        messages: {
          include: {
            sender: {
              select: {
                id: true,
                name: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: limit
        }
      }
    });

    if (!chat || !chat.messages || chat.messages.length === 0) {
      return 'No chat history available.';
    }

    // Reverse to get chronological order
    const messages = chat.messages.reverse();
    const history = messages.map(m => {
      const sender = m.sender ? m.sender.name : 'Claude';
      const timestamp = new Date(m.createdAt).toLocaleString();
      return `[${timestamp}] ${sender}: ${m.content}`;
    }).join('\n');

    return `Recent Chat History (last ${messages.length} messages):\n${history}`;
  } catch (error) {
    console.error('Error getting chat history context:', error);
    return '';
  }
}

/**
 * Build comprehensive context for different chat types
 */
export async function buildContextForChat(type, options = {}) {
  const { userId, groupId, assignmentId } = options;
  let context = '';

  try {
    switch (type) {
      case 'group_chat':
        if (groupId) {
          try {
            const groupCtx = await getGroupContext(groupId);
            if (groupCtx) {
              context += groupCtx;
            }
          } catch (error) {
            console.error('Error getting group context:', error);
          }
          
          try {
            const chatCtx = await getChatHistoryContext(groupId, 15);
            if (chatCtx && chatCtx !== 'No chat history available.') {
              if (context) context += '\n\n';
              context += chatCtx;
            }
          } catch (error) {
            console.error('Error getting chat history:', error);
          }
        }
        if (userId) {
          try {
            const userCtx = await getUserContext(userId);
            if (userCtx) {
              if (context) context += '\n\n';
              context += userCtx;
            }
          } catch (error) {
            console.error('Error getting user context:', error);
          }
        }
        break;

      case 'calendar':
        if (userId) {
          try {
            // Always include past events for calendar context
            context = await getCalendarContext(userId, true, true);
          } catch (error) {
            console.error('Error getting calendar context:', error);
            context = '';
          }
        }
        break;

      case 'assignments':
        if (userId) {
          try {
            context = await getAssignmentContext(userId, assignmentId);
          } catch (error) {
            console.error('Error getting assignment context:', error);
            context = '';
          }
        }
        break;

      case 'general':
        if (userId) {
          try {
            context = await getUserContext(userId);
          } catch (error) {
            console.error('Error getting user context:', error);
            context = '';
          }
        }
        break;

      default:
        if (userId) {
          try {
            context = await getUserContext(userId);
          } catch (error) {
            console.error('Error getting user context:', error);
            context = '';
          }
        }
    }
  } catch (error) {
    console.error('Error building context for chat:', error);
    // Return empty context rather than failing
    context = '';
  }

  return context;
}

/**
 * Build comprehensive context with ALL user data
 * This includes: user info, assignments, calendar, groups, files
 */
export async function getComprehensiveUserContext(userId) {
  try {
    // Skip database queries for mock users in development
    if (userId === 'mock-user' && process.env.NODE_ENV === 'development') {
      return 'User Information:\n- Name: Developer\n- Email: developer@example.com\n\nNo additional data available in development mode.';
    }

    let contextParts = [];

    // 1. User Information
    try {
      const userCtx = await getUserContext(userId);
      if (userCtx) {
        contextParts.push(userCtx);
      }
    } catch (error) {
      console.error('Error getting user context:', error);
    }

    // 2. Calendar Context (events and assignments)
    try {
      const calendarCtx = await getCalendarContext(userId, true, true);
      if (calendarCtx) {
        contextParts.push(calendarCtx);
      }
    } catch (error) {
      console.error('Error getting calendar context:', error);
    }

    // 3. Assignments Context
    try {
      const assignmentCtx = await getAssignmentContext(userId);
      if (assignmentCtx) {
        contextParts.push(assignmentCtx);
      }
    } catch (error) {
      console.error('Error getting assignment context:', error);
    }

    // 4. Groups Context
    try {
      const userGroups = await prisma.groupMember.findMany({
        where: { userId },
        include: {
          group: {
            include: {
              members: {
                include: {
                  user: {
                    select: {
                      id: true,
                      name: true,
                      email: true
                    }
                  }
                }
              },
              assignments: {
                take: 10,
                orderBy: { dueDate: 'asc' },
                include: {
                  files: {
                    take: 3
                  }
                }
              },
              events: {
                take: 10,
                orderBy: { start: 'asc' },
                where: {
                  start: {
                    gte: new Date()
                  }
                }
              }
            }
          }
        }
      });

      if (userGroups.length > 0) {
        const groupsInfo = userGroups.map(gm => {
          const group = gm.group;
          const members = group.members.map(m => {
            const role = m.role === 'OWNER' ? 'Owner' : m.role === 'MANAGER' ? 'Manager' : 'Member';
            return `  - ${m.user.name} (${role})`;
          }).join('\n');

          const assignments = group.assignments.map(a => {
            const dueDate = a.dueDate ? new Date(a.dueDate).toLocaleDateString() : 'No due date';
            return `  - ${a.title} (Due: ${dueDate})`;
          }).join('\n');

          const events = group.events.map(e => {
            const start = new Date(e.start).toLocaleString();
            return `  - ${e.title} (${start})`;
          }).join('\n');

          return `Group: ${group.name}
Members (${group.members.length}):
${members || '  No members'}
Assignments (${group.assignments.length}):
${assignments || '  No assignments'}
Upcoming Events (${group.events.length}):
${events || '  No upcoming events'}`;
        }).join('\n\n');

        contextParts.push(`User's Groups (${userGroups.length}):\n${groupsInfo}`);
      }
    } catch (error) {
      console.error('Error getting groups context:', error);
    }

    // 5. Files Context
    try {
      const userFiles = await prisma.file.findMany({
        where: {
          ownerId: userId
        },
        orderBy: { createdAt: 'desc' },
        take: 20
      });

      if (userFiles.length > 0) {
        const filesList = userFiles.map(f => {
          const fileName = f.path.split('/').pop();
          return `  - ${fileName} (${f.type})`;
        }).join('\n');
        contextParts.push(`User's Files (${userFiles.length}):\n${filesList}`);
      }
    } catch (error) {
      console.error('Error getting files context:', error);
    }

    return contextParts.join('\n\n');
  } catch (error) {
    console.error('Error building comprehensive user context:', error);
    return '';
  }
}

