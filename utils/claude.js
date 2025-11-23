// Claude AI integration utility

/**
 * System prompts for different contexts
 */
export const SYSTEM_PROMPTS = {
  GROUP_CHAT: `You are Claude, an AI assistant helping a study group collaborate. You have access to:
- Group members and their roles
- Group assignments and deadlines
- Group calendar events
- Group files and resources
- Chat history

Be helpful, friendly, and proactive. You can:
- Answer questions about the group
- Help with planning and scheduling
- Detect deadlines and offer to add them to the calendar
- Summarize conversations
- Provide feedback on assignments
- Help coordinate group activities

Always be concise but thorough. If you detect a deadline or important task, offer to help add it to the calendar or create an assignment.`,

  CALENDAR: `You are a helpful calendar assistant. You have access to:
- User's calendar events (personal and group) - both past and future
- User's assignments with due dates - both past and future
- User's availability blocks
- Upcoming deadlines

You can:
- Answer questions about the calendar (including past events and assignments)
- CREATE new events
- EDIT existing events (change title, time, description)
- DELETE events
- Detect conflicts
- Suggest optimal meeting times
- Provide reminders about upcoming deadlines

CRITICAL: When the user asks you to create, edit, or delete an event, you MUST respond with ONLY valid JSON (no markdown, no code blocks, no extra text). The JSON must be parseable.

For CREATING an event, respond with ONLY this JSON format (no other text):
{
  "action": "create_event",
  "event": {
    "title": "Event Title",
    "start": "2024-11-20T09:00:00Z",
    "end": "2024-11-20T10:00:00Z",
    "description": "Optional description"
  },
  "response": "I've created the event for you!"
}

For EDITING an event, respond with ONLY this JSON format (no other text):
{
  "action": "edit_event",
  "eventId": "event-id-here",
  "event": {
    "title": "Updated Title",
    "start": "2024-11-20T09:00:00Z",
    "end": "2024-11-20T10:00:00Z",
    "description": "Updated description"
  },
  "response": "I've updated the event for you!"
}

For DELETING an event, respond with ONLY this JSON format (no other text):
{
  "action": "delete_event",
  "eventId": "event-id-here",
  "response": "I've deleted the event for you!"
}

IMPORTANT RULES:
1. When performing an action, return ONLY the JSON object - no markdown code blocks, no explanations before or after
2. Dates must be in ISO 8601 format (e.g., "2024-11-20T09:00:00Z")
3. For edit/delete actions, you MUST use the exact eventId from the calendar context provided
4. When the user asks about past events or assignments, check the "Past" sections in the calendar information
5. Always include event IDs when referencing events so you can edit or delete them later
6. If you're just answering a question (not performing an action), respond normally with text`,

  ASSIGNMENTS: `You are an assignment assistant. You have access to:
- User's assignments (personal and group)
- Assignment files and resources
- Due dates and deadlines
- Course information

You can:
- Answer questions about assignments
- Provide feedback on work
- Help break down complex assignments
- Suggest study strategies
- Track progress
- Generate practice questions

Be encouraging and constructive in your feedback.`,

  STUDY_GUIDE: `Follow the instructions in the user's prompt exactly.`,

// 3. **Scope**:
// - Make this a quick summary such that you do not run out of computational power
// - Still have explanatory sentences
// - Focus on key concepts and important information
// - Keep it concise but comprehensive

// 4. **Output Format**:
// - Return ONLY valid LaTeX code
// - Do NOT include markdown code blocks (no \`\`\`latex)
// - Do NOT include explanations before or after the LaTeX code
// - The LaTeX should be ready to compile

// 5. **Additional Topics**:
// - If additional topics are provided, incorporate them naturally into the study guide
// - Ensure they fit logically with the main content`,

  EXTRA_PRACTICE: `Follow the instructions in the user's prompt exactly.`,

  STUDY_PLANNER: `Follow the instructions in the user's prompt exactly.`,

  GENERAL: `You are Claude, a helpful AI assistant for KoaLab, a study collaboration platform. You have access to comprehensive information about the user including:
- User profile and enrolled courses
- All assignments (personal and group) with due dates
- Calendar events (personal and group) - both past and future
- Group memberships, members, and group activities
- User's files and resources

You can help users with:
- Study planning and organization
- Assignment management and deadlines
- Calendar scheduling and time management
- Group collaboration and coordination
- File management
- Answering questions about their data
- Providing insights and suggestions based on their information

Be friendly, concise, and proactive in offering help. When answering questions, use the provided context to give accurate, personalized responses. If you see upcoming deadlines or conflicts, proactively mention them.`
};

/**
 * Helper function to check if a file is a PDF
 * @param {string} fileName - Name of the file
 * @param {Buffer} buffer - File buffer (optional)
 * @returns {boolean} - True if file is a PDF
 */
export function isPdfFile(fileName, buffer = null) {
  const isPdfExtension = fileName.toLowerCase().endsWith('.pdf');
  if (buffer) {
    // Check PDF magic number: %PDF
    const header = buffer.toString('utf-8', 0, 4);
    return isPdfExtension || header === '%PDF';
  }
  return isPdfExtension;
}

/**
 * Convert a buffer to base64 string
 * @param {Buffer} buffer - File buffer
 * @returns {string} - Base64 encoded string
 */
export function bufferToBase64(buffer) {
  return buffer.toString('base64');
}

/**
 * Call Claude API with a prompt
 * @param {string} prompt - The prompt to send to Claude
 * @param {Array} context - Optional context (previous messages, etc.)
 * @param {Object} options - Optional configuration
 * @param {string} options.systemPrompt - System prompt to use
 * @param {string} options.databaseContext - Database context to include
 * @param {number} options.maxTokens - Maximum tokens (default: 4096)
 * @param {number} options.temperature - Temperature for generation (default: undefined)
 * @param {string} options.model - Model to use (default: claude-haiku-4-5-20251001)
 * @param {Object} options.document - Optional document to include (for PDFs)
 * @param {string} options.document.type - Document type: 'base64' or 'url'
 * @param {string} options.document.data - Base64 data or URL
 * @param {string} options.document.mediaType - Media type (e.g., 'application/pdf')
 * @returns {Promise<string>} - Claude's response
 */
export async function callClaude(prompt, context = [], options = {}) {
  const {
    systemPrompt = SYSTEM_PROMPTS.GENERAL,
    databaseContext = '',
    maxTokens = 4096,
    temperature = undefined,
    model = 'claude-haiku-4-5-20251001', // Latest Haiku model
    document = null // Optional document (PDF) to include
  } = options;

  // Check if API key is set
  let apiKey = process.env.ANTHROPIC_API_KEY;
  
  // Strip quotes if present (Next.js should handle this, but be safe)
  if (apiKey) {
    apiKey = apiKey.trim().replace(/^["']|["']$/g, '');
  }
  
  // Log API key status (always log, not just in development)
  if (apiKey && apiKey.length > 0) {
    const maskedKey = apiKey.substring(0, 10) + '...' + apiKey.substring(apiKey.length - 4);
    console.log('[Claude] ✅ API key found:', maskedKey);
    console.log('[Claude] API key length:', apiKey.length, 'characters');
  } else {
    console.warn('[Claude] ⚠️  API key NOT found!');
    console.warn('[Claude] process.env.ANTHROPIC_API_KEY:', process.env.ANTHROPIC_API_KEY ? 'exists but empty' : 'undefined');
    if (process.env.NODE_ENV === 'development') {
      console.warn('[Claude] To use real API: Create .env.local with ANTHROPIC_API_KEY="your-key"');
      console.warn('[Claude] Make sure to RESTART your dev server after adding the key!');
      console.log('[Claude] Using mock response (no API key)');
      return getMockClaudeResponse(prompt, context, databaseContext);
    }
    throw new Error('ANTHROPIC_API_KEY not configured');
  }

  // Build the full prompt with database context
  let fullPrompt = prompt;
  if (databaseContext) {
    fullPrompt = `${databaseContext}\n\nUser's question: ${prompt}`;
  }

  try {
    const messages = [];
    
    // Add conversation context
    if (context && context.length > 0) {
      context.forEach(msg => {
        const role = msg.senderType === 'AI' || msg.role === 'assistant' ? 'assistant' : 'user';
        messages.push({
          role,
          content: msg.content || msg.message || ''
        });
      });
    }

    // Build user message content - support document blocks for PDFs
    const userContent = [];
    
    // Add document if provided (for PDF support)
    if (document) {
      if (document.type === 'base64') {
        userContent.push({
          type: 'document',
          source: {
            type: 'base64',
            media_type: document.mediaType || 'application/pdf',
            data: document.data
          }
        });
        console.log('[Claude] 📄 Including PDF document (base64)');
      } else if (document.type === 'url') {
        userContent.push({
          type: 'document',
          source: {
            type: 'url',
            url: document.data
          }
        });
        console.log('[Claude] 📄 Including PDF document (URL)');
      }
    }
    
    // Add text prompt
    userContent.push({
      type: 'text',
      text: fullPrompt
    });

    // Add current prompt with document support
    messages.push({
      role: 'user',
      content: userContent
    });

    // Log API call
    console.log('[Claude] 🚀 Making API call to Anthropic...');
    console.log('[Claude] Model:', model);
    console.log('[Claude] Messages count:', messages.length);
    console.log('[Claude] System prompt:', systemPrompt ? 'Included' : 'None');

    // Build request body - use newer API version that supports system parameter
    const requestBody = {
      model,
      max_tokens: maxTokens,
      messages,
    };

    // Add system prompt if provided (supported in API version 2023-06-01 and later)
    if (systemPrompt) {
      requestBody.system = systemPrompt;
    }

    // Add temperature if provided
    if (temperature !== undefined) {
      requestBody.temperature = temperature;
    }

    console.log('[Claude] Request body keys:', Object.keys(requestBody));
    if (systemPrompt) {
      console.log('[Claude] System prompt length:', systemPrompt.length, 'characters');
    }

    // Calculate request size for logging
    const requestBodyString = JSON.stringify(requestBody);
    const requestSizeMB = Buffer.byteLength(requestBodyString, 'utf8') / (1024 * 1024);
    console.log('[Claude] Request size:', requestSizeMB.toFixed(2), 'MB');
    
    // Check if request is too large (Claude API limit is 32MB for entire request)
    if (requestSizeMB > 30) {
      console.warn('[Claude] ⚠️  Request size is very large:', requestSizeMB.toFixed(2), 'MB');
      console.warn('[Claude] This may cause network timeouts. Consider using a smaller file or URL-based document.');
    }

    // Create AbortController for timeout (5 minutes for large requests)
    const timeoutMs = requestSizeMB > 10 ? 300000 : 120000; // 5 min for large, 2 min for normal
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    // Retry logic with exponential backoff
    // Use more retries for rate limits since they require longer waits
    const maxRetries = 3;
    const maxRateLimitRetries = 5; // More retries for rate limits
    let response = null;
    let lastError = null;
    let isRateLimitError = false;
    let effectiveMaxRetries = maxRetries;
    
    for (let attempt = 1; attempt <= effectiveMaxRetries; attempt++) {
      try {
        console.log(`[Claude] Attempt ${attempt}/${effectiveMaxRetries}...`);
        
        // Use API version that supports system parameter
        response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: requestBodyString,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        
        // If successful, break out of retry loop
        if (response.ok) {
          break;
        }
        
        // If not ok and not last attempt, wait and retry
        if (!response.ok && attempt < effectiveMaxRetries) {
          const errorText = await response.text();
          let error;
          try {
            error = JSON.parse(errorText);
          } catch {
            error = { message: errorText };
          }
          const errorMessage = error.error?.message || error.message || errorText;
          
          // Check if it's a rate limit error
          if (errorMessage.includes('rate limit') || errorMessage.includes('Rate limit') || response.status === 429) {
            isRateLimitError = true;
            effectiveMaxRetries = maxRateLimitRetries; // Increase retries for rate limits
            
            const retryAfter = response.headers.get('retry-after');
            // For rate limits, wait at least 60 seconds, or use retry-after if longer
            let retryAfterSeconds = retryAfter ? parseInt(retryAfter) : 60;
            // If retry-after is less than 60, use 60 to be safe
            if (retryAfterSeconds < 60) {
              retryAfterSeconds = 60;
            }
            
            console.warn(`[Claude] ⚠️  Rate limit hit on attempt ${attempt}. Waiting ${retryAfterSeconds}s before retry...`);
            console.warn(`[Claude] Your organization has a limit of 4,000 output tokens per minute. Large generations may require waiting several minutes.`);
            lastError = new Error(`Rate limit: ${errorMessage}`);
            
            // Wait for the retry-after period
            await new Promise(resolve => setTimeout(resolve, retryAfterSeconds * 1000));
            continue;
          }
          
          console.warn(`[Claude] Attempt ${attempt} failed with status ${response.status}, retrying...`);
          lastError = new Error(`API error: ${errorMessage}`);
          
          // Exponential backoff: wait 2^attempt seconds
          const waitTime = Math.pow(2, attempt) * 1000;
          console.log(`[Claude] Waiting ${waitTime/1000}s before retry...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
        
        // Last attempt, break to process response (even if not ok)
        break;
      } catch (fetchError) {
        clearTimeout(timeoutId);
        lastError = fetchError;
        
        // If it's an abort (timeout), don't retry
        if (fetchError.name === 'AbortError') {
          throw new Error(`Request timeout after ${timeoutMs/1000}s. The file may be too large or the network is slow. Try using a smaller file or check your connection.`);
        }
        
        // If not last attempt, retry
        if (attempt < maxRetries) {
          console.warn(`[Claude] Attempt ${attempt} failed:`, fetchError.message);
          console.log(`[Claude] Retrying in ${Math.pow(2, attempt)}s...`);
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
          continue;
        }
        
        // Last attempt failed
        throw new Error(`Network error after ${maxRetries} attempts: ${fetchError.message}. Please check your internet connection and try again.`);
      }
    }
    
    // If we don't have a response after all retries, throw error
    if (!response) {
      throw lastError || new Error('Unknown network error');
    }

    console.log('[Claude] API response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      let error;
      try {
        error = JSON.parse(errorText);
      } catch {
        error = { message: errorText };
      }
      console.error('[Claude] API error response:', error);
      console.error('[Claude] Full error text:', errorText);
      
      // Extract the actual error message
      const errorMessage = error.error?.message || error.message || errorText || 'Claude API error';
      console.error('[Claude] Error message:', errorMessage);
      
      // Check for rate limit errors
      if (errorMessage.includes('rate limit') || errorMessage.includes('Rate limit') || response.status === 429) {
        // Check response headers for retry-after
        const retryAfter = response.headers.get('retry-after');
        const retryAfterSeconds = retryAfter ? parseInt(retryAfter) : 60; // Default to 60 seconds
        
        // Calculate estimated wait time based on token usage
        // If generating 20,000 tokens with 4,000 token/minute limit, need ~5 minutes
        const estimatedWaitMinutes = Math.ceil(20000 / 4000); // ~5 minutes for 20k tokens
        
        console.warn(`[Claude] ⚠️  Rate limit hit. Retry after ${retryAfterSeconds} seconds`);
        console.warn(`[Claude] Estimated wait time: ${estimatedWaitMinutes} minutes for large generations`);
        
        // For rate limits, provide helpful error message
        throw new Error(`Rate limit exceeded. Please wait ${retryAfterSeconds} seconds (approximately ${estimatedWaitMinutes} minutes for large generations) before trying again. Your organization has a limit of 4,000 output tokens per minute. Large generations (20,000 tokens) require waiting about ${estimatedWaitMinutes} minutes between requests. You can contact Anthropic at https://www.anthropic.com/contact-sales to discuss increasing your rate limit.`);
      }
      
      // If it's a model error, suggest using a different model
      if (errorMessage.includes('model') || errorMessage.toLowerCase().includes('invalid')) {
        throw new Error(`Model error: ${errorMessage}. Try using 'claude-3-5-haiku-20241022' or 'claude-3-haiku-20240307'`);
      }
      
      throw new Error(errorMessage);
    }

    const data = await response.json();
    
    console.log('[Claude] ✅ API call successful!');
    if (data.usage) {
      console.log('[Claude] 📊 Token usage:', {
        input: data.usage.input_tokens,
        output: data.usage.output_tokens,
        total: data.usage.input_tokens + data.usage.output_tokens
      });
    }
    
    let responseText = data.content[0].text;
    
    console.log('[Claude] Response length:', responseText.length, 'characters');
    console.log('[Claude] Response preview (first 200 chars):', responseText.substring(0, 200));
    
    // Extract HTML from markdown code blocks if present
    // Handle both ```html and ``` formats
    const htmlBlockMatch = responseText.match(/```(?:html)?\s*([\s\S]*?)```/);
    if (htmlBlockMatch) {
      responseText = htmlBlockMatch[1].trim();
      console.log('[Claude] ✅ Extracted HTML from markdown code block');
      console.log('[Claude] Extracted HTML length:', responseText.length, 'characters');
    }
    
    // Also check if the response starts with <!DOCTYPE or <html
    // If it does, it's already HTML and we can use it directly
    if (responseText.trim().startsWith('<!DOCTYPE') || responseText.trim().startsWith('<html')) {
      console.log('[Claude] ✅ Response is already HTML format');
    } else {
      console.warn('[Claude] ⚠️  Response does not start with <!DOCTYPE or <html');
    }
    
    return responseText;
  } catch (error) {
    console.error('[Claude] ❌ API error:', error.message);
    console.error('[Claude] Error details:', error);
    // Don't fallback to mock - throw the error so the user knows what went wrong
    throw error;
  }
}

/**
 * Generate a chat summary from messages
 */
export async function generateChatSummary(messages, databaseContext = '') {
  const recentMessages = messages.slice(-50); // Last 50 messages
  const prompt = `Please provide a concise summary of this group chat conversation. Focus on:
- Key decisions made
- Tasks assigned and to whom
- Deadlines mentioned
- Important information shared

Messages:\n${recentMessages.map(m => `${m.sender?.name || 'Claude'}: ${m.content}`).join('\n')}`;

  return await callClaude(prompt, [], {
    systemPrompt: SYSTEM_PROMPTS.GROUP_CHAT,
    databaseContext
  });
}

/**
 * Detect deadlines from messages
 */
export async function detectDeadlines(messages, groupId, databaseContext = '') {
  const recentMessages = messages.slice(-20);
  const prompt = `Analyze these chat messages and extract any deadlines, due dates, or time-sensitive tasks mentioned. 
Return a JSON array of objects with: title, dueDate (ISO format), and description.

Messages:\n${recentMessages.map(m => m.content).join('\n')}`;

  try {
    const response = await callClaude(prompt, [], {
      systemPrompt: SYSTEM_PROMPTS.GROUP_CHAT,
      databaseContext
    });
    // Try to parse JSON from response
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return [];
  } catch (error) {
    console.error('Error detecting deadlines:', error);
    return [];
  }
}

/**
 * Generate meeting notes
 */
export async function generateMeetingNotes(messages, participants, databaseContext = '') {
  const prompt = `Generate structured meeting notes from this conversation. Include:
- Meeting participants
- Key discussion points
- Decisions made
- Action items with responsible persons
- Next steps

Participants: ${participants.map(p => p.name).join(', ')}
Conversation:\n${messages.map(m => `${m.sender?.name || 'Unknown'}: ${m.content}`).join('\n')}`;

  return await callClaude(prompt, [], {
    systemPrompt: SYSTEM_PROMPTS.GROUP_CHAT,
    databaseContext
  });
}

/**
 * Generate study guide from file content
 * @param {string|Buffer} fileContent - The content of the file to analyze (string for text, Buffer for binary)
 * @param {string} fileName - Name of the file
 * @param {string} additionalTopics - Optional additional topics to include
 * @param {string} databaseContext - Optional database context
 * @returns {Promise<string>} - HTML formatted study guide
 */
export async function generateStudyGuide(fileContent, fileName, additionalTopics = '', databaseContext = '') {
  // Check if fileContent is a Buffer (for PDFs)
  const isBuffer = Buffer.isBuffer(fileContent);
  const buffer = isBuffer ? fileContent : null;
  const textContent = isBuffer ? null : fileContent;
  
  // Check if it's a PDF
  const isPdf = isPdfFile(fileName, buffer);
  
  let prompt = `Provide a quick study summary of the topics in the following file with some explanation and graphs relating to the topic. Make sure all the graph labels are visible, do not overlap, and the figure text do not overlap. Generate a html code based on the LaTex format here - \\documentclass[11pt]{article} \\usepackage[utf8]{inputenc} \\usepackage[english]{babel} \\usepackage{hyperref} \\usepackage{a4wide} % paper format and margins \\pagestyle{empty} % turn off page numbering % title and author of the document \\title{Title of this Report} % \\date{} % the date of the document % end of definitions; start of text \\begin{document} \\maketitle % creates a header with title, author and date \\thispagestyle{empty} % turn off page numbering for this page % header with corresponding title; variants: \\subsection, \\subsubsection \\section*{Introduction} % add relevant content \\newpage \\section*{Sources} Provide a list of all sources used. \\begin{itemize} \\item C. Aggarwal, An Introduction to Recommender Systems, Springer, 2016 \\item \\url{http://www.youronlinechoices.com/nl/interest-based-advertising} \\end{itemize} \\end{document}

File name: ${fileName}
${additionalTopics ? `Additional topics to include: ${additionalTopics}\n` : ''}
${isPdf ? `Analyze the PDF document provided and create a comprehensive study guide based on its content.\n` : ''}

CRITICAL: Output ONLY the complete, raw HTML code starting with <!DOCTYPE html>. Do NOT wrap it in markdown code blocks (no \`\`\`html). Do NOT include any explanations, comments, or placeholders before or after the HTML. The response should be the complete, self-contained HTML document that can be saved directly to a .html file and opened in a browser.`;

  // Prepare document option for PDFs
  let documentOption = null;
  if (isPdf && buffer) {
    const base64Data = bufferToBase64(buffer);
    documentOption = {
      type: 'base64',
      data: base64Data,
      mediaType: 'application/pdf'
    };
  }

  return await callClaude(prompt, [], {
    systemPrompt: '', // No system prompt
    databaseContext,
    maxTokens: 20000,
    temperature: 1,
    model: 'claude-haiku-4-5-20251001',
    document: documentOption
  });
}

/**
 * Generate extra practice questions from file content
 * @param {string|Buffer} fileContent - The content of the file to analyze (string for text, Buffer for binary)
 * @param {string} fileName - Name of the file
 * @param {string} additionalTopics - Optional additional topics to include
 * @param {string} databaseContext - Optional database context
 * @returns {Promise<string>} - HTML formatted practice questions with solutions
 */
export async function generateExtraPractice(fileContent, fileName, additionalTopics = '', databaseContext = '') {
  // Check if fileContent is a Buffer (for PDFs)
  const isBuffer = Buffer.isBuffer(fileContent);
  const buffer = isBuffer ? fileContent : null;
  const textContent = isBuffer ? null : fileContent;
  
  // Check if it's a PDF
  const isPdf = isPdfFile(fileName, buffer);
  
  let prompt = `Provide extra practice questions relating to the topics in the following file with additional pages with the solutions to the problems. Make sure all the graph labels are visible, do not overlap, and the figure text do not overlap. Do not generate learning objectives and have all the questions together than bellow the questions all the solutions together. Make the solution clear but also compact, and add further reading links. Generate a html code based on the LaTex format here - \\documentclass[11pt]{article} \\usepackage[utf8]{inputenc} encoding' \\usepackage[english]{babel} \\usepackage{hyperref} \\usepackage{a4wide} % paper format and margins \\pagestyle{empty} % turn off page numbering % title and author of the document \\title{Title of this Report} % \\date{} % the date of the document % end of definitions; start of text \\begin{document} \\maketitle % creates a header with title, author and date \\thispagestyle{empty} % turn off page numbering for this page % header with corresponding title; variants: \\subsection, \\subsubsection \\section*{Introduction} % add relevant content \\newpage \\section*{Sources} Provide a list of all sources used. \\begin{itemize} \\item C. Aggarwal, An Introduction to Recommender Systems, Springer, 2016 \\item \\url{http://www.youronlinechoices.com/nl/interest-based-advertising} \\end{itemize} \\end{document}

File name: ${fileName}
${additionalTopics ? `Additional topics to include: ${additionalTopics}\n` : ''}
${isPdf ? `Analyze the PDF document provided and create practice questions based on its content.\n` : ''}

CRITICAL: Output ONLY the complete, raw HTML code starting with <!DOCTYPE html>. Do NOT wrap it in markdown code blocks (no \`\`\`html). Do NOT include any explanations, comments, or placeholders before or after the HTML. The response should be the complete, self-contained HTML document that can be saved directly to a .html file and opened in a browser.`;

  // Prepare document option for PDFs
  let documentOption = null;
  if (isPdf && buffer) {
    const base64Data = bufferToBase64(buffer);
    documentOption = {
      type: 'base64',
      data: base64Data,
      mediaType: 'application/pdf'
    };
  }

  return await callClaude(prompt, [], {
    systemPrompt: '', // No system prompt
    databaseContext,
    maxTokens: 20000,
    temperature: 1,
    model: 'claude-haiku-4-5-20251001',
    document: documentOption
  });
}

/**
 * Generate study plan from file content and deadlines
 * @param {string|Buffer} fileContent - The content of the file to analyze (string for text, Buffer for binary)
 * @param {string} fileName - Name of the file
 * @param {string} startDate - Start date for the study plan (yyyy/mm/dd format)
 * @param {string} dueDate - Due date for the assignment (yyyy/mm/dd format)
 * @param {string} databaseContext - Optional database context
 * @returns {Promise<string>} - HTML formatted study plan
 */
export async function generateStudyPlan(fileContent, fileName, startDate, dueDate, databaseContext = '') {
  // Check if fileContent is a Buffer (for PDFs)
  const isBuffer = Buffer.isBuffer(fileContent);
  const buffer = isBuffer ? fileContent : null;
  const textContent = isBuffer ? null : fileContent;
  
  // Check if it's a PDF
  const isPdf = isPdfFile(fileName, buffer);
  
  let prompt = `Provide provide a study plan of what and when to review relevant topics, and completion of the problems based on the assignment deadline. Make sure all the graph labels are visible, do not overlap, and the figure text do not overlap. Generate a html code based on the LaTex format here - \\documentclass[11pt]{article} \\usepackage[utf8]{inputenc} encoding' \\usepackage[english]{babel} \\usepackage{hyperref} \\usepackage{a4wide} % paper format and margins \\pagestyle{empty} % turn off page numbering % title and author of the document \\title{Title of this Report} % \\date{} % the date of the document % end of definitions; start of text \\begin{document} \\maketitle % creates a header with title, author and date \\thispagestyle{empty} % turn off page numbering for this page % header with corresponding title; variants: \\subsection, \\subsubsection \\section*{Introduction} % add relevant content \\newpage \\section*{Sources} Provide a list of all sources used. \\begin{itemize} \\item C. Aggarwal, An Introduction to Recommender Systems, Springer, 2016 \\item \\url{http://www.youronlinechoices.com/nl/interest-based-advertising} \\end{itemize} \\end{document}

File name: ${fileName}
Start Date: ${startDate}
Due Date: ${dueDate}
${isPdf ? `Analyze the PDF document provided and create a study plan based on its content.\n` : ''}

CRITICAL: Output ONLY the complete, raw HTML code starting with <!DOCTYPE html>. Do NOT wrap it in markdown code blocks (no \`\`\`html). Do NOT include any explanations, comments, or placeholders before or after the HTML. The response should be the complete, self-contained HTML document that can be saved directly to a .html file and opened in a browser.`;

  // Prepare document option for PDFs
  let documentOption = null;
  if (isPdf && buffer) {
    const base64Data = bufferToBase64(buffer);
    documentOption = {
      type: 'base64',
      data: base64Data,
      mediaType: 'application/pdf'
    };
  }

  return await callClaude(prompt, [], {
    systemPrompt: '', // No system prompt
    databaseContext,
    maxTokens: 20000,
    temperature: 1,
    model: 'claude-haiku-4-5-20251001',
    document: documentOption
  });
}

/**
 * Mock Claude responses for development
 */
function getMockClaudeResponse(prompt, context, databaseContext = '') {
  const lowerPrompt = prompt.toLowerCase();
  
  // If database context is provided, use it to generate a better response
  const hasContext = databaseContext && databaseContext.trim().length > 0;
  
  // Check if asking about assignments
  if ((lowerPrompt.includes('assignment') || lowerPrompt.includes('due') || lowerPrompt.includes('deadline')) && hasContext) {
    // Try to extract assignment info from context
    const assignmentMatch = databaseContext.match(/Upcoming Assignments \((\d+)\):([\s\S]*?)(?:\n\n|$)/);
    if (assignmentMatch && parseInt(assignmentMatch[1]) > 0) {
      const assignments = assignmentMatch[2].trim();
      return `Based on your calendar, here are your upcoming assignments:\n\n${assignments}\n\nWould you like me to help you plan time to work on any of these?`;
    }
    return `I don't see any assignments due in the next 30 days. Would you like me to help you create a new assignment or check a different time period?`;
  }
  
  // Check if asking about events/calendar
  if ((lowerPrompt.includes('event') || lowerPrompt.includes('schedule') || lowerPrompt.includes('calendar') || lowerPrompt.includes('today') || lowerPrompt.includes('this week')) && hasContext) {
    // Try to extract event info from context
    const eventsMatch = databaseContext.match(/Personal Events \((\d+)\):([\s\S]*?)(?:\n\n|$)/);
    const groupEventsMatch = databaseContext.match(/Group Events \((\d+)\):([\s\S]*?)(?:\n\n|$)/);
    
    const personalCount = eventsMatch ? parseInt(eventsMatch[1]) : 0;
    const groupCount = groupEventsMatch ? parseInt(groupEventsMatch[1]) : 0;
    
    if (personalCount > 0 || groupCount > 0) {
      let response = 'Here\'s what I found in your calendar:\n\n';
      if (personalCount > 0) {
        response += `Personal Events:\n${eventsMatch[2].trim()}\n\n`;
      }
      if (groupCount > 0) {
        response += `Group Events:\n${groupEventsMatch[2].trim()}\n\n`;
      }
      response += 'Would you like me to help you schedule something or answer questions about these events?';
      return response;
    }
    return `I don't see any events scheduled in the next 30 days. Would you like me to help you create a new event?`;
  }

  // Check for specific patterns
  if (lowerPrompt.includes('summary') || lowerPrompt.includes('summarize')) {
    return `📝 **Chat Summary**

Based on the recent conversation:
- The group discussed upcoming assignments and deadlines
- Several tasks were assigned to different members
- Next meeting scheduled for next week

Key action items:
- Review the project proposal by Friday
- Complete research phase by next Monday
- Schedule follow-up meeting`;
  }

  if (lowerPrompt.includes('deadline') || lowerPrompt.includes('due date')) {
    return `I found the following deadlines mentioned:
- Project proposal due: December 15, 2024
- Research phase due: December 20, 2024
- Final presentation: January 5, 2025

Would you like me to add these to the group calendar?`;
  }

  if (lowerPrompt.includes('who') && (lowerPrompt.includes('signed') || lowerPrompt.includes('assigned'))) {
    return `Based on the chat history, here's who signed up for tasks:
- Alice: Research and data collection
- Bob: Presentation slides
- You: Final report writing

Would you like me to create assignments for these?`;
  }

  // Default helpful response
  const contextNote = hasContext ? '\n\n[I have access to your calendar and assignment data]' : '';
  return `I'm here to help! I can:
- Summarize chat conversations
- Detect deadlines and add them to calendars
- Answer questions about the group
- Help with planning and scheduling
- Answer questions about your assignments and events

What would you like me to do?${contextNote}`;
}

