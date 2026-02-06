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
title: {
  label: |md
    # Simple Process Flowchart
    *Basic workflow with decision point*
  |
  near: top-center
  style.fill: "#F9FBE7"
}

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
title: {
  label: |md
    # System Architecture Diagram
    *Web application infrastructure*
  |
  near: top-center
  style.fill: "#E3F2FD"
}

StartNew: {
  shape: rectangle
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

StartNew -> Process: "Begin"
Process -> Decision: "Evaluate"
Decision -> End: "Yes" {
  style.stroke: "#4caf50"
}
Decision -> Process: "No" {
  style.stroke: "#f44336"
}
\`\`\`

This architecture shows the flow from frontend through API gateway to backend services, with database and caching layers.`,

    delayMs: 100
  },
  {
    id: "create-aws-lb-ec2",
    prompt: "create aws-lb-ec2",
    response: `I'll create an AWS web application architecture diagram showing CloudFront CDN distribution through Application Load Balancer to EC2 instances with RDS database.

\`\`\`d2
title: {
  label: |md
    # AWS Web Application Architecture
    *CloudFront CDN → ALB → EC2 → RDS*
  |
  near: top-center
  style.fill: "#F9FBE7"
  style.stroke: "#666666"
}

# User
user: User {
  shape: person
  style.fill: "#E3F2FD"
  style.stroke: "#666666"
}

# AWS Cloud boundary
aws_cloud: AWS Cloud {
  style.fill: "#FFF3E0"
  style.stroke: "#FF9900"
  style.stroke-width: 2
  
  # CloudFront CDN
  cloudfront: Amazon CloudFront {
    shape: cloud
    style.fill: "#FFEBEE"
    style.stroke: "#666666"
  }
  
  # VPC boundary
  vpc: VPC {
    style.fill: "#E8F5E8"
    style.stroke: "#666666"
    style.stroke-width: 2
    
    # Application Load Balancer
    alb: Application Load Balancer {
      shape: hexagon
      style.fill: "#F3E5F5"
      style.stroke: "#666666"
    }
    
    # EC2 Instances
    ec2_group: EC2 Auto Scaling Group {
      style.fill: "#E3F2FD"
      style.stroke: "#666666"
      
      ec2_1: EC2 Instance 1 {
        shape: rectangle
        style.fill: "#BBDEFB"
        style.stroke: "#666666"
      }
      
      ec2_2: EC2 Instance 2 {
        shape: rectangle
        style.fill: "#BBDEFB"
        style.stroke: "#666666"
      }
      
      ec2_3: EC2 Instance 3 {
        shape: rectangle
        style.fill: "#BBDEFB"
        style.stroke: "#666666"
      }
    }
    
    # RDS Database
    rds: Amazon RDS PostgreSQL {
      shape: cylinder
      style.fill: "#E0F7FA"
      style.stroke: "#666666"
    }
  }
}

# Connections
user -> aws_cloud.cloudfront: "HTTPS Request"
aws_cloud.cloudfront -> aws_cloud.vpc.alb: "Route to Origin"
aws_cloud.vpc.alb -> aws_cloud.vpc.ec2_group.ec2_1: "Distribute Traffic"
aws_cloud.vpc.alb -> aws_cloud.vpc.ec2_group.ec2_2: "Distribute Traffic"
aws_cloud.vpc.alb -> aws_cloud.vpc.ec2_group.ec2_3: "Distribute Traffic"
aws_cloud.vpc.ec2_group.ec2_1 -> aws_cloud.vpc.rds: "Read/Write Data"
aws_cloud.vpc.ec2_group.ec2_2 -> aws_cloud.vpc.rds: "Read/Write Data"
aws_cloud.vpc.ec2_group.ec2_3 -> aws_cloud.vpc.rds: "Read/Write Data"

# Set layout direction
direction: down
\`\`\`

This AWS architecture diagram shows a highly available web application setup with CloudFront for content delivery, an Application Load Balancer distributing traffic across multiple EC2 instances in an Auto Scaling Group, and an RDS PostgreSQL database for data persistence.`,
    delayMs: 100
  },
  {
    id: "modify-existing-diagram",
    prompt: "add a load balancer",
    response: `I'll add a load balancer to the existing architecture to improve scalability and reliability.

\`\`\`d2
title: {
  label: |md
    # **Enhanced** Architecture with Load Balancer
    *Improved scalability and reliability*
  |
  near: top-center
  style.fill: "#E8F5E9"
}

StartNew: {
  shape: rectangle
  style.fill: "#e1f5fe"
}

Process: {
  shape: hexagon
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

StartNew -> Process: "Begin2"
Process -> Decision: "Evaluate2"
Decision -> End: "Yes" {
  style.stroke: "#4caf50"
}
Decision -> Process: "No" {
  style.stroke: "#f44336"
}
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
  // Auto-fix testing scenario
  {
    id: "test-invalid-d2",
    prompt: "test invalid d2",
    response: `I'll create a diagram for you, but this will have intentional syntax errors for testing.

\`\`\`d2
title: {
  label: |md
    # Test Diagram with Errors
    *Intentional syntax errors for testing*
  |
  near: top-center
}

Start {
  shape: oval
  style.fill: "#e1f5fe"

Process: {
  shape: rectangle
  style.fill: "#f3e5f5"
  # Missing closing brace above

Decision {  # Missing colon here
  shape: diamond
  style.fill: "#fff3e0"
}

End: {
  shape: oval
  style.fill: "#e8f5e8"
}

Start -> Process: "Begin"
Process -> Decision: "Evaluate"
Decision -> End: "Yes"
Decision -> Process: "No"
\`\`\`

This diagram has intentional syntax errors for testing auto-fix functionality.`,
    delayMs: 100
  },
  {
    id: "autofix-d2", 
    prompt: "[AUTO_ERROR_FIX]",
    response: `I'll fix the syntax errors in the D2 code.

\`\`\`d2
title: {
  label: |md
    # Fixed Diagram
    *All syntax errors corrected*
  |
  near: top-center
  style.fill: "#C8E6C9"
}

Start: {
  shape: oval2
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
Decision -> End: "Yes"
Decision -> Process: "No"
\`\`\`

I've fixed the syntax errors:
- Added missing closing brace for the Start element
- Added missing colon after Decision
- Ensured proper D2 syntax throughout`,
    delayMs: 100
  },
  {
    id: "test-sequence-diagram",
    prompt: "test sequence diagram",
    response: `I'll create a sequence diagram for you using D2.

\`\`\`d2
title: {
  label: |md
    # User Authentication Sequence
    *Communication flow between users*
  |
  near: top-center
  style.fill: "#FFF9C4"
}

shape: sequence_diagram

Alice -> Bob: "Hello Bob, how are you?"
Bob --> Alice: "Great!"
Alice -> Bob: "Can you help me with this?"
Bob -> Charlie: "Can you help Alice?"
Charlie --> Bob: "Sure!"
Bob --> Alice: "Charlie will help you"
\`\`\`

This sequence diagram shows the interaction flow between Alice, Bob, and Charlie during a help request scenario.`,
    delayMs: 100
  },
  {
    id: "ask-clarifying-questions",
    prompt: "test ask questions",
    response: `I'd be happy to create a flowchart diagram for you! However, I need some specific details to create an accurate and useful flowchart.

Could you please provide more information about:

1. **What process or workflow** should the flowchart represent? (e.g., user registration, order processing, troubleshooting steps, decision-making process)

2. **What are the main steps or stages** in this process?

3. **Are there any decision points** where the process branches based on certain conditions?

4. **What should be the starting and ending points** of the flowchart?

5. **Any specific styling preferences** or requirements for the diagram?

Once you provide these details, I'll create a comprehensive flowchart that accurately represents your process!`,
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
 * Context for tracking the mock conversation state
 */
interface MockConversationContext {
  lastMockId?: string;
  lastUserPrompt?: string;
  isAutoFixRequest?: boolean;
}

// In-memory context storage (resets on service restart)
let mockContext: MockConversationContext = {};

/**
 * Auto-fix mapping: maps original invalid mock IDs to their fix mock IDs
 */
const AUTO_FIX_MAPPINGS: Record<string, string> = {
  "test-invalid-d2": "autofix-d2"
};

/**
 * Find the best matching mock response for a given prompt
 */
export function findMockResponse(prompt: string): MockResponse {
  const normalizedPrompt = prompt.toLowerCase().trim();
  
  console.log("=== Mock Response Matching ===");
  console.log("Input prompt:", prompt);
  console.log("Normalized prompt:", normalizedPrompt);
  console.log("Current context:", mockContext);
  
  // Check if this is an auto-fix request
  const isAutoFixRequest = prompt.startsWith('[AUTO_ERROR_FIX]');
  
  if (isAutoFixRequest) {
    console.log("🔧 Auto-fix request detected");
    
    // Find the corresponding fix mock based on the last invalid mock used
    if (mockContext.lastMockId && AUTO_FIX_MAPPINGS[mockContext.lastMockId]) {
      const fixMockId = AUTO_FIX_MAPPINGS[mockContext.lastMockId];
      const fixMock = MOCK_RESPONSES.find(r => r.id === fixMockId);
      
      if (fixMock) {
        console.log(`✓ Auto-fix mapping found: ${mockContext.lastMockId} -> ${fixMockId}`);
        
        // Update context
        mockContext = {
          lastMockId: fixMockId,
          lastUserPrompt: prompt,
          isAutoFixRequest: true
        };
        
        return fixMock;
      }
    }
    
    console.log("⚠️ No auto-fix mapping found, using generic auto-fix response");
    // Return a generic auto-fix response if no mapping found
    const genericFix = MOCK_RESPONSES.find(r => r.id === "autofix-d2");
    if (genericFix) {
      mockContext = {
        lastMockId: genericFix.id,
        lastUserPrompt: prompt,
        isAutoFixRequest: true
      };
      return genericFix;
    }
  }
  
  // Regular prompt matching - try exact match first, then keyword matching
  let bestMatch: MockResponse | null = null;
  let bestScore = 0;
  
  for (const mockResponse of MOCK_RESPONSES) {
    const mockPrompt = mockResponse.prompt.toLowerCase();
    console.log(`Checking against: "${mockResponse.prompt}" (${mockResponse.id})`);
    
    // Skip empty prompts (like default) and auto-fix prompts when not in auto-fix mode
    if (mockPrompt === "" || mockPrompt.startsWith('[auto_error_fix]')) {
      continue;
    }
    
    // Check for exact match first (highest priority)
    if (mockPrompt === normalizedPrompt) {
      console.log(`✓ Exact match found: ${mockResponse.id}`);
      bestMatch = mockResponse;
      bestScore = 100;
      break; // Exact match wins, stop searching
    }
    
    // Check for high-confidence substring match
    if (normalizedPrompt.includes(mockPrompt) || mockPrompt.includes(normalizedPrompt)) {
      console.log(`✓ Substring match found: ${mockResponse.id}`);
      if (bestScore < 90) {
        bestMatch = mockResponse;
        bestScore = 90;
      }
      continue;
    }
    
    // Keyword matching with scoring
    const keywords = mockPrompt.split(' ').filter(word => word.length > 2);
    const matchedKeywords = keywords.filter(keyword => normalizedPrompt.includes(keyword));
    
    if (matchedKeywords.length > 0) {
      // Score based on percentage of keywords matched and keyword specificity
      const keywordScore = (matchedKeywords.length / keywords.length) * 50;
      
      // Bonus for longer, more specific keywords
      const specificityBonus = matchedKeywords.reduce((sum, keyword) => {
        return sum + Math.min(keyword.length * 2, 20);
      }, 0) / matchedKeywords.length;
      
      const totalScore = keywordScore + specificityBonus;
      
      console.log(`Keyword match: ${mockResponse.id} (score: ${totalScore.toFixed(1)}, keywords: ${matchedKeywords.join(', ')})`);
      
      if (totalScore > bestScore) {
        bestMatch = mockResponse;
        bestScore = totalScore;
      }
    }
  }
  
  if (bestMatch) {
    console.log(`✓ Best match selected: ${bestMatch.id} (score: ${bestScore.toFixed(1)})`);
    
    // Update context for potential auto-fix scenarios
    mockContext = {
      lastMockId: bestMatch.id,
      lastUserPrompt: prompt,
      isAutoFixRequest: false
    };
    
    return bestMatch;
  }
  
  console.log("No match found, using default response");
  
  // Update context even for default response
  const defaultResponse = MOCK_RESPONSES.find(r => r.id === "default") || MOCK_RESPONSES[0];
  mockContext = {
    lastMockId: defaultResponse.id,
    lastUserPrompt: prompt,
    isAutoFixRequest: false
  };
  
  return defaultResponse;
}

/**
 * Get current mock conversation context (for debugging)
 */
export function getMockContext(): MockConversationContext {
  return { ...mockContext };
}

/**
 * Reset mock conversation context
 */
export function resetMockContext(): void {
  mockContext = {};
  console.log("Mock context reset");
}

/**
 * Extract the last user message from the messages array
 */
export function extractUserPrompt(messages: CustomUIMessage[]): string {
  console.log("=== Extracting User Prompt ===");
  console.log("Messages array length:", messages.length);
  //console.log("Messages structure:", JSON.stringify(messages, null, 2));
  
  // Find the last user message
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    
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
