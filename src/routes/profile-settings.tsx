import * as React from "react";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { I18nKey } from "#/i18n/declaration";
import { useProfileStore, profileInitials } from "#/stores/profile-store";
import { useSettings } from "#/hooks/query/use-settings";
import { useActiveBackend } from "#/contexts/active-backend-context";
import { SettingsInput } from "#/components/features/settings/settings-input";
import { BrandButton } from "#/components/features/settings/brand-button";
import { ManageBackendsModal } from "#/components/features/backends/manage-backends-modal";
import { cn } from "#/utils/utils";

const SAVED_FEEDBACK_MS = 2000;

/**
 * Who the person is, and which account the app is talking to.
 *
 * The name and address here are local — a cloud account owns its own email and
 * the agent-server owns everything an agent reads, so this section never writes
 * to either. What it does own is the identity the app greets people by, which
 * neither of them can express.
 */
export function ProfileSettingsScreen() {
  const { t } = useTranslation("openhands");
  const { profile, setProfile } = useProfileStore();
  const { data: settings } = useSettings();
  const { backend } = useActiveBackend();
  const [manageOpen, setManageOpen] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const cloudEmail = settings?.email?.trim() ?? "";
  const [displayName, setDisplayName] = React.useState(profile.displayName);
  const [email, setEmail] = React.useState(profile.email);

  React.useEffect(() => {
    setDisplayName(profile.displayName);
    setEmail(profile.email);
  }, [profile.displayName, profile.email]);

  const shownEmail = email.trim() || cloudEmail;
  const initials = profileInitials(displayName, shownEmail);
  const isCloud = backend.kind === "cloud";

  const handleSave = () => {
    setProfile({ displayName: displayName.trim(), email: email.trim() });
    setSaved(true);
  };

  React.useEffect(() => {
    if (!saved) return undefined;
    const timer = window.setTimeout(() => setSaved(false), SAVED_FEEDBACK_MS);
    return () => window.clearTimeout(timer);
  }, [saved]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-base-secondary p-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-raised text-lg font-semibold text-contrast ring-1 ring-border"
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-contrast">
              {displayName.trim() || t(I18nKey.PROFILE$IDENTITY_TITLE)}
            </p>
            <p className="truncate text-xs text-muted">
              {shownEmail || t(I18nKey.PROFILE$IDENTITY_HINT)}
            </p>
          </div>
        </div>

        <SettingsInput
          testId="profile-display-name"
          name="display-name"
          type="text"
          label={t(I18nKey.PROFILE$DISPLAY_NAME_LABEL)}
          value={displayName}
          onChange={setDisplayName}
        />
        <SettingsInput
          testId="profile-email"
          name="email"
          type="email"
          label={t(I18nKey.PROFILE$EMAIL_LABEL)}
          value={email}
          onChange={setEmail}
          placeholder={cloudEmail || undefined}
          hint={
            cloudEmail ? t(I18nKey.PROFILE$CLOUD_EMAIL_READONLY) : undefined
          }
        />

        <div className="flex items-center gap-3">
          <BrandButton
            testId="profile-save"
            type="button"
            variant="primary"
            onClick={handleSave}
            isDisabled={!displayName.trim() && !email.trim()}
          >
            {t(I18nKey.PROFILE$SAVE)}
          </BrandButton>
          <span
            data-testid="profile-saved"
            aria-live="polite"
            className={cn(
              "flex items-center gap-1.5 text-xs text-status-success transition-opacity",
              saved ? "opacity-100" : "opacity-0",
            )}
          >
            <Check className="size-3.5" aria-hidden />
            {t(I18nKey.PROFILE$SAVED)}
          </span>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-base-secondary p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-contrast">
              {t(I18nKey.PROFILE$SESSION_TITLE)}
            </p>
            <p className="truncate text-xs text-muted">
              {isCloud
                ? t(I18nKey.PROFILE$MODE_CLOUD)
                : t(I18nKey.PROFILE$MODE_LOCAL)}
              {backend.host ? ` · ${backend.host}` : null}
            </p>
          </div>
          <BrandButton
            testId="profile-manage-backends"
            type="button"
            variant="secondary"
            onClick={() => setManageOpen(true)}
          >
            {t(I18nKey.BACKEND$MANAGE)}
          </BrandButton>
        </div>
        {isCloud && cloudEmail ? (
          <p className="text-xs text-muted">{cloudEmail}</p>
        ) : (
          <p className="text-xs text-muted">{t(I18nKey.PROFILE$LOGIN_HINT)}</p>
        )}
      </section>

      <p className="text-xs leading-5 text-muted">
        {t(I18nKey.PROFILE$PRIVACY_NOTE)}
      </p>

      {manageOpen ? (
        <ManageBackendsModal onClose={() => setManageOpen(false)} />
      ) : null}
    </div>
  );
}

export default function ProfileSettingsRoute() {
  return <ProfileSettingsScreen />;
}
