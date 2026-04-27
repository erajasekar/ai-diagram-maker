/**
 * Mock response configuration for testing AI chat functionality
 * This allows testing without incurring LLM costs during development
 */

import type { CustomUIMessage } from '@/types/message-metadata';
import { DEFAULT_THEME } from '@/config/color-themes';

// Use entity fill from theme for ERD and class diagram mocks
const ENTITY_FILL = DEFAULT_THEME.light.entityFill;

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
  /** Mock-only: stream `start` + tool parts only (no text-start/delta/end). Use when the tool UI replaces assistant markdown. */
  omitAssistantMarkdown?: boolean;
}

/** Payload for mock `clarification-question` → interactive ER clarifying UI */
const MOCK_ER_CLARIFICATION_TOOL_ARGS: ToolCallArgs = {
  assessment:
    "The user has requested an ER diagram but provided no domain, entities, or relationships. Without knowing the subject matter, I cannot generate any meaningful diagram.",
  questions: [
    {
      question: "What domain or system is this ER diagram for?",
      why: "The domain determines which entities and relationships to model.",
      choices: [
        {
          id: "A",
          label: "E-Commerce",
          description: "Customers, Orders, Products, Payments, Cart, etc.",
        },
        {
          id: "B",
          label: "Hospital / Healthcare",
          description: "Patients, Doctors, Appointments, Prescriptions, etc.",
        },
        {
          id: "C",
          label: "School / University",
          description: "Students, Courses, Instructors, Enrollments, Grades, etc.",
        },
        {
          id: "D",
          label: "Custom — I'll describe it",
          description: "I will provide my own entities and relationships",
          freeText: true,
        },
      ],
    },
    {
      question: "How detailed should the diagram be?",
      why: "This determines how many entities and attributes to include.",
      choices: [
        {
          id: "A",
          label: "Overview (4-6 entities)",
          description: "Key entities and relationships only, no detailed attributes",
        },
        {
          id: "B",
          label: "Standard (7-12 entities)",
          description: "Main entities with primary keys and key attributes",
        },
        {
          id: "C",
          label: "Detailed (13+ entities)",
          description: "Full schema with all attributes, FK references, and constraints",
        },
      ],
    },
    {
      question: "What notation style do you prefer?",
      why: "This affects how relationships and cardinality are shown on the diagram.",
      choices: [
        {
          id: "A",
          label: "Crow's Foot",
          description:
            "Uses crow's foot arrowheads for one/many cardinality (standard ERD)",
        },
        {
          id: "B",
          label: "UML Class Style",
          description: "Uses UML-style boxes with attributes listed inside each entity",
        },
      ],
    },
  ],
};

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
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

Start: {
  shape: oval
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
}

Process: {
  shape: rectangle
  style.fill: "#E3F2FD"
  style.stroke: "#1976D2"
}

Decision: {
  shape: diamond
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
}

End: {
  shape: oval
  style.fill: "#E8F5E9"
  style.stroke: "#388E3C"
}

Start -> Process: "Begin" {
  style.stroke: "#546E7A"
}
Process -> Decision: "Evaluate" {
  style.stroke: "#546E7A"
}
Decision -> End: "Yes" {
  style.stroke: "#388E3C"
}
Decision -> Process: "No" {
  style.stroke: "#C62828"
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
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

StartNew: {
  shape: rectangle
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
}

Process: {
  shape: rectangle
  style.fill: "#E3F2FD"
  style.stroke: "#1976D2"
}

Decision: {
  shape: diamond
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
}

End: {
  shape: oval
  style.fill: "#E8F5E9"
  style.stroke: "#388E3C"
}

StartNew -> Process: "Begin" {
  style.stroke: "#546E7A"
}
Process -> Decision: "Evaluate" {
  style.stroke: "#546E7A"
}
Decision -> End: "Yes" {
  style.stroke: "#388E3C"
}
Decision -> Process: "No" {
  style.stroke: "#C62828"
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
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

# User
user: User {
  shape: person
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
}

# AWS Cloud boundary
aws_cloud: AWS Cloud {
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
  style.stroke-width: 2
  
  # CloudFront CDN
  cloudfront: Amazon CloudFront {
    shape: rectangle
    style.fill: "#FCE4EC"
    style.stroke: "#C62828"
  }
  
  # VPC boundary
  vpc: VPC {
    style.fill: "#E3F2FD"
    style.stroke: "#1976D2"
    style.stroke-width: 2
    
    # Application Load Balancer
    alb: Application Load Balancer {
      shape: hexagon
      style.fill: "#E3F2FD"
      style.stroke: "#1976D2"
    }
    
    # EC2 Instances
    ec2_group: EC2 Auto Scaling Group {
      style.fill: "#E8EAF6"
      style.stroke: "#3949AB"
      
      ec2_1: EC2 Instance 1 {
        shape: rectangle
        style.fill: "#E8EAF6"
        style.stroke: "#3949AB"
      }
      
      ec2_2: EC2 Instance 2 {
        shape: rectangle
        style.fill: "#E8EAF6"
        style.stroke: "#3949AB"
      }
      
      ec2_3: EC2 Instance 3 {
        shape: rectangle
        style.fill: "#E8EAF6"
        style.stroke: "#3949AB"
      }
    }
    
    # RDS Database
    rds: Amazon RDS PostgreSQL {
      shape: cylinder
      style.fill: "#E8F5E9"
      style.stroke: "#388E3C"
    }
  }
}

# Connections
user -> aws_cloud.cloudfront: "HTTPS Request" {
  style.stroke: "#546E7A"
}
aws_cloud.cloudfront -> aws_cloud.vpc.alb: "Route to Origin" {
  style.stroke: "#546E7A"
}
aws_cloud.vpc.alb -> aws_cloud.vpc.ec2_group.ec2_1: "Distribute Traffic" {
  style.stroke: "#546E7A"
}
aws_cloud.vpc.alb -> aws_cloud.vpc.ec2_group.ec2_2: "Distribute Traffic" {
  style.stroke: "#546E7A"
}
aws_cloud.vpc.alb -> aws_cloud.vpc.ec2_group.ec2_3: "Distribute Traffic" {
  style.stroke: "#546E7A"
}
aws_cloud.vpc.ec2_group.ec2_1 -> aws_cloud.vpc.rds: "Read/Write Data" {
  style.stroke: "#388E3C"
}
aws_cloud.vpc.ec2_group.ec2_2 -> aws_cloud.vpc.rds: "Read/Write Data" {
  style.stroke: "#388E3C"
}
aws_cloud.vpc.ec2_group.ec2_3 -> aws_cloud.vpc.rds: "Read/Write Data" {
  style.stroke: "#388E3C"
}

# Set layout direction
direction: down
\`\`\`

This AWS architecture diagram shows a highly available web application setup with CloudFront for content delivery, an Application Load Balancer distributing traffic across multiple EC2 instances in an Auto Scaling Group, and an RDS PostgreSQL database for data persistence.`,
    delayMs: 100
  },
  {
    id: "create-gcp-lb-storage",
    prompt: "create gcp-lb-storage",
    response: `I'll create a Google Cloud Platform architecture diagram showing the user request flow through GCP services including Load Balancer, GCE VM, Cloud SQL, and Cloud Storage.

\`\`\`d2
title: {
  label: |md
    # Google Cloud Platform Architecture
    *User request flow through GCP services*
  |
  near: top-center
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

# External user
user: User {
  shape: person
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
}

# Google Cloud Load Balancer
load_balancer: Google Cloud Load Balancer {
  shape: rectangle
  style.fill: "#E3F2FD"
  style.stroke: "#1976D2"
}

# VPC Network container
vpc: VPC Network {
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
  
  # GCE VM Instance
  gce_instance: GCE VM Instance {
    shape: rectangle
    style.fill: "#E8EAF6"
    style.stroke: "#3949AB"
    
    application: Application {
      shape: rectangle
      style.fill: "#E3F2FD"
      style.stroke: "#1976D2"
    }
  }
}

# Cloud SQL Database
cloud_sql: Cloud SQL (PostgreSQL) {
  shape: cylinder
  style.fill: "#E8F5E9"
  style.stroke: "#388E3C"
}

# Google Cloud Storage
gcs: Google Cloud Storage {
  shape: cylinder
  style.fill: "#E8F5E9"
  style.stroke: "#388E3C"
}

# Traffic flow connections
user -> load_balancer: "1. HTTPS Request" {
  style.stroke: "#546E7A"
}
load_balancer -> vpc.gce_instance.application: "2. Route traffic" {
  style.stroke: "#546E7A"
}
vpc.gce_instance.application -> cloud_sql: "3. Database queries (PostgreSQL)" {
  style.stroke: "#388E3C"
}
vpc.gce_instance.application -> gcs: "4. File uploads" {
  style.stroke: "#388E3C"
}

# Set layout direction
direction: down
\`\`\`

This GCP architecture diagram shows a typical web application flow where user requests come through Google Cloud Load Balancer, route to a GCE VM instance running the application inside a VPC Network, which then connects to Cloud SQL for database operations and Google Cloud Storage for file management.`,
    delayMs: 100
  },
  {
    id: "create-azure-api-management",
    prompt: "create azure-api-management",
    response: `I'll create an Azure API Management architecture diagram showing the request flow through Azure services including API Management, Azure Function, Redis cache, SQL Database, and Azure Monitor.

\`\`\`d2
title: {
  label: |md
    # Azure API Management Architecture
    *Request flow through Azure services*
  |
  near: top-center
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

# Azure Subscription container
azure_subscription: Azure Subscription {
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
  style.stroke-width: 2
  
  # API Management
  apim: Azure API Management {
    shape: hexagon
    style.fill: "#E3F2FD"
    style.stroke: "#1976D2"
  }
  
  # Azure Function
  function: Azure Function {
    shape: rectangle
    style.fill: "#E8F5E9"
    style.stroke: "#388E3C"
  }
  
  # Azure Cache for Redis
  redis: Azure Cache for Redis {
    shape: cylinder
    style.fill: "#FCE4EC"
    style.stroke: "#C62828"
  }
  
  # Azure SQL Database
  sql_db: Azure SQL Database {
    shape: cylinder
    style.fill: "#E8F5E9"
    style.stroke: "#388E3C"
  }
  
  # Azure Monitor
  monitor: Azure Monitor {
    shape: rectangle
    style.fill: "#FFF8E1"
    style.stroke: "#F57F17"
  }
  
  # Connections within subscription
  apim -> function: "1. Trigger function" {
    style.stroke: "#546E7A"
  }
  function -> redis: "2. Read cached data" {
    style.stroke: "#C62828"
  }
  function -> sql_db: "3. Write data" {
    style.stroke: "#388E3C"
  }
  
  # Monitoring connections
  apim -> monitor: "Track API calls" {
    style.stroke: "#546E7A"
  }
  function -> monitor: "Track execution" {
    style.stroke: "#546E7A"
  }
  redis -> monitor: "Track cache operations" {
    style.stroke: "#546E7A"
  }
  sql_db -> monitor: "Track database operations" {
    style.stroke: "#546E7A"
  }
}

# External HTTP request
client: HTTP Client {
  shape: person
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
}

# Client to API Management
client -> azure_subscription.apim: "HTTP Request" {
  style.stroke: "#546E7A"
}

# Layout direction
direction: right
\`\`\`

This Azure architecture diagram shows an API Management setup where HTTP clients call Azure API Management, which triggers an Azure Function. The function reads from Azure Cache for Redis and writes to Azure SQL Database, while Azure Monitor tracks API calls, function execution, cache operations, and database operations.`,
    delayMs: 100
  },
  {
    id: "create-mobile-app-arch",
    prompt: "create mobile-app-arch",
    response: `I'll create a Mobile App Architecture diagram showing event-driven microservices with a message queue.

\`\`\`d2
title: {
  label: |md
    # Mobile App Architecture
    *Event-driven microservices with message queue*
  |
  near: top-center
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

# Define main components with contextual shapes and colors
mobile_app: Mobile App {
  shape: rectangle
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
  style.border-radius: 8
  style.shadow: true
}

api_gateway: API Gateway {
  shape: hexagon
  style.fill: "#E3F2FD"
  style.stroke: "#1976D2"
  style.shadow: true
}

user_service: User Service {
  shape: rectangle
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
  style.border-radius: 5
  style.shadow: true
}

notification_service: Notification Service {
  shape: rectangle
  style.fill: "#E3F2FD"
  style.stroke: "#1976D2"
  style.border-radius: 5
  style.shadow: true
}

message_queue: Message Queue\\n(RabbitMQ) {
  shape: queue
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
  style.shadow: true
}

push_notifications: Push Notifications {
  shape: cloud
  style.fill: "#FCE4EC"
  style.stroke: "#C62828"
  style.shadow: true
}

# Define connections with labels
mobile_app -> api_gateway: "HTTP/HTTPS Requests" {
  style.stroke: "#546E7A"
  style.stroke-width: 2
}

api_gateway -> user_service: "Forward User Requests" {
  style.stroke: "#3949AB"
  style.stroke-width: 2
}

api_gateway -> notification_service: "Forward Notification Requests" {
  style.stroke: "#1976D2"
  style.stroke-width: 2
}

user_service -> message_queue: "Publish Events" {
  style.stroke: "#F57F17"
  style.stroke-width: 2
  style.animated: true
}

message_queue -> notification_service: "Subscribe & Consume" {
  style.stroke: "#F57F17"
  style.stroke-width: 2
  style.animated: true
}

notification_service -> push_notifications: "Send Push Notifications" {
  style.stroke: "#C62828"
  style.stroke-width: 2
}

# Set layout direction
direction: right
\`\`\`

This mobile app architecture diagram shows an event-driven flow: the mobile app calls the API Gateway, which forwards requests to the User Service and Notification Service. The User Service publishes events to a RabbitMQ message queue, which the Notification Service consumes to send push notifications.`,
    delayMs: 100
  },
  {
    id: "create-aws-api-ecs",
    prompt: "create aws-api-ec2",
    response: `I'll create an AWS API Gateway to ECS architecture diagram showing a simplified request routing pattern with WAF, VPC Link, ALB, and ECS tasks.

\`\`\`d2
title: {
  label: |md
    # AWS API Gateway to ECS Architecture
    *Simplified request routing pattern*
  |
  near: top-center
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

# External actors
client: Client Applications {
  shape: person
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
}

# AWS Cloud boundary
aws: AWS Cloud {
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
  style.stroke-width: 3
  
  # API Gateway with WAF
  api_gateway: API Gateway + WAF {
    shape: hexagon
    style.fill: "#E3F2FD"
    style.stroke: "#1976D2"
  }
  
  # VPC boundary
  vpc: VPC {
    style.fill: "#E8EAF6"
    style.stroke: "#3949AB"
    style.stroke-width: 2
    
    # VPC Link
    vpc_link: VPC Link {
      shape: rectangle
      style.fill: "#FFF8E1"
      style.stroke: "#F57F17"
    }
    
    # Application Load Balancer
    alb: Application Load Balancer {
      shape: rectangle
      style.fill: "#E3F2FD"
      style.stroke: "#1976D2"
    }
    
    # ECS Cluster with tasks
    ecs: ECS Cluster {
      style.fill: "#E8F5E9"
      style.stroke: "#388E3C"
      
      tasks: ECS Tasks {
        shape: rectangle
        style.fill: "#E8F5E9"
        style.stroke: "#388E3C"
      }
    }
  }
  
  # Monitoring
  cloudwatch: CloudWatch Logs {
    shape: cylinder
    style.fill: "#E8F5E9"
    style.stroke: "#388E3C"
  }
}

# Main request flow - simplified to single path
client -> aws.api_gateway: "HTTPS Requests" {
  style.stroke: "#546E7A"
}
aws.api_gateway -> aws.vpc.vpc_link: "Route to VPC" {
  style.stroke: "#546E7A"
}
aws.vpc.vpc_link -> aws.vpc.alb: "Forward" {
  style.stroke: "#546E7A"
}
aws.vpc.alb -> aws.vpc.ecs.tasks: "Load balance" {
  style.stroke: "#546E7A"
}

# Single monitoring connection
aws.vpc.ecs.tasks -> aws.cloudwatch: "Logs" {
  style.stroke: "#388E3C"
}

# Simplified notes
notes: {
  shape: rectangle
  label: |md
    **Key Features:**
    - WAF integrated with API Gateway
    - Private VPC connectivity via VPC Link
    - Load balanced ECS tasks
    - Centralized logging
  |
  near: bottom-right
  style.fill: "#FCE4EC"
  style.stroke: "#C62828"
}

direction: down
\`\`\`

This AWS architecture diagram shows API Gateway with WAF receiving HTTPS requests from clients, routing to the VPC via VPC Link, then through the Application Load Balancer to ECS tasks, with CloudWatch Logs for centralized logging.`,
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
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

StartNew: {
  shape: rectangle
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
}

Process: {
  shape: hexagon
  style.fill: "#E3F2FD"
  style.stroke: "#1976D2"
}

Decision: {
  shape: diamond
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
}

End: {
  shape: oval
  style.fill: "#E8F5E9"
  style.stroke: "#388E3C"
}

StartNew -> Process: "Begin2" {
  style.stroke: "#546E7A"
}
Process -> Decision: "Evaluate2" {
  style.stroke: "#546E7A"
}
Decision -> End: "Yes" {
  style.stroke: "#388E3C"
}
Decision -> Process: "No" {
  style.stroke: "#C62828"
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
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

Start {
  shape: oval
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"

Process: {
  shape: rectangle
  style.fill: "#E3F2FD"
  style.stroke: "#1976D2"
  # Missing closing brace above

Decision {  # Missing colon here
  shape: diamond
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
}

End: {
  shape: oval
  style.fill: "#E8F5E9"
  style.stroke: "#388E3C"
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
  style.fill: "#E8F5E9"
  style.stroke: "#388E3C"
}

Start: {
  shape: oval
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
}

Process: {
  shape: rectangle
  style.fill: "#E3F2FD"
  style.stroke: "#1976D2"
}

Decision: {
  shape: diamond
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
}

End: {
  shape: oval
  style.fill: "#E8F5E9"
  style.stroke: "#388E3C"
}

Start -> Process: "Begin" {
  style.stroke: "#546E7A"
}
Process -> Decision: "Evaluate" {
  style.stroke: "#546E7A"
}
Decision -> End: "Yes" {
  style.stroke: "#388E3C"
}
Decision -> Process: "No" {
  style.stroke: "#C62828"
}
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
    # User Communication Sequence
    *Communication flow between users*
  |
  near: top-center
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

shape: sequence_diagram

Alice: {
  shape: rectangle
  style.fill: "#E8EAF6"
  style.stroke: "#3949AB"
}

Bob: {
  shape: rectangle
  style.fill: "#E3F2FD"
  style.stroke: "#1976D2"
}

Charlie: {
  shape: rectangle
  style.fill: "#FFF8E1"
  style.stroke: "#F57F17"
}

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
    id: "clarification-test-expanded",
    prompt: "test clarification expanded",
    response: `I'll help you create a comprehensive system architecture diagram! To ensure I build exactly what you need, could you please clarify a few important details?

**Questions to help me create the perfect diagram:**

1. **What type of system are you designing?** (e.g., web application, microservices architecture, cloud infrastructure, IoT system, mobile app backend)

2. **Which cloud provider or deployment environment** will you use? (AWS, Azure, GCP, on-premises, hybrid, multi-cloud)

3. **What are the main components or services** that need to be included? (databases, APIs, message queues, load balancers, CDN, authentication services, etc.)

4. **What is the expected traffic scale?** (small/medium/large scale, specific user numbers, requests per second)

5. **Are there any specific security or compliance requirements** I should represent in the diagram? (VPCs, security groups, encryption, compliance zones)

6. **Do you need to show data flow directions** between components, or just the structural relationships?

7. **Should the diagram include monitoring and logging infrastructure?** (CloudWatch, DataDog, ELK stack, etc.)

**Why these details matter:**

Understanding your specific requirements will help me create a diagram that accurately reflects your architecture's complexity, shows the right level of detail, and uses appropriate icons and styling for your use case.

**Next steps:**

Once you provide these details, I'll generate a professional architecture diagram with:
- Proper component grouping (VPCs, subnets, availability zones if applicable)
- Clear data flow indicators
- Appropriate icons for each service
- Color-coded sections for better readability
- Labels and annotations for clarity

Please share as much detail as you can, and I'll create a diagram that perfectly matches your vision!`,
    delayMs: 200
  },
  {
    id: "clarification-question-er",
    prompt: "clarification-question",
    response: "",
    omitAssistantMarkdown: true,
    toolCalls: [
      {
        toolName: "ask_clarifying_question",
        args: MOCK_ER_CLARIFICATION_TOOL_ARGS,
        result: { success: true, ...MOCK_ER_CLARIFICATION_TOOL_ARGS },
      },
    ],
    delayMs: 100,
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

// Added mock responses for user-provided diagrams
MOCK_RESPONSES.push(
  {
    id: "class-diagram-social-media",
    prompt: "social media class diagram",
    response: `I'll create a Social Media Platform class diagram using D2.

  \`\`\`d2
title: {
  label: |md
    # Social Media Platform Class Diagram
    *Instagram-like application structure*
  |
  near: top-center
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

User: {
  shape: class
  style.fill: "${ENTITY_FILL}"
  +userId: string
  +username: string
  +email: string
  +passwordHash: string
  +bio: string
  +profilePicture: string
  +login(): bool
  +logout(): void
  +updateProfile(): void
  +changePassword(): bool
}

Post: {
  shape: class
  style.fill: "${ENTITY_FILL}"
  +postId: string
  +caption: string
  +imageUrl: string
  +timestamp: DateTime
  +likesCount: int
  +create(): bool
  +edit(): bool
  +delete(): bool
  +like(): void
  +unlike(): void
}

Comment: {
  shape: class
  style.fill: "${ENTITY_FILL}"
  +commentId: string
  +text: string
  +timestamp: DateTime
  +addComment(): bool
  +editComment(): bool
  +deleteComment(): bool
}

Follow: {
  shape: class
  style.fill: "${ENTITY_FILL}"
  +followId: string
  +followDate: DateTime
  +follow(): bool
  +unfollow(): bool
}

Story: {
  shape: class
  style.fill: "${ENTITY_FILL}"
  +storyId: string
  +mediaUrl: string
  +expiryTime: DateTime
  +viewCount: int
  +post(): bool
  +view(): void
  +delete(): bool
}

# Relationships
User -> Post: "creates (1:many)" {
  style.stroke: "#546E7A"
}
User <-> Comment: "writes (1:many)" {
  style.stroke: "#546E7A"
}
User -- Follow: "initiates (1:many)" {
  style.stroke: "#546E7A"
}
User -> Story: "posts (1:many)" {
  style.stroke: "#546E7A"
}
Post -> Comment: "has (1:many)" {
  style.stroke: "#546E7A"
}
Follow -> User: "follows (many:1)" {
  style.stroke: "#546E7A"
}

# Layout
direction: right
\`\`\`
`,
    delayMs: 100
  },

  {
    id: "erd-blogging-system",
    prompt: "blogging system erd",
    response: `I'll create a Blogging System ERD using D2.

  \`\`\`d2
title: {
  label: |md
    # Blogging System ERD
    *Entity Relationship Diagram showing Users, Posts, and Comments*
  |
  near: top-center
  style.fill: "#FFFFFF"
  style.stroke: "#B0BEC5"
}

# Users table
users: {
  shape: sql_table
  style.fill: "${ENTITY_FILL}"
  id: int {constraint: primary_key}
  username1: varchar(50) {constraint: unique}
  email: varchar(100) {constraint: unique}
  password_hash: varchar(255)
  first_name: varchar(50)
  last_name: varchar(50)
  created_at: timestamp
  updated_at: timestamp
}

# Posts table
posts: {
  shape: sql_table
  style.fill: "${ENTITY_FILL}"
  id: int {constraint: primary_key}
  user_id: int {constraint: foreign_key}
  title: varchar(200)
  content: text
  slug: varchar(200) {constraint: unique}
  status: "enum('draft', 'published', 'archived')"
  created_at: timestamp
  updated_at: timestamp
  published_at: timestamp
}

# Comments table
comments: {
  shape: sql_table
  style.fill: "${ENTITY_FILL}"
  id: int {constraint: primary_key}
  post_id: int {constraint: foreign_key}
  user_id: int {constraint: foreign_key}
  content: text
  status: "enum('pending', 'approved', 'rejected')"
  created_at: timestamp
  updated_at: timestamp
}

# Relationships
users.id -> posts.user_id: "1:N" {
  style.stroke: "#3949AB"
  style.stroke-width: 2
}

posts.id -> comments.post_id: "1:N" {
  style.stroke: "#388E3C"
  style.stroke-width: 2
}

users.id -> comments.user_id: "1:N" {
  style.stroke: "#F57F17"
  style.stroke-width: 2
}

# Relationship labels
relationship_notes: {
  shape: text
  near: bottom-right
  label: |md
    **Relationships:**
    - One User can have many Posts (1:N)
    - One Post can have many Comments (1:N)  
    - One User can write many Comments (1:N)
  |
  style.fill: "#FCE4EC"
  style.stroke: "#C62828"
}

direction: right
\`\`\`
`,
    delayMs: 100
  },
  {
    id: "code-examples-binary-search",
    prompt: "diagram for code examples",
    response: `Here's a diagram showcasing Binary Search code examples across multiple languages using D2's code block and markdown features.

\`\`\`d2
direction: right

title: {
  label: Binary Search — Code Examples
  near: top-center
  style.fill: "#E9D8FD"
  style.stroke: "#E2E8F0"
  style.font-color: "#2D3748"
}

js: |javascript
  function binarySearch(arr, target) {
    let left = 0, right = arr.length - 1;
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      if (arr[mid] === target) return mid;
      else if (arr[mid] < target) left = mid + 1;
      else right = mid - 1;
    }
    return -1;
  }
|

py: |python
  def binary_search(arr, target):
      left, right = 0, len(arr) - 1
      while left <= right:
          mid = (left + right) // 2
          if arr[mid] == target:
              return mid
          elif arr[mid] < target:
              left = mid + 1
          else:
              right = mid - 1
      return -1
|

go: |go
  func binarySearch(arr []int, target int) int {
      left, right := 0, len(arr)-1
      for left <= right {
          mid := (left + right) / 2
          if arr[mid] == target {
              return mid
          } else if arr[mid] < target {
              left = mid + 1
          } else {
              right = mid - 1
          }
      }
      return -1
  }
|

java: {
  shape: rectangle
  style.fill: "#E9D8FD"
  style.stroke: "#276749"
  label: |md
  ## Java — Binary Search

  \`\`\`java
  public static int binarySearch(int[] arr, int target) {
      int left = 0, right = arr.length - 1;
      while (left <= right) {
          int mid = (left + right) / 2;
          if (arr[mid] == target) return mid;
          else if (arr[mid] < target) left = mid + 1;
          else right = mid - 1;
      }
      return -1;
  }
  \`\`\`

  ### How it works:
  1. **Initialize** \`left = 0\`, \`right = last index\`
  2. **Loop** while the search space is valid (\`left <= right\`)
  3. **Midpoint** calculated as \`(left + right) / 2\`
  4. **Compare** \`arr[mid]\` with \`target\`:
     - ✅ **Match** → return \`mid\` (index found)
     - ➡️ **Too small** → move \`left\` to \`mid + 1\`
     - ⬅️ **Too large** → move \`right\` to \`mid - 1\`
  5. **Not found** → return \`-1\`

  ### Complexity:
  - ⏱ **Time**: O(log n)
  - 🧠 **Space**: O(1)
  |
}
\`\`\`
`,
    delayMs: 100
  }
);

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
