import type {
  ChatEmptyStateStrings,
  ChatEmptyStateUiConfig,
  PromptCardDefinition,
  PromptCardIconId,
} from "@/types/welcome-prompt-cards";
import {
  Layers,
  ArrowLeftRight,
  Workflow,
  Database,
  Box,
  Upload,
  type LucideIcon,
} from "lucide-react";

export const PROMPT_CARD_ICON_MAP: Record<PromptCardIconId, LucideIcon> = {
  server: Layers,
  "git-branch": ArrowLeftRight,
  "git-merge": Workflow,
  database: Database,
  layers: Box,
  upload: Upload,
  sparkles: Layers,
};

export const CHAT_EMPTY_STATE_STRINGS: ChatEmptyStateStrings = {
  heading: "What would you like to diagram?",
  subtitle: "Try one of these examples or describe your own below.",
  uploadTitle: "Upload Code",
  uploadDescription: "Generate architecture from your repo",
  planModeTip: "For complex diagrams, switch to Plan mode in the toolbar below for better results.",
};

export const CHAT_EMPTY_STATE_UI: ChatEmptyStateUiConfig = {
  headerIconId: "sparkles",
};

export const PROMPT_CARD_DEFINITIONS: PromptCardDefinition[] = [
  {
    id: "system-arch",
    title: "System Architecture",
    description:
      "Microservices with Redis, PostgreSQL & an API gateway in Docker",
    iconId: "server",
    prompt:
      "Create diagram for React as Frontend talks to Node API. API uses Redis and Postgres. Everything runs in Docker. Do not ask follow up questions.",
    includeOnNarrowViewport: true,
  },
  {
    id: "oauth-sequence",
    title: "OAuth Sequence",
    description: "Step-by-step OAuth 2.0 login sequence",
    iconId: "git-branch",
    prompt:
      "Draw a sequence diagram showing how a user logs in using OAuth. Do not ask follow up questions.",
  },
  {
    id: "login-flow",
    title: "Login Flowchart",
    description: "Login, validation, success and error paths",
    iconId: "git-merge",
    prompt:
      "Create a flowchart for Simple login flow: User enters credentials in Login Page. If credentials are valid, route to Home Page. If invalid, Show Error Message, then send back to Login Page to retry. Use appropriate colors for connections.",
    includeOnNarrowViewport: true,
  },
  {
    id: "er-blog",
    title: "ER Diagram",
    description: "Blogging platform: users, posts, comments, tags",
    iconId: "database",
    prompt:
      "Generate an ER diagram for a blogging platform with users, posts, comments, tags. Just use absolutely minimal number of fields. Do not ask follow up questions.",
    includeOnNarrowViewport: true,
  },
  {
    id: "uml-class",
    title: "UML Class Diagram",
    description: "Social platform: User, Post, Comment, Like, Follow",
    iconId: "layers",
    prompt:
      "Create a UML class diagram for a social media platform with User, Post, Comment, Like Follow classes with their attributes and relationships. Just use absolutely minimal number of fields and methods. Do not ask follow up questions.",
  },
];
