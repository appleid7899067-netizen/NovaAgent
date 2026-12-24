import * as React from "react";
import AppSettingsScreen from "./app-settings";
import AgentContextSettingsScreen from "./agent-context-settings";
import CondenserSettingsScreen from "./condenser-settings";
import ConversationLimitsSettingsScreen from "./conversation-limits-settings";
import DesignSystemPage from "./design-system-settings";
import ExperimentalSettingsScreen from "./experimental-settings";
import RuntimeSettingsScreen from "./runtime-settings";
import VerificationSettingsRoute from "./verification-settings";
import MCPPage from "./mcp-settings";
import { LlmSettingsScreen } from "./llm-settings";
import { CloudGatewaySettings } from "#/components/features/settings/cloud-gateway";
import { MetaLlmSettingsView } from "#/components/features/settings/meta-llm-profiles";
import { AgentProfilesLocalView } from "#/components/features/settings/agent-profiles";
import { SecretsSettingsScreen } from "./secrets-settings";
import { SkillsSettingsScreen } from "./skills-settings";
import { Typography } from "#/ui/typography";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { useActiveBackend } from "#/contexts/active-backend-context";
import { useLocation } from "react-router";

// Every section carries its own heading, so the shell's page title would only
// repeat the first one.
export const handle = { hideTitle: true };

/**
 * The router scrolls to `#section` once, but sections above it load their
 * settings asynchronously and grow afterwards, which leaves a deep link parked
 * on the wrong section. Follow the target's container until it settles, and
 * stop as soon as the user scrolls themselves.
 */
function useHashScrollSettle(hash: string) {
  React.useEffect(() => {
    const id = hash.replace(/^#/, "");
    if (!id) return;

    const target = document.getElementById(id);
    if (!target) return;

    let cancelled = false;
    const scrollToTarget = () => {
      if (!cancelled) target.scrollIntoView({ block: "start" });
    };
    scrollToTarget();

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(scrollToTarget);
    const container = target.parentElement;
    if (container) observer?.observe(container);
    const stopObserving = window.setTimeout(() => observer?.disconnect(), 2500);

    const cancel = () => {
      cancelled = true;
      observer?.disconnect();
    };
    const options: AddEventListenerOptions = { passive: true };
    window.addEventListener("wheel", cancel, options);
    window.addEventListener("touchstart", cancel, options);
    window.addEventListener("keydown", cancel, options);

    return () => {
      observer?.disconnect();
      window.clearTimeout(stopObserving);
      window.removeEventListener("wheel", cancel, options);
      window.removeEventListener("touchstart", cancel, options);
      window.removeEventListener("keydown", cancel, options);
    };
  }, [hash]);
}

function SettingsSection({
  id,
  title,
  subtitle,
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 border-b border-border pb-8 last:border-b-0"
      data-testid={`settings-section-${id}`}
    >
      <div className="mb-5 space-y-1">
        <Typography.H3>{title}</Typography.H3>
        {subtitle ? (
          <p className="text-sm leading-5 text-tertiary-light">{subtitle}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export default function ConsolidatedSettingsScreen() {
  const { t } = useTranslation("openhands");
  const { backend } = useActiveBackend();
  const { hash } = useLocation();
  useHashScrollSettle(hash);
  // Locally each agent profile owns the condenser and meta-profile routing, so
  // the nav lists neither; rendering them here would trip their own
  // redirect-to-/agents guard and navigate the whole page away.
  const isCloud = backend.kind === "cloud";

  return (
    <div className="flex flex-col gap-8">
      <SettingsSection
        id="application"
        title={t(I18nKey.SETTINGS$NAV_APPLICATION)}
      >
        <AppSettingsScreen />
      </SettingsSection>

      <SettingsSection
        id="agent-profiles"
        title={t(I18nKey.SETTINGS$NAV_AGENT)}
      >
        <AgentProfilesLocalView />
      </SettingsSection>

      <SettingsSection id="llm" title={t(I18nKey.SETTINGS$NAV_LLM)}>
        <LlmSettingsScreen embedded />
      </SettingsSection>

      <SettingsSection
        id="cloud-gateway"
        title={t(I18nKey.CLOUD_GATEWAY$NAV_LABEL)}
        subtitle={t(I18nKey.CLOUD_GATEWAY$NAV_SUBLINE)}
      >
        <CloudGatewaySettings />
      </SettingsSection>

      {isCloud && (
        <SettingsSection id="meta-llm" title={t(I18nKey.SETTINGS$NAV_META_LLM)}>
          <MetaLlmSettingsView />
        </SettingsSection>
      )}

      <SettingsSection id="secrets" title={t(I18nKey.SETTINGS$NAV_SECRETS)}>
        <SecretsSettingsScreen />
      </SettingsSection>

      <SettingsSection id="mcp" title={t(I18nKey.MARKETPLACES$KIND_MCP)}>
        <MCPPage />
      </SettingsSection>

      <SettingsSection id="skills" title={t(I18nKey.SKILLS_MODAL$TITLE)}>
        <SkillsSettingsScreen embedded />
      </SettingsSection>

      <SettingsSection
        id="agent-context"
        title={t(I18nKey.SETTINGS$NAV_AGENT_CONTEXT)}
      >
        <AgentContextSettingsScreen />
      </SettingsSection>

      {isCloud && (
        <SettingsSection
          id="condenser"
          title={t(I18nKey.SETTINGS$NAV_CONDENSER)}
        >
          <CondenserSettingsScreen />
        </SettingsSection>
      )}

      <SettingsSection
        id="conversation-limits"
        title={t(I18nKey.SETTINGS$NAV_CONVERSATION_LIMITS)}
      >
        <ConversationLimitsSettingsScreen />
      </SettingsSection>

      <SettingsSection id="runtime" title={t(I18nKey.SETTINGS$NAV_RUNTIME)}>
        <RuntimeSettingsScreen />
      </SettingsSection>

      <SettingsSection
        id="verification"
        title={t(I18nKey.SETTINGS$NAV_VERIFICATION)}
      >
        <VerificationSettingsRoute />
      </SettingsSection>

      <SettingsSection
        id="experimental"
        title={t(I18nKey.SETTINGS$NAV_EXPERIMENTAL)}
      >
        <ExperimentalSettingsScreen />
      </SettingsSection>

      <SettingsSection id="design" title={t(I18nKey.SETTINGS$NAV_DESIGN)}>
        <DesignSystemPage />
      </SettingsSection>
    </div>
  );
}
