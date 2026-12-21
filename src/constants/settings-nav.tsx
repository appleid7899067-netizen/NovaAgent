import {
  AppWindow,
  Brain,
  Container,
  KeyRound,
  Palette,
  Puzzle,
  Route as RouteIcon,
  Shield,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import { I18nKey } from "#/i18n/declaration";

/**
 * The rail's three sections, in the order OpenBot lists them: what belongs to
 * the person, what is set once for every agent, and what belongs to PANUPHAN AI
 * itself. A section with nothing visible in it is not drawn at all.
 */
export type SettingsGroupId = "you" | "every-bot" | "panu";

export interface SettingsGroup {
  id: SettingsGroupId;
  label: I18nKey;
}

export const SETTINGS_GROUPS: SettingsGroup[] = [
  { id: "you", label: I18nKey.SETTINGS$GROUP_YOU },
  { id: "every-bot", label: I18nKey.SETTINGS$GROUP_EVERY_BOT },
  { id: "panu", label: I18nKey.SETTINGS$GROUP_PANU },
];

export interface SettingsNavItem {
  icon: React.ReactElement;
  to: string;
  group: SettingsGroupId;
  /**
   * Kept routable but off the rail. OpenBot lists no counterpart for these, so
   * PANUPHAN AI stops advertising them; a bookmark or an old link still lands on
   * the section, which is why the entry — and its title — stays here.
   */
  hidden?: boolean;
  text: string;
  /** Short grey subline under the page title (`settings.tsx`). */
  subtitle: string;
  /** Extra search terms — the words users type that the label does not carry. */
  keywords?: string[];
}

export const OSS_NAV_ITEMS: SettingsNavItem[] = [
  {
    // Who the person is comes before what the app looks like: the name here is
    // what every other screen greets them by.
    icon: <UserRound className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/profile",
    group: "you",
    text: "SETTINGS$NAV_PROFILE",
    subtitle: "SETTINGS$PAGE_PROFILE_SUBLINE",
    keywords: [
      "profile",
      "account",
      "name",
      "email",
      "avatar",
      "sign in",
      "login",
      "โปรไฟล์",
      "บัญชี",
      "ชื่อ",
      "อีเมล",
      "ล็อกอิน",
    ],
  },
  {
    // Everyday preferences (language, theme, font, wallpaper) come first; the
    // rest are advanced knobs most users never need to touch.
    icon: <AppWindow className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/app",
    group: "you",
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
    icon: <KeyRound className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/secrets",
    group: "you",
    text: "SETTINGS$NAV_SECRETS",
    subtitle: "SECRETS$DESCRIPTION",
    keywords: ["secret", "api key", "credential", "ลับ", "รหัส", "คีย์"],
  },
  {
    icon: <Users className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/agent",
    group: "every-bot",
    text: "SETTINGS$NAV_AGENT",
    subtitle: "SETTINGS$PAGE_AGENT_SUBLINE",
    keywords: ["agent", "profile", "เอเจนต์", "โปรไฟล์"],
  },
  {
    icon: <RouteIcon className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/llm",
    group: "every-bot",
    text: "SETTINGS$NAV_LLM",
    subtitle: "SETTINGS$PAGE_LLM_PROFILES_SUBLINE",
    keywords: ["llm", "model", "provider", "api key", "โมเดล", "ผู้ให้บริการ"],
  },
  {
    icon: <Wrench className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/mcp",
    group: "every-bot",
    text: "MARKETPLACES$KIND_MCP",
    subtitle: "MCP$PAGE_DESCRIPTION",
    keywords: ["mcp", "server", "tool", "เซิร์ฟเวอร์", "เครื่องมือ"],
  },
  {
    icon: <Puzzle className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/skills",
    group: "every-bot",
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
    group: "every-bot",
    text: "SETTINGS$NAV_AGENT_CONTEXT",
    subtitle: "SETTINGS$PAGE_AGENT_CONTEXT_SUBLINE",
    keywords: ["memory", "note", "recall", "ความจำ", "บันทึก", "จดจำ"],
  },
  {
    icon: <Shield className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/verification",
    group: "every-bot",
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
    icon: <Container className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/runtime",
    group: "every-bot",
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
    // The reference for the tokens every page draws from; it renders the live
    // values, so it doubles as the place to check a theme before shipping.
    icon: <Palette className="size-4" strokeWidth={2} aria-hidden />,
    to: "/settings/design",
    group: "panu",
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
 *
 * Pages dropped from the rail keep their section: an existing link or a
 * bookmark still lands somewhere real, it is just no longer advertised.
 */
const CONSOLIDATED_SECTION_HASH: Record<string, string> = {
  "/settings/app": "application",
  "/settings/profile": "profile",
  "/settings/agent": "agent-profiles",
  "/settings/llm": "llm",
  "/settings/secrets": "secrets",
  "/settings/mcp": "mcp",
  "/settings/skills": "skills",
  "/settings/agent-context": "agent-context",
  "/settings/runtime": "runtime",
  "/settings/verification": "verification",
  "/settings/design": "design",
};

/** Resolve a settings page path to its consolidated section, if it has one. */
export function consolidatedSettingsPath(to: string): string {
  const sectionHash = CONSOLIDATED_SECTION_HASH[to];
  return sectionHash ? `${LOCKED_CLOUD_SETTINGS_NAV_PATH}#${sectionHash}` : to;
}
