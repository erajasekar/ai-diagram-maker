/**
 * Mock response configuration for testing AI chat functionality
 * This allows testing without incurring LLM costs during development
 */

export interface MockResponse {
  id: string;
  prompt: string;
  response: string;
  toolCalls?: Array<{
    toolName: string;
    args: Record<string, any>;
    result?: any;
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
    toolCalls: [
      {
        toolName: "d2_oracle_set",
        args: {
          d2Code: `# Simple Process Flowchart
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
}`
        },
        result: { success: true }
      }
    ],
    delayMs: 300
  },
  {
    id: "create-architecture-diagram",
    prompt: "create a system architecture diagram",
    response: `I'll create a system architecture diagram showing a typical web application setup.

\`\`\`d2
# System Architecture Diagram
title: Web Application Architecture

# Frontend Layer
frontend: {
  label: "Frontend\n(React/Next.js)"
  shape: rectangle
  style.fill: "#e3f2fd"
  style.stroke: "#1976d2"
}

# API Gateway
api_gateway: {
  label: "API Gateway"
  shape: rectangle
  style.fill: "#f3e5f5"
  style.stroke: "#7b1fa2"
}

# Backend Services
backend: {
  label: "Backend API\n(Node.js)"
  shape: rectangle
  style.fill: "#e8f5e8"
  style.stroke: "#388e3c"
}

# Database
database: {
  label: "Database\n(PostgreSQL)"
  shape: cylinder
  style.fill: "#fff3e0"
  style.stroke: "#f57c00"
}

# Cache
cache: {
  label: "Redis Cache"
  shape: rectangle
  style.fill: "#fce4ec"
  style.stroke: "#c2185b"
}

# Connections
frontend -> api_gateway: "HTTPS Requests"
api_gateway -> backend: "Route Requests"
backend -> database: "SQL Queries"
backend -> cache: "Cache Operations"
cache -> backend: "Cached Data"
\`\`\`

This architecture shows the flow from frontend through API gateway to backend services, with database and caching layers.`,
    toolCalls: [
      {
        toolName: "d2_oracle_set",
        args: {
          d2Code: `# System Architecture Diagram
title: Web Application Architecture

# Frontend Layer
frontend: {
  label: "Frontend\\n(React/Next.js)"
  shape: rectangle
  style.fill: "#e3f2fd"
  style.stroke: "#1976d2"
}

# API Gateway
api_gateway: {
  label: "API Gateway"
  shape: rectangle
  style.fill: "#f3e5f5"
  style.stroke: "#7b1fa2"
}

# Backend Services
backend: {
  label: "Backend API\\n(Node.js)"
  shape: rectangle
  style.fill: "#e8f5e8"
  style.stroke: "#388e3c"
}

# Database
database: {
  label: "Database\\n(PostgreSQL)"
  shape: cylinder
  style.fill: "#fff3e0"
  style.stroke: "#f57c00"
}

# Cache
cache: {
  label: "Redis Cache"
  shape: rectangle
  style.fill: "#fce4ec"
  style.stroke: "#c2185b"
}

# Connections
frontend -> api_gateway: "HTTPS Requests"
api_gateway -> backend: "Route Requests"
backend -> database: "SQL Queries"
backend -> cache: "Cache Operations"
cache -> backend: "Cached Data"`
        },
        result: { success: true }
      }
    ],
    delayMs: 500
  },
  {
    id: "modify-existing-diagram",
    prompt: "add a load balancer",
    response: `I'll add a load balancer to the existing architecture to improve scalability and reliability.

\`\`\`d2
# System Architecture Diagram
title: Web Application Architecture with Load Balancer

# Frontend Layer
frontend: {
  label: "Frontend\n(React/Next.js)"
  shape: rectangle
  style.fill: "#e3f2fd"
  style.stroke: "#1976d2"
}

# Load Balancer (NEW)
load_balancer: {
  label: "Load Balancer\n(NGINX)"
  shape: rectangle
  style.fill: "#e1f5fe"
  style.stroke: "#0277bd"
}

# API Gateway
api_gateway: {
  label: "API Gateway"
  shape: rectangle
  style.fill: "#f3e5f5"
  style.stroke: "#7b1fa2"
}

# Backend Services
backend: {
  label: "Backend API\n(Node.js)"
  shape: rectangle
  style.fill: "#e8f5e8"
  style.stroke: "#388e3c"
}

# Database
database: {
  label: "Database\n(PostgreSQL)"
  shape: cylinder
  style.fill: "#fff3e0"
  style.stroke: "#f57c00"
}

# Cache
cache: {
  label: "Redis Cache"
  shape: rectangle
  style.fill: "#fce4ec"
  style.stroke: "#c2185b"
}

# Updated Connections
frontend -> load_balancer: "HTTPS Requests"
load_balancer -> api_gateway: "Balanced Requests"
api_gateway -> backend: "Route Requests"
backend -> database: "SQL Queries"
backend -> cache: "Cache Operations"
cache -> backend: "Cached Data"
\`\`\`

I've added a load balancer between the frontend and API gateway to distribute incoming requests and improve system reliability.`,
    toolCalls: [
      {
        toolName: "d2_oracle_set",
        args: {
          d2Code: `# System Architecture Diagram
title: Web Application Architecture with Load Balancer

# Frontend Layer
frontend: {
  label: "Frontend\\n(React/Next.js)"
  shape: rectangle
  style.fill: "#e3f2fd"
  style.stroke: "#1976d2"
}

# Load Balancer (NEW)
load_balancer: {
  label: "Load Balancer\\n(NGINX)"
  shape: rectangle
  style.fill: "#e1f5fe"
  style.stroke: "#0277bd"
}

# API Gateway
api_gateway: {
  label: "API Gateway"
  shape: rectangle
  style.fill: "#f3e5f5"
  style.stroke: "#7b1fa2"
}

# Backend Services
backend: {
  label: "Backend API\\n(Node.js)"
  shape: rectangle
  style.fill: "#e8f5e8"
  style.stroke: "#388e3c"
}

# Database
database: {
  label: "Database\\n(PostgreSQL)"
  shape: cylinder
  style.fill: "#fff3e0"
  style.stroke: "#f57c00"
}

# Cache
cache: {
  label: "Redis Cache"
  shape: rectangle
  style.fill: "#fce4ec"
  style.stroke: "#c2185b"
}

# Updated Connections
frontend -> load_balancer: "HTTPS Requests"
load_balancer -> api_gateway: "Balanced Requests"
api_gateway -> backend: "Route Requests"
backend -> database: "SQL Queries"
backend -> cache: "Cache Operations"
cache -> backend: "Cached Data"`
        },
        result: { success: true }
      }
    ],
    delayMs: 400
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
export function extractUserPrompt(messages: any[]): string {
  console.log("=== Extracting User Prompt ===");
  console.log("Messages array length:", messages.length);
  console.log("Messages structure:", JSON.stringify(messages, null, 2));
  
  // Find the last user message
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    console.log(`Message ${i}:`, { 
      role: message.role, 
      content: message.content, 
      parts: message.parts,
      type: typeof message.content 
    });
    
    if (message.role === 'user') {
      // Handle different content formats
      let content = '';
      
      // Check if message has 'parts' array (AI SDK format)
      if (message.parts && Array.isArray(message.parts)) {
        const textParts = message.parts.filter((part: any) => part.type === 'text');
        content = textParts.map((part: any) => part.text).join(' ');
      }
      // Check if content is a string
      else if (typeof message.content === 'string') {
        content = message.content;
      } 
      // Check if content is an array of parts
      else if (Array.isArray(message.content)) {
        const textParts = message.content.filter((part: any) => part.type === 'text');
        content = textParts.map((part: any) => part.text).join(' ');
      } 
      // Check if content is an object with text property
      else if (message.content && typeof message.content === 'object' && message.content.text) {
        content = message.content.text;
      }
      
      console.log("Extracted content:", content);
      return content || '';
    }
  }
  
  console.log("No user message found");
  return '';
}
