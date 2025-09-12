/**
 * Mock response configuration for testing AI chat functionality
 * This allows testing without incurring LLM costs during development
 */

import type { CustomUIMessage } from '@/types/message-metadata';

export interface ToolCallArgs {
  d2Code?: string;
  [key: string]: unknown;
}

export interface ToolCallResult {
  success: boolean;
  [key: string]: unknown;
}

export interface MockResponse {
  id: string;
  prompt: string;
  response: string;
  toolCalls?: Array<{
    toolName: string;
    args: ToolCallArgs;
    result?: ToolCallResult;
  }>;
  delayMs?: number;
}

/**
 * Mock responses configuration
 * Add new mock responses here for different test scenarios
 */
export const MOCK_RESPONSES: MockResponse[] = [
  {
    id: "create-simple-diagram",
    prompt: "create a simple flowchart",
    response: `I'll create a simple flowchart for you using D2.

\`\`\`d2
# Simple Process Flowchart
Start: {
  shape: oval
  style.fill: "#e1f5fe"
}

Process: {
  shape: rectangle
  style.fill: "#f3e5f5"
}

Decision: {
  shape: diamond
  style.fill: "#fff3e0"
}

End: {
  shape: oval
  style.fill: "#e8f5e8"
}

Start -> Process: "Begin"
Process -> Decision: "Evaluate"
Decision -> End: "Yes" {
  style.stroke: "#4caf50"
}
Decision -> Process: "No" {
  style.stroke: "#f44336"
}
\`\`\`

This flowchart shows a basic process with a decision point and feedback loop.`,
    delayMs: 100
  },
  {
    id: "create-architecture-diagram",
    prompt: "create a system architecture diagram",
    response: `I'll create a system architecture diagram showing a typical web application setup.

\`\`\`d2
# API Database Query Flow
title: {
  label: |md
    # User API Database Query Flow
    *Simple three-tier architecture interaction*
  |
  near: top-center
  style.fill: "#F9FBE7"
  style.stroke: "#666666"
}

# Define main components
user: User {
  shape: person
  style.fill: "#E3F2FD"        # User-facing: light blue
  style.stroke: "#666666"
}

api: REST API {
  shape: hexagon
  style.fill: "#E8F5E8"        # API service: light green
  style.stroke: "#666666"
}

database: Database {
  shape: cylinder
  style.fill: "#E0F7FA"        # Storage: light cyan
  style.stroke: "#666666"
}

# Define the flow
user -> api: "HTTP Request\n(GET /users/123)"
api -> database: "SQL Query\n(SELECT * FROM users WHERE id = 123)"
database -> api: "Query Results\n(User data)"
api -> user: "HTTP Response\n(JSON payload)"

# Set layout direction for better flow visualization
direction: right
\`\`\`

This architecture shows the flow from frontend through API gateway to backend services, with database and caching layers.`,

    delayMs: 100
  },
  {
    id: "modify-existing-diagram",
    prompt: "add a load balancer",
    response: `I'll add a load balancer to the existing architecture to improve scalability and reliability.

\`\`\`d2
# Simple x to y connection diagram
title: {
  label: |md
    # Basic Connection Diagram
    *Simple directional relationship*
  |
  near: top-center
  style.fill: "#F9FBE7"
  style.stroke: "#666666"
}

# Define container c with nodes inside
c: Container C {
  style.fill: "#F3E5F5" # Container: light purple
  style.stroke: "#666666"

  # Define the nodes inside container
  x: Node X {
    shape: rectangle
    style.fill: "#E3F2FD" # Source: light blue
    style.stroke: "#666666"
  }

  a: Node A {
    shape: rectangle
    style.fill: "#E8F5E8" # Target: light green
    style.stroke: "#666666"
  }

  # Connection inside container
  x -> a: "Direct Connection"
}

# Define external node y
y: Node Y {
  shape: rectangle
  style.fill: "#FFE0B2" # External node: light orange
  style.stroke: "#666666"
}

# Create connection from external node to container
y -> c: "External Connection"

# Set layout direction
direction: right
\`\`\`

I've added a load balancer between the frontend and API gateway to distribute incoming requests and improve system reliability.`,
    delayMs: 100
  },
  {
    id: "general-question",
    prompt: "what is d2",
    response: `D2 is a modern diagram scripting language that turns text into diagrams. Here are its key features:

## What is D2?

**D2 (Declarative Diagramming)** is a domain-specific language created by Terrastruct for creating diagrams through code. It's designed to be:

- **Human-readable**: Easy to write and understand
- **Version-controllable**: Works well with Git and code reviews  
- **Flexible**: Supports many diagram types (flowcharts, architecture, ERDs, etc.)
- **Styleable**: Rich styling and theming capabilities

## Key Benefits:

1. **Code-based**: Diagrams are defined in text files, making them easy to version and collaborate on
2. **Fast**: Quick to create and modify compared to drag-and-drop tools
3. **Consistent**: Automatic layout ensures professional-looking results
4. **Integrable**: Can be embedded in documentation, websites, and CI/CD pipelines

## Example D2 Code:
\`\`\`d2
users -> api: "HTTP requests"
api -> database: "SQL queries"
database -> api: "Results"
api -> users: "JSON response"
\`\`\`

This creates a simple flow diagram showing the interaction between users, API, and database.

D2 is particularly popular among developers and technical teams who prefer infrastructure-as-code approaches to documentation and diagramming.`,
    delayMs: 200
  },
  {
    id: "default",
    prompt: "",
    response: `I'm here to help you create and modify diagrams using D2! I can:

- Create new diagrams (flowcharts, architecture diagrams, ERDs, etc.)
- Modify existing diagrams by adding, removing, or updating elements
- Explain D2 syntax and features
- Help with styling and layout

What kind of diagram would you like to create or modify?`,
    delayMs: 150
  }
];

/**
 * Find the best matching mock response for a given prompt
 */
export function findMockResponse(prompt: string): MockResponse {
  const normalizedPrompt = prompt.toLowerCase().trim();
  
  console.log("=== Mock Response Matching ===");
  console.log("Input prompt:", prompt);
  console.log("Normalized prompt:", normalizedPrompt);
  
  // Try to find matches using keywords
  for (const mockResponse of MOCK_RESPONSES) {
    const mockPrompt = mockResponse.prompt.toLowerCase();
    console.log(`Checking against: "${mockResponse.prompt}" (${mockResponse.id})`);
    
    // Skip empty prompts (like default)
    if (mockPrompt === "") {
      continue;
    }
    
    // Split mock prompt into keywords and check if any match
    const keywords = mockPrompt.split(' ').filter(word => word.length > 2);
    const hasMatch = keywords.some(keyword => normalizedPrompt.includes(keyword));
    
    if (hasMatch) {
      console.log(`✓ Match found: ${mockResponse.id} (matched keywords: ${keywords.filter(k => normalizedPrompt.includes(k)).join(', ')})`);
      return mockResponse;
    }
  }
  
  console.log("No match found, using default response");
  // Return default response if no match found
  return MOCK_RESPONSES.find(r => r.id === "default") || MOCK_RESPONSES[0];
}

/**
 * Extract the last user message from the messages array
 */
export function extractUserPrompt(messages: CustomUIMessage[]): string {
  console.log("=== Extracting User Prompt ===");
  console.log("Messages array length:", messages.length);
  console.log("Messages structure:", JSON.stringify(messages, null, 2));
  
  // Find the last user message
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    console.log(`Message ${i}:`, { 
      role: message.role, 
      parts: message.parts,
      partsLength: message.parts?.length 
    });
    
    if (message.role === 'user') {
      // Extract text from parts array (AI SDK UIMessage format)
      let content = '';
      
      if (message.parts && Array.isArray(message.parts)) {
        // Filter for text parts and extract text content
        const textParts = message.parts.filter((part): part is { type: 'text'; text: string } => 
          part.type === 'text' && 'text' in part
        );
        content = textParts.map(part => part.text).join(' ');
      }
      
      console.log("Extracted content:", content);
      return content || '';
    }
  }
  
  console.log("No user message found");
  return '';
}
