import { useTranslation } from "react-i18next";
import { RefreshCw } from "lucide-react";
import type { ProviderModel } from "#/api/cloud-gateway/provider-adapters";
import type { CloudGatewayProviderStatus } from "#/api/cloud-gateway/client";
import { BrandButton } from "#/components/features/settings/brand-button";
import { I18nKey } from "#/i18n/declaration";
import { cn } from "#/utils/utils";

interface CloudGatewayProviderCardProps {
  provider: CloudGatewayProviderStatus;
  models: ProviderModel[] | undefined;
  isLoadingModels: boolean;
  errorMessage: string | undefined;
  onLoadModels: () => void;
}

/** One provider in the Cloud Gateway catalog: readiness, endpoint and models. */
export function CloudGatewayProviderCard({
  provider,
  models,
  isLoadingModels,
  errorMessage,
  onLoadModels,
}: CloudGatewayProviderCardProps) {
  const { t } = useTranslation("openhands");
  const ready =
    provider.supportsChat && provider.configured && Boolean(provider.baseUrl);

  const statusLabel = !provider.supportsChat
    ? t(I18nKey.CLOUD_GATEWAY$PROVIDER_RUNTIME)
    : ready
      ? t(I18nKey.CLOUD_GATEWAY$PROVIDER_READY)
      : t(I18nKey.CLOUD_GATEWAY$PROVIDER_NOT_READY);

  return (
    <article
      data-testid={`cloud-gateway-provider-${provider.id}`}
      className="flex flex-col gap-3 rounded-xl border border-border bg-base-secondary p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <span
              aria-hidden
              className={cn(
                "size-2 shrink-0 rounded-full",
                ready ? "bg-feedback-success" : "bg-muted",
              )}
            />
            <h4 className="text-sm font-medium text-contrast">
              {provider.name}
            </h4>
          </div>
          <p className="text-xs leading-5 text-text-secondary">{statusLabel}</p>
        </div>
        {provider.supportsModelListing && ready ? (
          <BrandButton
            type="button"
            variant="secondary"
            onClick={onLoadModels}
            isDisabled={isLoadingModels}
            aria-busy={isLoadingModels}
            startContent={
              <RefreshCw
                aria-hidden
                className={cn("size-4", isLoadingModels && "animate-spin")}
              />
            }
          >
            {t(I18nKey.CLOUD_GATEWAY$PROVIDER_LOAD_MODELS)}
          </BrandButton>
        ) : null}
      </div>

      {provider.baseUrl ? (
        <code className="w-fit max-w-full truncate rounded-md bg-surface-raised px-2 py-1 font-mono text-xs text-text-secondary">
          {provider.baseUrl}
        </code>
      ) : null}

      {provider.supportsChat && !ready ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-text-tertiary">
            {t(I18nKey.CLOUD_GATEWAY$PROVIDER_ENV_LABEL)}
          </span>
          <div className="flex flex-wrap gap-1.5">
            <code className="rounded-md bg-surface-raised px-2 py-1 font-mono text-xs text-text-secondary">
              {provider.apiKeyEnvKey}
            </code>
            {provider.requiresBaseUrl ? (
              <code className="rounded-md bg-surface-raised px-2 py-1 font-mono text-xs text-text-secondary">
                {provider.baseUrlEnvKey}
              </code>
            ) : null}
          </div>
          {provider.baseUrlError ? (
            <p className="text-xs leading-5 text-feedback-error">
              {provider.baseUrlError}
            </p>
          ) : null}
        </div>
      ) : null}

      {models ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-text-secondary">
            {t(I18nKey.CLOUD_GATEWAY$PROVIDER_MODELS_COUNT, {
              count: models.length,
            })}
          </p>
          {models.length > 0 ? (
            <ul className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
              {models.slice(0, 80).map((model) => (
                <li key={model.id}>
                  <code className="rounded-md border border-border-subtle bg-surface-raised px-1.5 py-0.5 font-mono text-xs text-text-secondary">
                    {model.id}
                  </code>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted">
              {t(I18nKey.CLOUD_GATEWAY$PROVIDER_MODELS_EMPTY)}
            </p>
          )}
        </div>
      ) : null}

      {errorMessage ? (
        <div role="alert" className="flex flex-col gap-1">
          <p className="text-xs font-medium text-feedback-error">
            {t(I18nKey.CLOUD_GATEWAY$PROVIDER_MODELS_FAILED)}
          </p>
          <p className="text-xs leading-5 text-text-secondary">
            {errorMessage}
          </p>
        </div>
      ) : null}
    </article>
  );
}
