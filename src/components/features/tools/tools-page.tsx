import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { I18nKey } from "#/i18n/declaration";
import { useToolCatalog } from "#/hooks/query/use-tool-catalog";
import type { ToolCatalogEntry } from "#/api/tool-catalog-service/tool-catalog-service.api";

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="shrink-0 rounded-full border border-border-subtle px-2 py-0.5 text-3xs text-tertiary-light">
      {children}
    </span>
  );
}

function ToolRow({ tool }: { tool: ToolCatalogEntry }) {
  const { t } = useTranslation("openhands");

  return (
    <li
      data-testid="tool-row"
      data-tool={tool.name}
      className="flex min-w-0 flex-col gap-1 rounded-lg border border-border-subtle bg-surface p-3"
    >
      <div className="flex min-w-0 items-center gap-2">
        <code className="truncate font-mono text-sm text-content">
          {tool.name}
        </code>
        {tool.in_default_set ? (
          <Badge>{t(I18nKey.TOOLS$DEFAULT_BADGE)}</Badge>
        ) : null}
        {!tool.usable ? (
          <Badge>{t(I18nKey.TOOLS$UNAVAILABLE_BADGE)}</Badge>
        ) : null}
      </div>
      <p className="text-sm leading-5 text-tertiary-light">
        {tool.description}
      </p>
    </li>
  );
}

export function ToolsPage() {
  const { t } = useTranslation("openhands");
  const { data: tools, isLoading, isError } = useToolCatalog();

  const list = tools ?? [];
  const defaults = list.filter((tool) => tool.in_default_set).length;

  return (
    <div
      data-testid="tools-page"
      className="custom-scrollbar-always flex h-full flex-col gap-4 overflow-y-auto p-4 lg:p-6"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-medium text-content">
            {t(I18nKey.NAV$TOOLS)}
          </h1>
          <p className="text-sm leading-5 text-tertiary-light">
            {t(I18nKey.TOOLS$SUBLINE)}
          </p>
        </div>
        <Link to="/mcp" className="text-sm text-link hover:underline">
          {t(I18nKey.TOOLS$CONNECT_MORE)}
        </Link>
      </header>

      {isLoading ? (
        <p className="text-sm text-tertiary-light">
          {t(I18nKey.TOOLS$LOADING)}
        </p>
      ) : isError ? (
        <p className="text-sm text-tertiary-light">{t(I18nKey.TOOLS$ERROR)}</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-tertiary-light">{t(I18nKey.TOOLS$EMPTY)}</p>
      ) : (
        <>
          <p className="text-sm text-tertiary-light">
            {t(I18nKey.TOOLS$SUMMARY, {
              total: list.length,
              defaults,
            })}
          </p>
          <ul className="grid gap-2 lg:grid-cols-2">
            {list.map((tool) => (
              <ToolRow key={tool.name} tool={tool} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
