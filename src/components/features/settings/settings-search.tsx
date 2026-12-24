import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { cn } from "#/utils/utils";

interface SettingsSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Enter jumps to the first match. */
  onSubmit?: () => void;
  testId?: string;
  className?: string;
}

export function SettingsSearchInput({
  value,
  onChange,
  onSubmit,
  testId = "settings-search-input",
  className,
}: SettingsSearchInputProps) {
  const { t } = useTranslation("openhands");

  return (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        data-testid={testId}
        aria-label={t(I18nKey.SETTINGS$SEARCH_PLACEHOLDER)}
        placeholder={t(I18nKey.SETTINGS$SEARCH_PLACEHOLDER)}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onChange("");
            return;
          }
          if (event.key === "Enter" && onSubmit) {
            event.preventDefault();
            onSubmit();
          }
        }}
        className={cn(
          "w-full appearance-none rounded-lg border border-border-subtle bg-surface-raised/40",
          "py-1.5 pl-8 pr-7 text-sm text-content placeholder:text-muted",
          "focus:border-border focus:outline-none",
          "[&::-webkit-search-cancel-button]:hidden",
        )}
      />
      {value ? (
        <button
          type="button"
          aria-label={t(I18nKey.MCP$SEARCH_CLEAR)}
          onClick={() => onChange("")}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted transition-colors hover:text-content"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
