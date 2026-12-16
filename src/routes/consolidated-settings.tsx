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
import { MetaLlmSettingsView } from "#/components/features/settings/meta-llm-profiles";
import { AgentProfilesLocalView } from "#/components/features/settings/agent-profiles";
import { SecretsSettingsScreen } from "./secrets-settings";
import { SkillsSettingsScreen } from "./skills-settings";
import { Typography } from "#/ui/typography";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";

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
        <LlmSettingsScreen embedded hideSaveButton />
      </SettingsSection>

      <SettingsSection
        id="meta-llm"
        title={t(I18nKey.SETTINGS$NAV_META_LLM)}
      >
        <MetaLlmSettingsView />
      </SettingsSection>

      <SettingsSection
        id="secrets"
        title={t(I18nKey.SETTINGS$NAV_SECRETS)}
      >
        <SecretsSettingsScreen />
      </SettingsSection>

      <SettingsSection id="mcp" title={t(I18nKey.MCP$MCP_TAB)}>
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

      <SettingsSection
        id="condenser"
        title={t(I18nKey.SETTINGS$NAV_CONDENSER)}
      >
        <CondenserSettingsScreen />
      </SettingsSection>

      <SettingsSection
        id="conversation-limits"
        title={t(I18nKey.SETTINGS$NAV_CONVERSATION_LIMITS)}
      >
        <ConversationLimitsSettingsScreen />
      </SettingsSection>

      <SettingsSection
        id="runtime"
        title={t(I18nKey.SETTINGS$NAV_RUNTIME)}
      >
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

      <SettingsSection
        id="design"
        title={t(I18nKey.SETTINGS$NAV_DESIGN)}
      >
        <DesignSystemPage />
      </SettingsSection>
    </div>
  );
}
