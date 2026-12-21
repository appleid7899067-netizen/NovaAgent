import React from "react";
import { useTranslation } from "react-i18next";
import { Sparkles } from "lucide-react";
import { I18nKey } from "#/i18n/declaration";
import { useProviderModels } from "#/hooks/query/use-provider-models";
import { useSearchProviders } from "#/hooks/query/use-search-providers";
import { useOpenRouterFreeModels } from "#/hooks/query/use-openrouter-free-models";
import { cn } from "#/utils/utils";
import { statusToneBannerClassName } from "#/utils/status-tone-classes";

interface FreeModelQuickPickProps {
  currentModel?: string;
  isDisabled?: boolean;
  onSelect: (model: string) => void;
}

const OPENHANDS_PROVIDER = "openhands";
const OPENROUTER_PROVIDER = "openrouter";

// Local agent-servers carry no free/default metadata (see ConfigService), so
// fall back to the models PANUPHAN AI ships as free defaults when the backend reports
// none. Order matters: the first entry is the default pick.
const FALLBACK_FREE_MODEL_IDS = [
  "openhands/glm-5.2",
  "openhands/deepseek-v4-flash",
  "openhands/qwen3-coder",
];

const chipClassName = (isActive: boolean, isDisabled?: boolean) =>
  cn(
    "rounded-full border px-3 py-1.5 text-xs transition-colors",
    isActive
      ? statusToneBannerClassName.warning
      : "border-border text-foreground/80 hover:border-foreground/40 hover:text-foreground",
    isDisabled && "cursor-not-allowed opacity-50",
  );

function ChipRow({
  models,
  currentModel,
  isDisabled,
  onSelect,
  testIdPrefix,
}: {
  models: { id: string; label: string }[];
  currentModel?: string;
  isDisabled?: boolean;
  onSelect: (model: string) => void;
  testIdPrefix: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {models.map((model) => {
        const isActive = currentModel === model.id;
        return (
          <button
            key={model.id}
            type="button"
            disabled={isDisabled}
            aria-pressed={isActive}
            data-testid={`${testIdPrefix}-${model.id}`}
            onClick={() => onSelect(model.id)}
            className={chipClassName(isActive, isDisabled)}
          >
            {model.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * One-tap access to free models: the provider-managed ones this backend
 * reports, then OpenRouter's free catalogue. Someone who has never configured
 * a model should be able to pick one here and start a conversation.
 */
export function FreeModelQuickPick({
  currentModel,
  isDisabled,
  onSelect,
}: FreeModelQuickPickProps) {
  const { t } = useTranslation("openhands");
  const { data: models = [] } = useProviderModels(OPENHANDS_PROVIDER);
  const { data: providers = [] } = useSearchProviders();
  const { data: openRouterFreeModels = [] } = useOpenRouterFreeModels();

  const freeModels = React.useMemo(() => {
    // `default` is a recommendation flag, not a price one: a default model can
    // still require a key, so only `free` may surface here.
    const reported = models.filter((model) => model.free);
    if (reported.length > 0) {
      const sorted = [...reported].sort((a, b) => a.name.localeCompare(b.name));
      const preferred = sorted.find((model) => model.default) ?? sorted[0];
      return [preferred, ...sorted.filter((model) => model !== preferred)];
    }

    return FALLBACK_FREE_MODEL_IDS.flatMap((id) => {
      const match = models.find(
        (model) => `${OPENHANDS_PROVIDER}/${model.name}` === id,
      );
      return match ? [match] : [];
    });
  }, [models]);

  // An OpenRouter model is only worth offering when this backend actually
  // routes the provider; otherwise the pick would not resolve to a real model.
  const openRouterAvailable = providers.some(
    (provider) => provider.name === OPENROUTER_PROVIDER,
  );
  const openRouterModels = React.useMemo(
    () =>
      openRouterAvailable
        ? openRouterFreeModels.map((model) => ({
            id: `${OPENROUTER_PROVIDER}/${model.id}`,
            label: model.name,
          }))
        : [],
    [openRouterAvailable, openRouterFreeModels],
  );

  if (freeModels.length === 0 && openRouterModels.length === 0) return null;

  return (
    <section
      className="flex flex-col gap-3 rounded-xl border border-border/60 bg-surface/40 p-3"
      data-testid="free-model-quick-pick"
    >
      <header className="flex items-start gap-2">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">
            {t(I18nKey.SETTINGS$LLM_FREE_QUICK_PICK_LABEL)}
          </span>
          <span className="text-xs text-foreground/60">
            {t(I18nKey.SETTINGS$LLM_FREE_QUICK_PICK_HINT)}
          </span>
        </div>
      </header>

      {freeModels.length > 0 && (
        <ChipRow
          models={freeModels.map((model) => ({
            id: `${OPENHANDS_PROVIDER}/${model.name}`,
            label: model.name,
          }))}
          currentModel={currentModel}
          isDisabled={isDisabled}
          onSelect={onSelect}
          testIdPrefix="free-model-chip"
        />
      )}

      {openRouterModels.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-border/60 pt-3">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-xs font-medium">
              {t(I18nKey.SETTINGS$LLM_FREE_OPENROUTER_LABEL, {
                count: openRouterModels.length,
              })}
            </span>
            <span className="text-2xs text-foreground/50">
              {t(I18nKey.SETTINGS$LLM_FREE_OPENROUTER_HINT)}
            </span>
          </div>
          <ChipRow
            models={openRouterModels}
            currentModel={currentModel}
            isDisabled={isDisabled}
            onSelect={onSelect}
            testIdPrefix="openrouter-free-model-chip"
          />
        </div>
      )}
    </section>
  );
}
