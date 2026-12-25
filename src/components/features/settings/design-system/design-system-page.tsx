import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import {
  AGENT_SERVER_UI_DEFAULT_CSS_VARIABLES,
  AGENT_SERVER_UI_THEMEABLE_BRAND_VARIABLES,
} from "#/styles/agent-server-ui-style-scope";
import { groupDesignTokens } from "#/utils/design-tokens";

const LIVE_TOKENS = [
  ...Object.keys(AGENT_SERVER_UI_DEFAULT_CSS_VARIABLES),
  ...AGENT_SERVER_UI_THEMEABLE_BRAND_VARIABLES,
];

/** Reads the values the active theme actually resolved, not the declared defaults. */
function useResolvedTokens(tokens: readonly string[]) {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const next: Record<string, string> = {};
    for (const token of tokens) {
      next[token] = styles.getPropertyValue(token).trim();
    }
    setValues(next);
  }, [tokens]);

  return values;
}

function TokenRow({
  name,
  value,
  children,
}: {
  name: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      data-testid="design-token"
      data-token={name}
      className="flex min-w-0 flex-col gap-1 rounded-lg border border-border-subtle p-2"
    >
      {children}
      <code className="truncate font-mono text-2xs text-content">{name}</code>
      {value && (
        <span className="truncate font-mono text-3xs text-tertiary-light">
          {value}
        </span>
      )}
    </div>
  );
}

export function DesignSystemPage() {
  const { t } = useTranslation("openhands");
  const groups = useMemo(() => groupDesignTokens(LIVE_TOKENS), []);
  const values = useResolvedTokens(LIVE_TOKENS);

  const sections: {
    key: keyof typeof groups;
    title: I18nKey;
    render: (name: string) => React.ReactNode;
  }[] = [
    {
      key: "colour",
      title: I18nKey.DESIGN$COLOUR_TOKENS,
      render: (name) => (
        <div
          className="design-token-preview-color h-10 w-full rounded-md border border-border-subtle"
          style={{ "--token-preview-color": `var(${name})` } as CSSProperties}
        />
      ),
    },
    {
      key: "typography",
      title: I18nKey.DESIGN$TYPOGRAPHY_TOKENS,
      render: (name) => (
        <div
          className="design-token-preview-font text-lg text-content"
          style={{ "--token-preview-font": `var(${name})` } as CSSProperties}
        >
          {t(I18nKey.BRANDING$NOVAAGENT_NAME)}
        </div>
      ),
    },
    {
      key: "shape",
      title: I18nKey.DESIGN$SHAPE_TOKENS,
      render: (name) => (
        <div
          className="design-token-preview-shape h-10 w-full border border-border-subtle bg-surface-raised"
          style={{ "--token-preview-radius": `var(${name})` } as CSSProperties}
        />
      ),
    },
    {
      key: "other",
      title: I18nKey.DESIGN$OTHER_TOKENS,
      render: () => null,
    },
  ];

  return (
    <div data-testid="design-system-page" className="flex flex-col gap-8">
      <p className="text-sm leading-5 text-tertiary-light">
        {t(I18nKey.DESIGN$LIVE_HINT)} ·{" "}
        {t(I18nKey.DESIGN$TOKEN_COUNT, { count: LIVE_TOKENS.length })}
      </p>

      {sections.map((section) => (
        <section key={section.key} className="flex flex-col gap-3">
          <h3 className="text-lg font-medium text-content">
            {t(section.title)}
          </h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {groups[section.key].map((name) => (
              <TokenRow key={name} name={name} value={values[name] ?? ""}>
                {section.render(name)}
              </TokenRow>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
