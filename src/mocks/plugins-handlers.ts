import { http, HttpResponse } from "msw";
import type { InstalledPluginInfo } from "#/api/plugins-management-service";
import type { MarketplacePlugin } from "#/api/plugins-service";
import type {
  CombinedMarketplaceCatalog,
  MarketplaceSource,
} from "#/types/marketplaces";

/**
 * MSW handlers for the plugin surfaces (`/plugins`, and the plugin picker in
 * the composer). Without them `npm run dev:mock` answers 502 and the page
 * renders an error state, so the tools an agent can use are invisible in the
 * mock build.
 */
const INSTALLED_PLUGINS: InstalledPluginInfo[] = [
  {
    name: "code-review",
    version: "1.2.0",
    description: "Reviews a diff and reports findings before it merges.",
    enabled: true,
    source: "github.com/OpenHands/extensions",
    resolved_ref: "main",
    repo_path: "skills/code-review",
    installed_at: "2026-11-02T09:00:00Z",
    install_path: "/home/user/.openhands/plugins/installed/code-review",
    skills: [
      { name: "code-review", description: "Review a pull request diff." },
    ],
    files: ["SKILL.md"],
  },
  {
    name: "release-notes",
    version: "0.4.1",
    description: "Turns merged pull requests into release notes.",
    enabled: false,
    source: "github.com/OpenHands/extensions",
    resolved_ref: "main",
    repo_path: "skills/release-notes",
    installed_at: "2026-11-14T16:20:00Z",
    install_path: "/home/user/.openhands/plugins/installed/release-notes",
    skills: [
      { name: "release-notes", description: "Draft notes from git history." },
    ],
    files: ["SKILL.md", "template.md"],
  },
];

const MARKETPLACE_PLUGINS: MarketplacePlugin[] = [
  ...INSTALLED_PLUGINS.map((plugin) => ({
    name: plugin.name,
    description: plugin.description,
    source: plugin.source,
    ref: plugin.resolved_ref ?? null,
    repo_path: plugin.repo_path ?? null,
    installed: true,
    skills: plugin.skills ?? null,
    files: plugin.files ?? null,
  })),
  {
    name: "migration-scoring",
    description: "Scores a migration file by file and writes a report.",
    source: "github.com/OpenHands/extensions",
    ref: "main",
    repo_path: "skills/migration-scoring",
    installed: false,
    skills: [
      {
        name: "migration-report",
        description: "Summarize the risk of each migrated file.",
      },
    ],
    files: ["SKILL.md"],
  },
];

const MARKETPLACE_SOURCE: MarketplaceSource = {
  name: "extensions",
  source: "github.com/OpenHands/extensions",
  ref: "main",
  repo_path: null,
  scope: "instance",
  trusted: true,
  auto_load: false,
  token_secret: null,
  is_default: true,
  resolved_ref: "main",
  last_refreshed_at: "2026-12-01T08:00:00Z",
  error_count: 0,
};

const MARKETPLACE_CATALOG: CombinedMarketplaceCatalog = {
  marketplaces: [MARKETPLACE_SOURCE],
  entries: [
    {
      id: "skill:code-review@extensions",
      kind: "skill",
      name: "code-review",
      marketplace: "extensions",
      title: "Code review",
      description: "Reviews a diff and reports findings before it merges.",
      tags: ["review", "git"],
      version: "1.2.0",
      runs_code: false,
      install_source: null,
      requires: [],
      manifest: null,
      install_state: "installed",
      installed_from: null,
    },
    {
      id: "mcp:github@extensions",
      kind: "mcp",
      name: "github",
      marketplace: "extensions",
      title: "GitHub",
      description: "Issues, pull requests and code search for a repository.",
      tags: ["git", "issues"],
      version: "0.9.0",
      runs_code: true,
      install_source: {
        source: "github.com/OpenHands/extensions",
        ref: "main",
        repo_path: "mcp/github",
      },
      requires: ["GITHUB_TOKEN"],
      manifest: null,
      install_state: "not_installed",
      installed_from: null,
    },
    {
      id: "plugin:release-notes@extensions",
      kind: "plugin",
      name: "release-notes",
      marketplace: "extensions",
      title: "Release notes",
      description: "Turns merged pull requests into release notes.",
      tags: ["release"],
      version: "0.4.1",
      runs_code: false,
      install_source: null,
      requires: [],
      manifest: null,
      install_state: "installed",
      installed_from: null,
    },
  ],
  errors: [],
};

export const PLUGINS_HANDLERS = [
  http.get("*/api/marketplaces", () => HttpResponse.json([MARKETPLACE_SOURCE])),
  http.get("*/api/marketplaces/catalog", () =>
    HttpResponse.json(MARKETPLACE_CATALOG),
  ),
  http.get("*/api/plugins/installed", () =>
    HttpResponse.json({ plugins: INSTALLED_PLUGINS }),
  ),
  http.get("*/api/plugins/marketplace", () =>
    HttpResponse.json({ plugins: MARKETPLACE_PLUGINS, disabled: false }),
  ),
  http.get("*/api/plugins/ambient", () => HttpResponse.json({ plugins: [] })),
  http.get("*/api/plugins", () =>
    HttpResponse.json({ plugins: MARKETPLACE_PLUGINS }),
  ),
  // Some agent-server builds list plugins with POST instead of GET.
  http.post("*/api/plugins", () =>
    HttpResponse.json({ plugins: MARKETPLACE_PLUGINS }),
  ),
  http.get("*/api/automation/sdk-version", () =>
    HttpResponse.json({ sdk_version: "1.9.0" }),
  ),
];
