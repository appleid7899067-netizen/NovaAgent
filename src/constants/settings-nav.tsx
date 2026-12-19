import {
  AppWindow,
  Brain,
  Container,
  FlaskConical,
  Gauge,
  KeyRound,
  Puzzle,
  Palette,
  Route as RouteIcon,
  Shield,
  Users,
  Wrench,
} from "lucide-react";
import MemoryIcon from "#/icons/memory_icon.svg?react";

export interface SettingsNavItem {
  icon: React.ReactElement;
  to: string;
  text: string;
  /** Short grey subline under the page title (`settings.tsx`). */
  subtitle: string;
  /** Extra search terms — the words users type that the label does not carry. */
  keywords?: string[];
}

export const OSS_NAV_ITEMS: SettingsNavItem[] = [
  {
    // Everyday preferences (language, theme, font, wallpaper) come first; the
    // rest are advanced knobs most users never need to touch.
    icon: <AppWindow className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/app",
    text: "SETTINGS$NAV_APPLICATION",
    subtitle: "SETTINGS$PAGE_APPLICATION_SUBLINE",
    keywords: [
      "theme",
      "color",
      "language",
      "font",
      "wallpaper",
      "sound",
      "notifications",
      "git",
      "ธีม",
      "สี",
      "ภาษา",
      "ฟอนต์",
      "วอลเปเปอร์",
      "เสียง",
      "แจ้งเตือน",
    ],
  },
  {
    icon: <Users className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/agent",
    text: "SETTINGS$NAV_AGENT",
    subtitle: "SETTINGS$PAGE_AGENT_SUBLINE",
    keywords: ["agent", "profile", "เอเจนต์", "โปรไฟล์"],
  },
  {
    icon: <RouteIcon className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/llm",
    text: "SETTINGS$NAV_LLM",
    subtitle: "SETTINGS$PAGE_LLM_PROFILES_SUBLINE",
    keywords: ["llm", "model", "provider", "api key", "โมเดล", "ผู้ให้บริการ"],
  },
  {
    icon: <RouteIcon className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/meta-llm",
    text: "SETTINGS$NAV_META_LLM",
    subtitle: "SETTINGS$PAGE_META_LLM_SUBLINE",
    keywords: [
      "model",
      "llm",
      "provider",
      "api key",
      "title",
      "โมเดล",
      "ผู้ให้บริการ",
      "คีย์",
    ],
  },
  {
    icon: <KeyRound className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/secrets",
    text: "SETTINGS$NAV_SECRETS",
    subtitle: "SECRETS$DESCRIPTION",
    keywords: ["secret", "api key", "credential", "ลับ", "รหัส", "คีย์"],
  },
  {
    icon: <Wrench className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/mcp",
    text: "MARKETPLACES$KIND_MCP",
    subtitle: "MCP$PAGE_DESCRIPTION",
    keywords: ["mcp", "server", "tool", "เซิร์ฟเวอร์", "เครื่องมือ"],
  },
  {
    icon: <Puzzle className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/skills",
    text: "SKILLS_MODAL$TITLE",
    subtitle: "SKILLS_MODAL$SECTION_PROJECT",
    keywords: ["skill", "plugin", "ทักษะ", "ส่วนเสริม"],
  },
  {
    // The agent's ``agent_context`` section, whatever the schema exposes in it
    // — today only persistent memory (``agent_context.load_memory``). Not
    // ``disabledByAcp``: the agent-server stamps the stored flag onto every
    // profile-resolved agent, ACP included.
    icon: <Brain className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/agent-context",
    text: "SETTINGS$NAV_AGENT_CONTEXT",
    subtitle: "SETTINGS$PAGE_AGENT_CONTEXT_SUBLINE",
    keywords: ["memory", "note", "recall", "ความจำ", "บันทึก", "จดจำ"],
  },
  {
    icon: <MemoryIcon width={16} height={16} />,
    to: "/settings/condenser",
    text: "SETTINGS$NAV_CONDENSER",
    subtitle: "SETTINGS$PAGE_CONDENSER_SUBLINE",
    keywords: [
      "condenser",
      "summarize",
      "history",
      "context window",
      "สรุป",
      "ประวัติ",
    ],
  },
  {
    icon: <Gauge className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/conversation-limits",
    text: "SETTINGS$NAV_CONVERSATION_LIMITS",
    subtitle: "SETTINGS$PAGE_CONVERSATION_LIMITS_SUBLINE",
    keywords: ["limits", "tokens", "timeout", "steps", "จำกัด", "โทเคน", "เวลา"],
  },
  {
    icon: <Container className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/runtime",
    text: "SETTINGS$NAV_RUNTIME",
    subtitle: "SETTINGS$PAGE_RUNTIME_SUBLINE",
    keywords: [
      "docker",
      "container",
      "cpus",
      "memory",
      "runtime",
      "คอนเทนเนอร์",
      "ทรัพยากร",
    ],
  },
  {
    icon: <Shield className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/verification",
    text: "SETTINGS$NAV_VERIFICATION",
    subtitle: "SETTINGS$PAGE_VERIFICATION_SUBLINE",
    keywords: [
      "critic",
      "security",
      "confirmation",
      "analyzer",
      "ตรวจสอบ",
      "ยืนยัน",
      "ความปลอดภัย",
    ],
  },
  {
    // Experimental features the user turns on or off, listed by the agent server.
    icon: <FlaskConical className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/experimental",
    text: "SETTINGS$NAV_EXPERIMENTAL",
    subtitle: "SETTINGS$PAGE_EXPERIMENTAL_SUBLINE",
    keywords: [
      "experimental",
      "beta",
      "labs",
      "feature flag",
      "ทดลอง",
      "ฟีเจอร์",
    ],
  },
  {
    // The reference for the tokens every page draws from; it renders the live
    // values, so it doubles as the place to check a theme before shipping.
    icon: <Palette className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/design",
    text: "SETTINGS$NAV_DESIGN",
    subtitle: "SETTINGS$PAGE_DESIGN_SUBLINE",
    keywords: [
      "design",
      "design system",
      "tokens",
      "colour",
      "color",
      "typography",
      "spacing",
      "radius",
      "ดีไซน์",
      "สี",
      "ตัวอักษร",
      "ระยะห่าง",
    ],
  },
];

/**
 * The only OSS nav entry listed when the canvas is locked to a Cloud host —
 * i.e. deployed into SaaS / self-hosted OHE next to the OHE web app, whose own
 * settings shell (reached via "All Cloud Settings") owns everything else
 * (OHE-3168). The other pages are not reachable there either: the settings
 * layout redirects them here (OHE-3457).
 */
export const LOCKED_CLOUD_SETTINGS_NAV_PATH = "/settings/app";

/**
 * Every settings page now renders as a section of `/settings/app`. The rail,
 * the command menu and the route loader all resolve a legacy page path through
 * this map so a page has one address in the product.
 */
const CONSOLIDATED_SECTION_HASH: Record<string, string> = {
  "/settings/app": "application",
  "/settings/agent": "agent-profiles",
  "/settings/llm": "llm",
  "/settings/meta-llm": "meta-llm",
  "/settings/secrets": "secrets",
  "/settings/mcp": "mcp",
  "/settings/skills": "skills",
  "/settings/agent-context": "agent-context",
  "/settings/condenser": "condenser",
  "/settings/conversation-limits": "conversation-limits",
  "/settings/runtime": "runtime",
  "/settings/verification": "verification",
  "/settings/experimental": "experimental",
  "/settings/design": "design",
};

/** Resolve a settings page path to its consolidated section, if it has one. */
export function consolidatedSettingsPath(to: string): string {
  const sectionHash = CONSOLIDATED_SECTION_HASH[to];
  return sectionHash ? `${LOCKED_CLOUD_SETTINGS_NAV_PATH}#${sectionHash}` : to;
}
