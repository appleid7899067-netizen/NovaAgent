import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Check, CloudCog, RefreshCw, TriangleAlert } from "lucide-react";
import {
  CloudGatewayError,
  fetchCloudGatewayModels,
  readCloudGatewayToken,
  writeCloudGatewayToken,
} from "#/api/cloud-gateway/client";
import type { ProviderModel } from "#/api/cloud-gateway/provider-adapters";
import type { ProviderId } from "#/api/cloud-gateway/provider-registry";
import { BrandButton } from "#/components/features/settings/brand-button";
import { SettingsInput } from "#/components/features/settings/settings-input";
import { CLOUD_GATEWAY_QUERY_KEYS } from "#/hooks/query/query-keys";
import { useCloudGatewayStatus } from "#/hooks/query/use-cloud-gateway";
import { I18nKey } from "#/i18n/declaration";
import { Typography } from "#/ui/typography";
import { cn } from "#/utils/utils";
import { CloudGatewayProviderCard } from "./provider-card";
import {
  CloudGatewayRouteTester,
  type CloudGatewayChatModelOption,
} from "./route-tester";

/**
 * Settings → Cloud Gateway: the UI half of the server proxy. Shows which
 * providers the server has credentials for, loads their model lists through
 * the proxy, and routes a test prompt across the discovered models.
 */
export function CloudGatewaySettings() {
  const { t } = useTranslation("openhands");
  const queryClient = useQueryClient();
  const statusQuery = useCloudGatewayStatus();

  const [tokenDraft, setTokenDraft] = React.useState("");
  const [hasStoredToken, setHasStoredToken] = React.useState(() =>
    Boolean(readCloudGatewayToken()),
  );
  const [modelsByProvider, setModelsByProvider] = React.useState<
    Partial<Record<ProviderId, ProviderModel[]>>
  >({});
  const [loadingProvider, setLoadingProvider] =
    React.useState<ProviderId | null>(null);
  const [modelErrors, setModelErrors] = React.useState<
    Partial<Record<ProviderId, string>>
  >({});

  const statusError =
    statusQuery.error instanceof CloudGatewayError ? statusQuery.error : null;
  const needsToken = statusError?.code === "unauthorized";
  const gatewayDisabled = statusError?.code === "gateway_disabled";
  const data = statusQuery.data;

  const applyToken = (value: string) => {
    writeCloudGatewayToken(value);
    setHasStoredToken(Boolean(value.trim()));
    setTokenDraft("");
    setModelsByProvider({});
    setModelErrors({});
    void queryClient.invalidateQueries({
      queryKey: CLOUD_GATEWAY_QUERY_KEYS.status,
    });
  };

  const handleTokenSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    applyToken(tokenDraft);
  };

  const loadModels = async (provider: ProviderId) => {
    setLoadingProvider(provider);
    setModelErrors((previous) => ({ ...previous, [provider]: undefined }));
    try {
      const models = await queryClient.fetchQuery({
        queryKey: CLOUD_GATEWAY_QUERY_KEYS.models(provider),
        queryFn: ({ signal }) => fetchCloudGatewayModels(provider, signal),
        retry: false,
        staleTime: 60_000,
      });
      setModelsByProvider((previous) => ({ ...previous, [provider]: models }));
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Cloud Gateway model listing failed.";
      setModelErrors((previous) => ({ ...previous, [provider]: message }));
    } finally {
      setLoadingProvider(null);
    }
  };

  const chatModels = React.useMemo<CloudGatewayChatModelOption[]>(() => {
    if (!data) return [];
    const options: CloudGatewayChatModelOption[] = [];
    for (const provider of data.providers) {
      if (!provider.supportsChat || !provider.configured) continue;
      for (const model of modelsByProvider[provider.id] ?? []) {
        if (model.capabilities && !model.capabilities.includes("chat"))
          continue;
        options.push({
          provider: provider.id,
          providerName: provider.name,
          model: model.id,
          name: model.name || model.id,
          capabilities: model.capabilities,
        });
      }
    }
    return options;
  }, [data, modelsByProvider]);

  const connectedCount = data?.health.configuredProviders.length ?? 0;
  const readyProviderIds = new Set(
    (data?.providers ?? [])
      .filter((provider) => provider.supportsChat && provider.configured)
      .map((provider) => provider.id),
  );
  const showTokenForm =
    needsToken ||
    gatewayDisabled ||
    Boolean(data?.health.authRequired) ||
    hasStoredToken;

  let tone: "success" | "warning" | "neutral" = "neutral";
  let statusTitle = "";
  let statusHint = "";
  if (data) {
    tone = "success";
    statusTitle = t(I18nKey.CLOUD_GATEWAY$CONNECTED, {
      count: connectedCount,
    });
  } else if (needsToken) {
    tone = "warning";
    statusTitle = t(I18nKey.CLOUD_GATEWAY$TOKEN_REQUIRED);
  } else if (gatewayDisabled) {
    tone = "warning";
    statusTitle = t(I18nKey.CLOUD_GATEWAY$DISABLED);
    statusHint = t(I18nKey.CLOUD_GATEWAY$DISABLED_HINT);
  } else if (statusQuery.isError) {
    tone = "warning";
    statusTitle = t(I18nKey.CLOUD_GATEWAY$UNAVAILABLE);
    statusHint = t(I18nKey.CLOUD_GATEWAY$UNAVAILABLE_HINT);
  }

  return (
    <div data-testid="cloud-gateway-settings" className="flex flex-col gap-5">
      {statusQuery.isPending ? (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-raised/40 p-4 text-sm text-text-secondary">
          <RefreshCw aria-hidden className="size-4 animate-spin" />
          <span>{t(I18nKey.CLOUD_GATEWAY$NAV_LABEL)}</span>
        </div>
      ) : (
        <section
          role="status"
          data-testid="cloud-gateway-status"
          className="flex items-start gap-3 rounded-xl border border-border bg-surface-raised/40 p-4"
        >
          <span
            aria-hidden
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg border",
              tone === "success" &&
                "border-feedback-success/30 bg-feedback-success/10 text-feedback-success",
              tone === "warning" &&
                "border-feedback-warning/30 bg-feedback-warning/10 text-feedback-warning",
              tone === "neutral" &&
                "border-border bg-base-secondary text-text-secondary",
            )}
          >
            {tone === "success" ? (
              <Check className="size-4" />
            ) : (
              <CloudCog className="size-4" />
            )}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-sm font-medium text-contrast">{statusTitle}</p>
            {statusHint ? (
              <p className="text-sm leading-5 text-text-secondary">
                {statusHint}
              </p>
            ) : null}
          </div>
          {tone === "warning" ? (
            <TriangleAlert
              aria-hidden
              className="size-4 shrink-0 text-feedback-warning"
            />
          ) : null}
        </section>
      )}

      {showTokenForm ? (
        <form
          onSubmit={handleTokenSubmit}
          className="flex flex-col gap-3 rounded-xl border border-border bg-base-secondary p-4"
        >
          <SettingsInput
            label={t(I18nKey.CLOUD_GATEWAY$TOKEN_LABEL)}
            name="cloud-gateway-access-token"
            type="password"
            value={tokenDraft}
            placeholder={t(I18nKey.CLOUD_GATEWAY$TOKEN_PLACEHOLDER)}
            onChange={setTokenDraft}
          />
          <div className="flex flex-wrap items-center gap-2">
            <BrandButton
              type="submit"
              variant="secondary"
              isDisabled={!tokenDraft.trim()}
            >
              {t(I18nKey.CLOUD_GATEWAY$TOKEN_SAVE)}
            </BrandButton>
            {hasStoredToken ? (
              <BrandButton
                type="button"
                variant="tertiary"
                onClick={() => applyToken("")}
              >
                {t(I18nKey.CLOUD_GATEWAY$TOKEN_CLEAR)}
              </BrandButton>
            ) : null}
          </div>
        </form>
      ) : null}

      {data ? (
        <section className="flex flex-col gap-3">
          <Typography.H3>
            {t(I18nKey.CLOUD_GATEWAY$PROVIDERS_TITLE)}
          </Typography.H3>
          <ul className="flex flex-col gap-2">
            {data.providers.map((provider) => (
              <li key={provider.id}>
                <CloudGatewayProviderCard
                  provider={provider}
                  models={modelsByProvider[provider.id]}
                  isLoadingModels={loadingProvider === provider.id}
                  errorMessage={modelErrors[provider.id]}
                  onLoadModels={() => {
                    void loadModels(provider.id);
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {data && readyProviderIds.size > 0 ? (
        <CloudGatewayRouteTester models={chatModels} />
      ) : null}
    </div>
  );
}
