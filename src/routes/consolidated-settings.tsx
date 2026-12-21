import * as React from "react";
import AppSettingsScreen from "./app-settings";
import { ProfileSettingsScreen } from "./profile-settings";
import AgentContextSettingsScreen from "./agent-context-settings";
import DesignSystemPage from "./design-system-settings";
import RuntimeSettingsScreen from "./runtime-settings";
import VerificationSettingsRoute from "./verification-settings";
import MCPPage from "./mcp-settings";
import { LlmSettingsScreen } from "./llm-settings";
import { AgentProfilesLocalView } from "#/components/features/settings/agent-profiles";
import { SecretsSettingsScreen } from "./secrets-settings";
import { SkillsSettingsScreen } from "./skills-settings";
import { Typography } from "#/ui/typography";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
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
  const { hash } = useLocation();
  useHashScrollSettle(hash);

  return (
    <div className="flex flex-col gap-8">
      <SettingsSection
        id="profile"
        title={t(I18nKey.SETTINGS$NAV_PROFILE)}
        subtitle={t(I18nKey.SETTINGS$PAGE_PROFILE_SUBLINE)}
      >
        <ProfileSettingsScreen />
      </SettingsSection>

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

      <SettingsSection id="runtime" title={t(I18nKey.SETTINGS$NAV_RUNTIME)}>
        <RuntimeSettingsScreen />
      </SettingsSection>

      <SettingsSection
        id="verification"
        title={t(I18nKey.SETTINGS$NAV_VERIFICATION)}
      >
        <VerificationSettingsRoute />
      </SettingsSection>

      <SettingsSection id="design" title={t(I18nKey.SETTINGS$NAV_DESIGN)}>
        <DesignSystemPage />
      </SettingsSection>
    </div>
  );
}
