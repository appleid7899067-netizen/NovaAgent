import type { CSSProperties } from "react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { I18nKey } from "#/i18n/declaration";
import { usePaginatedConversations } from "#/hooks/query/use-paginated-conversations";
import { useAutomations } from "#/hooks/query/use-automations";
import { useLatestAutomationRuns } from "#/hooks/query/use-latest-automation-runs";
import { getRunStatusLabelKey } from "#/components/features/home/featured-automations/home-automation-run-tooltip";
import { useSettings } from "#/hooks/query/use-settings";
import { useBackendsHealth } from "#/hooks/query/use-backends-health";
import { useActiveBackend } from "#/contexts/active-backend-context";
import { formatModelNameForDisplay } from "#/utils/format-model-name";
import type { AppConversation } from "#/api/conversation-service/agent-server-conversation-service.types";
import { ExecutionStatus } from "#/types/agent-server/core/base/common";

/** How many conversations the dashboard reads before it stops paging. */
const CONVERSATION_WINDOW = 20;
const RECENT_LIMIT = 5;
const AUTOMATION_LIMIT = 5;

function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: { label: string; to: string };
  children: React.ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-xl border border-border-subtle bg-surface p-4">
      <header className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium text-content">{title}</h2>
        {action ? (
          <Link to={action.to} className="text-xs text-link hover:underline">
            {action.label}
          </Link>
        ) : null}
      </header>
      {children}
    </section>
  );
}

function EmptyLine({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-5 text-tertiary-light">{children}</p>;
}

function ConversationRow({ conversation }: { conversation: AppConversation }) {
  return (
    <Link
      to={`/conversations/${conversation.id}`}
      className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-content hover:bg-surface-raised"
    >
      <span
        aria-hidden
        className="conversation-status-indicator size-2 shrink-0 rounded-full"
        style={
          {
            "--conversation-status-color":
              conversation.execution_status === ExecutionStatus.RUNNING
                ? "var(--oh-status-success)"
                : "var(--oh-text-subtle)",
          } as CSSProperties
        }
      />
      <span className="truncate">{conversation.title || conversation.id}</span>
      <time
        dateTime={conversation.updated_at}
        className="ml-auto shrink-0 text-xs text-tertiary-light"
      >
        {new Date(conversation.updated_at).toLocaleDateString()}
      </time>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-border-subtle bg-surface p-3">
      <span className="text-xs text-tertiary-light">{label}</span>
      <span className="truncate text-xl font-medium text-content">{value}</span>
    </div>
  );
}

export function DashboardPage() {
  const { t } = useTranslation("openhands");
  const { backend } = useActiveBackend();
  const conversations = usePaginatedConversations(CONVERSATION_WINDOW);
  const automations = useAutomations({ enabled: true });
  const settings = useSettings();
  const health = useBackendsHealth([backend]);

  const loadedConversations = useMemo(
    () => conversations.data?.pages.flatMap((page) => page.items) ?? [],
    [conversations.data],
  );

  const running = loadedConversations.filter(
    (conversation) => conversation.execution_status === ExecutionStatus.RUNNING,
  );

  const recent = useMemo(
    () =>
      [...loadedConversations]
        .sort(
          (a, b) =>
            new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
        )
        .slice(0, RECENT_LIMIT),
    [loadedConversations],
  );

  const enabledAutomations = useMemo(
    () => (automations.data?.automations ?? []).slice(0, AUTOMATION_LIMIT),
    [automations.data],
  );
  const runStates = useLatestAutomationRuns(enabledAutomations);

  const backendHealth = health[backend.id];
  const backendState =
    backendHealth?.isConnected === null || backendHealth === undefined
      ? t(I18nKey.DASHBOARD$BACKEND_CHECKING)
      : backendHealth.isConnected
        ? t(I18nKey.DASHBOARD$BACKEND_CONNECTED)
        : t(I18nKey.DASHBOARD$BACKEND_OFFLINE);

  const model = settings.data?.llm_model
    ? (formatModelNameForDisplay(settings.data.llm_model) ??
      settings.data.llm_model)
    : null;

  return (
    <div
      data-testid="dashboard-page"
      className="custom-scrollbar-always flex h-full flex-col gap-4 overflow-y-auto p-4 lg:p-6"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-medium text-content">
            {t(I18nKey.DASHBOARD$TITLE)}
          </h1>
          <p className="text-sm leading-5 text-tertiary-light">
            {t(I18nKey.DASHBOARD$SUBLINE)}
          </p>
        </div>
        <Link
          to="/conversations"
          className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-on-primary hover:opacity-90"
        >
          {t(I18nKey.DASHBOARD$NEW_CHAT)}
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label={t(I18nKey.DASHBOARD$STAT_RUNNING)}
          value={String(running.length)}
        />
        <Stat
          label={t(I18nKey.DASHBOARD$STAT_CONVERSATIONS)}
          value={String(loadedConversations.length)}
        />
        <Stat
          label={t(I18nKey.DASHBOARD$STAT_AUTOMATIONS)}
          value={String(automations.data?.automations.length ?? 0)}
        />
        <Stat label={t(I18nKey.DASHBOARD$BACKEND)} value={backendState} />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title={t(I18nKey.DASHBOARD$RUNNING)}>
          {running.length === 0 ? (
            <EmptyLine>{t(I18nKey.DASHBOARD$RUNNING_EMPTY)}</EmptyLine>
          ) : (
            running.map((conversation) => (
              <ConversationRow
                key={conversation.id}
                conversation={conversation}
              />
            ))
          )}
        </Card>

        <Card
          title={t(I18nKey.DASHBOARD$RECENT)}
          action={{
            label: t(I18nKey.DASHBOARD$VIEW_ALL),
            to: "/conversations",
          }}
        >
          {recent.length === 0 ? (
            <EmptyLine>{t(I18nKey.DASHBOARD$RECENT_EMPTY)}</EmptyLine>
          ) : (
            recent.map((conversation) => (
              <ConversationRow
                key={conversation.id}
                conversation={conversation}
              />
            ))
          )}
        </Card>

        <Card
          title={t(I18nKey.DASHBOARD$AUTOMATIONS)}
          action={{
            label: t(I18nKey.DASHBOARD$VIEW_ALL),
            to: "/automations",
          }}
        >
          {enabledAutomations.length === 0 ? (
            <EmptyLine>{t(I18nKey.DASHBOARD$AUTOMATIONS_EMPTY)}</EmptyLine>
          ) : (
            enabledAutomations.map((automation) => {
              const state = runStates.get(automation.id);
              const statusLabel = state ? t(getRunStatusLabelKey(state)) : null;
              return (
                <Link
                  key={automation.id}
                  to={`/automations/${automation.id}`}
                  className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-content hover:bg-surface-raised"
                >
                  <span className="truncate">{automation.name}</span>
                  <span className="ml-auto shrink-0 text-xs text-tertiary-light">
                    {statusLabel
                      ? t(I18nKey.DASHBOARD$LAST_RUN, { status: statusLabel })
                      : t(I18nKey.DASHBOARD$NEVER_RUN)}
                  </span>
                </Link>
              );
            })
          )}
        </Card>

        <Card
          title={t(I18nKey.DASHBOARD$MODEL)}
          action={{
            label: t(I18nKey.DASHBOARD$MANAGE),
            to: "/settings/llm",
          }}
        >
          <EmptyLine>{model ?? t(I18nKey.DASHBOARD$MODEL_NONE)}</EmptyLine>
          <EmptyLine>
            {t(I18nKey.DASHBOARD$BACKEND_NAMED, { name: backend.name })}
          </EmptyLine>
        </Card>
      </div>
    </div>
  );
}
