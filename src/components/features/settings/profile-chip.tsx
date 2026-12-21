import { useTranslation } from "react-i18next";
import { NavigationLink } from "#/components/shared/navigation-link";
import { useSettings } from "#/hooks/query/use-settings";
import { I18nKey } from "#/i18n/declaration";
import { profileInitials, useProfileStore } from "#/stores/profile-store";

/**
 * The identity anchor at the top of the settings rail: who this app is set up
 * for, one click from the section that changes it.
 */
export function ProfileChip() {
  const { t } = useTranslation("openhands");
  const { profile } = useProfileStore();
  const { data: settings } = useSettings();

  const name = profile.displayName.trim();
  const email = profile.email.trim() || settings?.email?.trim() || "";

  return (
    <NavigationLink
      to="/settings/app#profile"
      active={false}
      data-testid="settings-profile-chip"
      className="flex items-center gap-2.5 rounded-lg border border-border bg-base-secondary px-2.5 py-2 hover:bg-surface-raised"
    >
      <span
        aria-hidden
        className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-raised text-xs font-semibold text-contrast ring-1 ring-border"
      >
        {profileInitials(name, email)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium leading-5 text-contrast">
          {name || t(I18nKey.SETTINGS$NAV_PROFILE)}
        </span>
        <span className="block truncate text-xs leading-4 text-muted">
          {email || t(I18nKey.PROFILE$IDENTITY_HINT)}
        </span>
      </span>
    </NavigationLink>
  );
}
