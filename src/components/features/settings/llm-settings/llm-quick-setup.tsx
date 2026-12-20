import React from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, Check, KeyRound, Sparkles } from "lucide-react";
import { I18nKey } from "#/i18n/declaration";
import { useSettings } from "#/hooks/query/use-settings";
import { useSaveSettings } from "#/hooks/mutation/use-save-settings";
import { useSearchProviders } from "#/hooks/query/use-search-providers";
import { useProviderModels } from "#/hooks/query/use-provider-models";
import { useActiveBackend } from "#/contexts/active-backend-context";
import { SettingsInput } from "#/components/features/settings/settings-input";
import { BrandButton } from "#/components/features/settings/brand-button";
import { HelpLink } from "#/ui/help-link";
import { mapProvider } from "#/utils/map-provider";
import { extractModelAndProvider } from "#/utils/extract-model-and-provider";
import { cn } from "#/utils/utils";
import {
  displayErrorToast,
  displaySuccessToast,
} from "#/utils/custom-toast-handlers";
import { LLM_AUTH_TYPE_API_KEY } from "#/constants/llm-subscription";

const RECOMMENDED_PROVIDERS = [
  "openhands",
  "openai",
  "anthropic",
  "gemini",
  "openrouter",
];

const PROVIDER_DESCRIPTION_KEY: Record<string, I18nKey> = {
  openhands: I18nKey.PANUPHAN$DESC_OPENHANDS,
  openai: I18nKey.PANUPHAN$DESC_OPENAI,
  anthropic: I18nKey.PANUPHAN$DESC_ANTHROPIC,
  gemini: I18nKey.PANUPHAN$DESC_GEMINI,
  openrouter: I18nKey.PANUPHAN$DESC_OPENROUTER,
};

const providerInitial = (name: string) =>
  mapProvider(name).trim().charAt(0).toUpperCase() || "?";

const modelIdFor = (provider: string, model: string) =>
  provider === "openai" ? model : `${provider}/${model}`;

export function LlmQuickSetup() {
  const { t } = useTranslation("openhands");
  const { backend } = useActiveBackend();
  const isCloud = backend.kind === "cloud";

  const { data: settings } = useSettings();
  const { mutate: saveSettings, isPending } = useSaveSettings();

  const currentModel = settings?.llm_model ?? "";
  const initial = React.useMemo(
    () => extractModelAndProvider(currentModel),
    [currentModel],
  );

  const [provider, setProvider] = React.useState<string | null>(
    initial.provider || null,
  );
  const [model, setModel] = React.useState<string | null>(
    initial.model || null,
  );
  const [apiKey, setApiKey] = React.useState("");
  const [showAllProviders, setShowAllProviders] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    setProvider(initial.provider || null);
    setModel(initial.model || null);
  }, [initial.provider, initial.model]);

  const { data: providers = [] } = useSearchProviders();
  const { data: models = [], isLoading: isLoadingModels } =
    useProviderModels(provider);

  const verifiedProviders = React.useMemo(
    () => providers.filter((item) => item.verified),
    [providers],
  );
  const recommended = React.useMemo(
    () =>
      RECOMMENDED_PROVIDERS.flatMap((name) => {
        const match = verifiedProviders.find(
          (item) => item.name.toLowerCase() === name,
        );
        return match ? [match] : [];
      }),
    [verifiedProviders],
  );
  const visibleProviders = showAllProviders ? verifiedProviders : recommended;

  const selectableModels = React.useMemo(() => {
    const verified = models.filter((item) => item.verified);
    return verified.length > 0 ? verified : models;
  }, [models]);

  const defaultModel = React.useMemo(() => {
    const preferred = selectableModels.find((item) => item.default);
    return (preferred ?? selectableModels[0])?.name ?? null;
  }, [selectableModels]);

  const selectProvider = (name: string) => {
    setSaved(false);
    setProvider(name);
    if (name !== provider) setModel(null);
  };

  React.useEffect(() => {
    if (provider && !model && defaultModel) setModel(defaultModel);
  }, [defaultModel, model, provider]);

  const providerChanged = Boolean(
    provider && initial.provider && provider !== initial.provider,
  );
  const needsKey = provider !== "openhands" || !isCloud;
  const canSave = Boolean(provider && model) && !isPending;

  const handleSave = () => {
    if (!provider || !model) return;
    const trimmedKey = apiKey.trim();
    saveSettings(
      {
        agent_settings_diff: {
          llm: {
            model: modelIdFor(provider, model),
            auth_type: LLM_AUTH_TYPE_API_KEY,
            subscription_vendor: null,
            ...(trimmedKey ? { api_key: trimmedKey } : {}),
            ...(providerChanged ? { base_url: "" } : {}),
          },
        },
      },
      {
        onSuccess: () => {
          setApiKey("");
          setSaved(true);
          displaySuccessToast(t(I18nKey.SETTINGS$SAVED_WARNING));
        },
        onError: () => displayErrorToast(t(I18nKey.ERROR$GENERIC)),
      },
    );
  };

  const steps = [
    t(I18nKey.PANUPHAN$STEP_PROVIDER),
    t(I18nKey.PANUPHAN$STEP_MODEL_KEY),
    t(I18nKey.PANUPHAN$STEP_READY),
  ];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-surface p-6">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-4">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-surface-raised px-2.5 py-1 text-3xs font-medium text-muted">
            <Sparkles className="size-3" aria-hidden />
            {t(I18nKey.PANUPHAN$LLM_SETUP_TITLE)}
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold text-foreground">
              {t(I18nKey.PANUPHAN$LLM_SETUP_HEADING)}
            </h2>
            <p className="text-sm text-muted">
              {t(I18nKey.PANUPHAN$LLM_SETUP_SUBTITLE)}
            </p>
          </div>
          <ol className="flex flex-wrap items-center gap-2">
            {steps.map((step, index) => (
              <li key={step} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-foreground">
                  <span className="flex size-4 items-center justify-center rounded-full bg-primary text-3xs text-on-accent">
                    {index + 1}
                  </span>
                  {step}
                </span>
                {index < steps.length - 1 ? (
                  <ArrowRight className="size-3 text-muted" aria-hidden />
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </header>

      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            {t(I18nKey.PANUPHAN$STEP_PROVIDER)}
          </h3>
          {recommended.length < verifiedProviders.length ? (
            <button
              type="button"
              className="text-xs text-muted underline-offset-4 hover:text-foreground hover:underline"
              onClick={() => setShowAllProviders((value) => !value)}
            >
              {showAllProviders
                ? t(I18nKey.PANUPHAN$SHOW_LESS_PROVIDERS)
                : t(I18nKey.PANUPHAN$SHOW_ALL_PROVIDERS)}
            </button>
          ) : null}
        </div>
        <div
          role="radiogroup"
          aria-label={t(I18nKey.LLM$PROVIDER)}
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          {visibleProviders.map((item) => {
            const isActive = item.name === provider;
            return (
              <button
                key={item.name}
                type="button"
                role="radio"
                aria-checked={isActive}
                data-testid={`llm-provider-card-${item.name}`}
                onClick={() => selectProvider(item.name)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                  isActive
                    ? "border-primary bg-primary/5"
                    : "border-border bg-surface-raised/40 hover:border-foreground/30",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold",
                    isActive
                      ? "bg-primary text-on-accent"
                      : "bg-surface text-foreground",
                  )}
                >
                  {providerInitial(item.name)}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                    {mapProvider(item.name)}
                    {item.name === "openhands" ? (
                      <span className="rounded-full border border-warning/40 px-1.5 py-0.5 text-3xs text-warning">
                        {t(I18nKey.PANUPHAN$FREE_BADGE)}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-xs text-muted">
                    {t(
                      PROVIDER_DESCRIPTION_KEY[item.name] ??
                        I18nKey.PANUPHAN$DESC_OTHER,
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6">
        <h3 className="text-sm font-semibold text-foreground">
          {t(I18nKey.PANUPHAN$STEP_MODEL_KEY)}
        </h3>
        <div className="flex flex-col gap-2">
          <label
            htmlFor="llm-quick-model"
            className="text-sm font-medium text-foreground"
          >
            {t(I18nKey.PANUPHAN$MODEL)}
          </label>
          <select
            id="llm-quick-model"
            data-testid="llm-quick-model"
            className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground disabled:opacity-50"
            value={model ?? ""}
            disabled={
              !provider || isLoadingModels || selectableModels.length === 0
            }
            onChange={(event) => {
              setSaved(false);
              setModel(event.target.value || null);
            }}
          >
            {isLoadingModels ? (
              <option value="">{t(I18nKey.HOME$LOADING)}</option>
            ) : null}
            {!isLoadingModels && selectableModels.length === 0 ? (
              <option value="">{t(I18nKey.PANUPHAN$NO_MODELS)}</option>
            ) : null}
            {selectableModels.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {needsKey ? (
          <div className="flex flex-col gap-2">
            <SettingsInput
              testId="llm-quick-api-key"
              label={t(I18nKey.SETTINGS_FORM$API_KEY)}
              type="password"
              className="w-full"
              value={apiKey}
              placeholder={
                settings?.llm_api_key_set
                  ? t(I18nKey.PANUPHAN$KEY_ALREADY_SET)
                  : ""
              }
              onChange={(value) => {
                setSaved(false);
                setApiKey(value);
              }}
              startContent={
                <KeyRound className="size-4 text-muted" aria-hidden />
              }
            />
            <HelpLink
              testId="llm-quick-api-key-help"
              text={t(I18nKey.SETTINGS$DONT_KNOW_API_KEY)}
              linkText={t(I18nKey.SETTINGS$CLICK_FOR_INSTRUCTIONS)}
              href="https://docs.openhands.dev/usage/local-setup#getting-an-api-key"
            />
          </div>
        ) : null}
      </section>

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <Link
            to="/settings/llm/advanced"
            className="inline-flex items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline"
          >
            {t(I18nKey.PANUPHAN$ADVANCED_LINK)}
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
          <span className="text-xs text-muted">
            {t(I18nKey.PANUPHAN$ADVANCED_HINT)}
          </span>
        </div>
        <BrandButton
          testId="llm-quick-save"
          type="button"
          variant="primary"
          isDisabled={!canSave}
          aria-busy={isPending}
          onClick={handleSave}
          startContent={
            saved ? <Check className="size-4" aria-hidden /> : undefined
          }
        >
          {saved
            ? t(I18nKey.PANUPHAN$CONNECTED)
            : t(I18nKey.PANUPHAN$SAVE_CONNECT)}
        </BrandButton>
      </div>
    </div>
  );
}
