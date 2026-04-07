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
      "Create diagram for React Frontend talks to Node API. API uses Redis and Postgres. Everything runs in Docker",
    includeOnNarrowViewport: true,
  },
  {
    id: "oauth-sequence",
    title: "OAuth Sequence",
    description: "Step-by-step OAuth 2.0 login sequence",
    iconId: "git-branch",
    prompt:
      "Draw a sequence diagram showing how a user logs in using OAuth",
  },
  {
    id: "login-flow",
    title: "Login Flowchart",
    description: "Login, validation, success and error paths",
    iconId: "git-merge",
    prompt:
      "Create a flowchart for Simple login flow: User enters credentials (username and password) in Login Form. Submit to Validate Credentials step. If credentials are valid, route to Success -> Redirect to Dashboard. If invalid, route to Failure -> Show Error Message, then back to Login Form to retry.",
    includeOnNarrowViewport: true,
  },
  {
    id: "er-blog",
    title: "ER Diagram",
    description: "Blogging platform: users, posts, comments, tags",
    iconId: "database",
    prompt:
      "Generate an ER diagram for a blogging platform with users, posts, comments, tags. Do not ask follow up questions.",
    includeOnNarrowViewport: true,
  },
  {
    id: "uml-class",
    title: "UML Class Diagram",
    description: "Social platform: User, Post, Comment, Like, Follow",
    iconId: "layers",
    prompt:
      "Create a UML class diagram for a social media platform with User, Post, Comment, Like Follow classes with their attributes and relationships. Do not ask follow up questions.",
  },
];
