import { PROMPT_CARD_DEFINITIONS } from "@/lib/constants/welcome-prompt-cards.catalog";
import {
  WELCOME_D2_ER_BLOG,
  WELCOME_D2_LOGIN_FLOW,
  WELCOME_D2_OAUTH_SEQUENCE,
  WELCOME_D2_SYSTEM_ARCH,
  WELCOME_D2_UML_CLASS,
} from "@/lib/constants/welcome-prompt-d2-generated";

function assistantMessage(intro: string, d2: string): string {
  return `${intro}\n\n\`\`\`d2\n${d2.trimEnd()}\n\`\`\``;
}

const INTRO: Record<(typeof PROMPT_CARD_DEFINITIONS)[number]["id"], string> = {
  "system-arch":
    "I'll create a Dockerized architecture diagram for your React frontend, Node API, Redis, and PostgreSQL using D2.",
  "oauth-sequence":
    "I'll create a sequence diagram for OAuth login using D2.",
  "login-flow":
    "I'll create a login flowchart for you using D2.",
  "er-blog":
    "I'll create an ER diagram for your blogging platform using D2.",
  "uml-class":
    "I'll create a UML class diagram for your social platform using D2.",
};

const D2_BY_ID: Record<(typeof PROMPT_CARD_DEFINITIONS)[number]["id"], string> =
  {
    "system-arch": WELCOME_D2_SYSTEM_ARCH,
    "oauth-sequence": WELCOME_D2_OAUTH_SEQUENCE,
    "login-flow": WELCOME_D2_LOGIN_FLOW,
    "er-blog": WELCOME_D2_ER_BLOG,
    "uml-class": WELCOME_D2_UML_CLASS,
  };

/** Exact user prompt string (from welcome cards) → full assistant markdown with fenced D2 */
const EXACT_PROMPT_TO_MARKDOWN: ReadonlyMap<string, string> = (() => {
  const m = new Map<string, string>();
  for (const def of PROMPT_CARD_DEFINITIONS) {
    m.set(
      def.prompt,
      assistantMessage(INTRO[def.id], D2_BY_ID[def.id])
    );
  }
  return m;
})();

type CatalogCardId = (typeof PROMPT_CARD_DEFINITIONS)[number]["id"];

function markdownForCardId(cardId: string): string | null {
  const def = PROMPT_CARD_DEFINITIONS.find((d) => d.id === cardId);
  if (!def) return null;
  return assistantMessage(
    INTRO[def.id as CatalogCardId],
    D2_BY_ID[def.id as CatalogCardId]
  );
}

/**
 * When the client requests a canned welcome-card response, prefer `welcomePromptCardId`
 * (stable catalog id from the UI). Otherwise fall back to exact prompt match (and trimmed prompt).
 */
export function getPredefinedWelcomeAssistantMarkdown(
  userPrompt: string,
  returnPredefinedDiagramCode: boolean,
  welcomePromptCardId?: string
): string | null {
  if (!returnPredefinedDiagramCode) return null;

  if (welcomePromptCardId) {
    const fromId = markdownForCardId(welcomePromptCardId);
    if (fromId) return fromId;
  }

  return (
    EXACT_PROMPT_TO_MARKDOWN.get(userPrompt) ??
    EXACT_PROMPT_TO_MARKDOWN.get(userPrompt.trim()) ??
    null
  );
}
