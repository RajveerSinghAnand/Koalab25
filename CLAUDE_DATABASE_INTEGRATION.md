# Claude Database Integration Guide

This guide explains how Claude AI is integrated with your Prisma database to provide context-aware, intelligent responses.

## 🎯 Overview

The Claude integration now automatically fetches relevant data from your database and includes it in the context when generating responses. This allows Claude to:

- Answer questions about your groups, assignments, and calendar
- Provide personalized feedback based on your actual data
- Make informed suggestions about scheduling and planning
- Understand relationships between entities (users, groups, assignments, events)

## 📊 Database Context System

### Context Types

The system supports different context types for different use cases:

1. **Group Chat** (`group_chat`)
   - Group members and roles
   - Group assignments and deadlines
   - Group calendar events
   - Group files
   - Recent chat history

2. **Calendar** (`calendar`)
   - User's personal events
   - Group events
   - Upcoming assignments with due dates
   - Availability information

3. **Assignments** (`assignments`)
   - User's assignments (personal and group)
   - Assignment files and resources
   - Course information
   - Due dates and deadlines

4. **General** (`general`)
   - User profile information
   - Enrolled courses
   - Recent files

### System Prompts

Each context type has a tailored system prompt that tells Claude how to behave:

- **GROUP_CHAT**: Focused on collaboration, scheduling, and group coordination
- **CALENDAR**: Focused on scheduling, conflict detection, and time management
- **ASSIGNMENTS**: Focused on feedback, study strategies, and progress tracking
- **GENERAL**: General-purpose assistance

## 🔧 How It Works

### 1. Context Building

When Claude is called, the system automatically:

1. Identifies the context type (based on the route/feature)
2. Fetches relevant data from Prisma
3. Formats the data into a readable context string
4. Includes it in Claude's prompt

### 2. Example Flow

```javascript
// In an API route
import { buildContextForChat } from '@/utils/claude-context';
import { callClaude, SYSTEM_PROMPTS } from '@/utils/claude';

// Build context
const databaseContext = await buildContextForChat('group_chat', {
  userId: user.id,
  groupId: groupId
});

// Call Claude with context
const response = await callClaude(message, chatHistory, {
  systemPrompt: SYSTEM_PROMPTS.GROUP_CHAT,
  databaseContext,
  maxTokens: 4096
});
```

## 📝 Available Functions

### Context Builders

#### `buildContextForChat(type, options)`

Main function to build context for different chat types.

**Parameters:**
- `type`: `'group_chat' | 'calendar' | 'assignments' | 'general'`
- `options`: Object with `userId`, `groupId`, `assignmentId` as needed

**Example:**
```javascript
const context = await buildContextForChat('group_chat', {
  userId: 'user123',
  groupId: 'group456'
});
```

#### Individual Context Functions

- `getUserContext(userId)` - Get user profile and course information
- `getGroupContext(groupId)` - Get group details, members, assignments, events
- `getCalendarContext(userId, includeGroupEvents)` - Get calendar events and assignments
- `getAssignmentContext(userId, assignmentId)` - Get assignment details
- `getChatHistoryContext(groupId, limit)` - Get recent chat messages

### Claude Functions

#### `callClaude(prompt, context, options)`

Enhanced Claude API call with system prompts and database context.

**Parameters:**
- `prompt`: User's message/question
- `context`: Array of previous messages for conversation context
- `options`: Configuration object
  - `systemPrompt`: System prompt to use (default: `SYSTEM_PROMPTS.GENERAL`)
  - `databaseContext`: Database context string
  - `maxTokens`: Maximum tokens (default: 4096)
  - `model`: Model to use (default: `claude-3-5-sonnet-20241022`)

**Example:**
```javascript
const response = await callClaude(
  "What assignments are due this week?",
  [],
  {
    systemPrompt: SYSTEM_PROMPTS.CALENDAR,
    databaseContext: await getCalendarContext(userId),
    maxTokens: 4096
  }
);
```

## 🚀 Usage Examples

### Group Chat with Database Context

```javascript
// app/api/groups/[id]/chat/claude/route.js
import { buildContextForChat } from '@/utils/claude-context';
import { callClaude, SYSTEM_PROMPTS } from '@/utils/claude';

export async function POST(request, { params }) {
  const user = await getCurrentUser(request);
  const { id: groupId } = await params;
  const { message } = await request.json();

  // Build context
  const databaseContext = await buildContextForChat('group_chat', {
    userId: user.id,
    groupId
  });

  // Get chat history
  const chatHistory = await getChatHistoryContext(groupId, 10);

  // Call Claude
  const response = await callClaude(message, chatHistory, {
    systemPrompt: SYSTEM_PROMPTS.GROUP_CHAT,
    databaseContext,
    maxTokens: 4096
  });

  return NextResponse.json({ response });
}
```

### Calendar Assistant with Real Data

```javascript
// app/api/calendar/claude/route.js
import { buildContextForChat } from '@/utils/claude-context';
import { callClaude, SYSTEM_PROMPTS } from '@/utils/claude';

export async function POST(request) {
  const user = await getCurrentUser(request);
  const { message } = await request.json();

  // Build calendar context
  const databaseContext = await buildContextForChat('calendar', {
    userId: user.id
  });

  // Call Claude
  const response = await callClaude(message, [], {
    systemPrompt: SYSTEM_PROMPTS.CALENDAR,
    databaseContext
  });

  return NextResponse.json({ response });
}
```

### Assignment Feedback

```javascript
// Example: Get feedback on an assignment
import { getAssignmentContext } from '@/utils/claude-context';
import { callClaude, SYSTEM_PROMPTS } from '@/utils/claude';

const assignmentContext = await getAssignmentContext(userId, assignmentId);

const feedback = await callClaude(
  "Please review this assignment and provide feedback on areas for improvement.",
  [],
  {
    systemPrompt: SYSTEM_PROMPTS.ASSIGNMENTS,
    databaseContext: assignmentContext
  }
);
```

## 🎨 Customizing System Prompts

You can customize system prompts in `utils/claude.js`:

```javascript
export const SYSTEM_PROMPTS = {
  GROUP_CHAT: `Your custom prompt here...`,
  CALENDAR: `Your custom prompt here...`,
  // ... etc
};
```

Or pass a custom prompt directly:

```javascript
const response = await callClaude(message, [], {
  systemPrompt: "You are a helpful tutor. Be encouraging and provide detailed explanations.",
  databaseContext: context
});
```

## 📈 What Data is Included

### Group Chat Context Includes:
- Group name and members (with roles)
- Group assignments with due dates
- Upcoming group events
- Available group files
- Recent chat history (last 15 messages)

### Calendar Context Includes:
- Personal events (next 30 days)
- Group events (next 30 days)
- Upcoming assignments with due dates
- Event details (title, time, related assignments)

### Assignment Context Includes:
- Assignment title, description, due date
- Related course information
- Associated files
- Related calendar events
- Owner information (user or group)

## 🔒 Security & Performance

### Security
- All database queries use Prisma with proper access control
- User authentication is verified before fetching context
- Only data the user has access to is included

### Performance
- Context is fetched efficiently with optimized Prisma queries
- Limits are applied to prevent large context sizes:
  - Chat history: 10-20 messages
  - Events: 20 events
  - Assignments: 20 assignments
  - Files: 10 files

### Token Management
- Default `maxTokens` is 4096 (can be adjusted)
- Database context is formatted concisely to save tokens
- System prompts are optimized for clarity and brevity

## 🐛 Troubleshooting

### Claude not using database data?

1. Check that the database context is being built:
   ```javascript
   const context = await buildContextForChat('group_chat', { userId, groupId });
   console.log('Context:', context); // Should show database data
   ```

2. Verify the context is passed to `callClaude`:
   ```javascript
   await callClaude(message, [], {
     databaseContext: context // Make sure this is included
   });
   ```

### Getting generic responses?

- Ensure you're using the correct system prompt for the context type
- Check that the database context contains relevant data
- Verify your Prisma queries are returning data

### Performance issues?

- Reduce the `limit` parameters in context functions
- Use more specific queries (e.g., filter by date ranges)
- Consider caching context for frequently accessed data

## 📚 Next Steps

1. **Add Custom Context Types**: Create new context builders for specific features
2. **Enhance System Prompts**: Tailor prompts for your specific use cases
3. **Add Feedback Loops**: Store Claude's responses and use them to improve future responses
4. **Implement Caching**: Cache frequently accessed context data

## 🔗 Related Files

- `utils/claude.js` - Main Claude API integration
- `utils/claude-context.js` - Database context builders
- `app/api/groups/[id]/chat/claude/route.js` - Group chat Claude endpoint
- `app/api/calendar/claude/route.js` - Calendar Claude endpoint

