import * as React from "react";
import { useTranslation } from "react-i18next";
import { Send } from "lucide-react";
import type {
  CloudGatewayChatCandidate,
  CloudGatewayChatRequest,
} from "#/api/cloud-gateway/client";
import type { ProviderId } from "#/api/cloud-gateway/provider-registry";
import { BrandButton } from "#/components/features/settings/brand-button";
import { Typography } from "#/ui/typography";
import { I18nKey } from "#/i18n/declaration";
import { useCloudGatewayChat } from "#/hooks/query/use-cloud-gateway";
import {
  formControlFieldClassName,
  formControlMultilineFieldClassName,
} from "#/utils/form-control-classes";

export interface CloudGatewayChatModelOption {
  provider: ProviderId;
  providerName: string;
  model: string;
  name: string;
  capabilities?: string[];
}

interface CloudGatewayRouteTesterProps {
  models: CloudGatewayChatModelOption[];
}

function optionValue(option: CloudGatewayChatModelOption): string {
  return `${option.provider}:${option.model}`;
}

function parseOptionValue(
  value: string,
): { provider: ProviderId; model: string } | null {
  const separator = value.indexOf(":");
  if (separator <= 0) return null;
  return {
    provider: value.slice(0, separator) as ProviderId,
    model: value.slice(separator + 1),
  };
}

/**
 * Sends one prompt through the gateway proxy. The chosen model is candidate
 * #1; other discovered chat models follow as bounded failover candidates, so
 * this exercises the same routing path the proxy uses in production.
 */
export function CloudGatewayRouteTester({
  models,
}: CloudGatewayRouteTesterProps) {
  const { t } = useTranslation("openhands");
  const chatMutation = useCloudGatewayChat();
  const [selectedValue, setSelectedValue] = React.useState("");
  const [prompt, setPrompt] = React.useState("");

  const grouped = React.useMemo(() => {
    const byProvider = new Map<
      ProviderId,
      { providerName: string; options: CloudGatewayChatModelOption[] }
    >();
    for (const option of models) {
      const group = byProvider.get(option.provider) ?? {
        providerName: option.providerName,
        options: [],
      };
      group.options.push(option);
      byProvider.set(option.provider, group);
    }
    return [...byProvider.entries()];
  }, [models]);

  const selectedOption = React.useMemo(
    () => models.find((option) => optionValue(option) === selectedValue),
    [models, selectedValue],
  );

  const canSend = Boolean(selectedOption) && prompt.trim().length > 0;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const primary = selectedOption;
    if (!primary || !canSend || chatMutation.isPending) return;

    const candidates: CloudGatewayChatCandidate[] = [
      {
        provider: primary.provider,
        model: primary.model,
        priority: 0,
        capabilities: primary.capabilities,
      },
    ];
    for (const option of models) {
      if (candidates.length >= 8) break;
      if (optionValue(option) === optionValue(primary)) continue;
      candidates.push({
        provider: option.provider,
        model: option.model,
        priority: candidates.length,
        capabilities: option.capabilities,
      });
    }

    const request: CloudGatewayChatRequest = {
      messages: [{ role: "user", content: prompt.trim() }],
      candidates,
      maxAttempts: 3,
      maxTokens: 512,
    };
    chatMutation.mutate({ request });
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Typography.H3>{t(I18nKey.CLOUD_GATEWAY$TEST_TITLE)}</Typography.H3>
        <p className="text-sm leading-5 text-text-secondary">
          {t(I18nKey.CLOUD_GATEWAY$TEST_HINT)}
        </p>
      </div>

      {models.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-sm leading-5 text-text-secondary">
          {t(I18nKey.CLOUD_GATEWAY$TEST_MODEL_EMPTY)}
        </p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 rounded-xl border border-border bg-base-secondary p-4"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="cloud-gateway-test-model"
              className="text-sm font-medium text-contrast"
            >
              {t(I18nKey.CLOUD_GATEWAY$TEST_MODEL_LABEL)}
            </label>
            <select
              id="cloud-gateway-test-model"
              value={selectedValue}
              onChange={(event) => setSelectedValue(event.target.value)}
              className={formControlFieldClassName}
            >
              <option value="">
                {t(I18nKey.CLOUD_GATEWAY$TEST_MODEL_PLACEHOLDER)}
              </option>
              {grouped.map(([providerId, group]) => (
                <optgroup key={providerId} label={group.providerName}>
                  {group.options.map((option) => (
                    <option
                      key={optionValue(option)}
                      value={optionValue(option)}
                    >
                      {option.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="cloud-gateway-test-prompt"
              className="text-sm font-medium text-contrast"
            >
              {t(I18nKey.CLOUD_GATEWAY$TEST_PROMPT_LABEL)}
            </label>
            <textarea
              id="cloud-gateway-test-prompt"
              rows={3}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={t(I18nKey.CLOUD_GATEWAY$TEST_PROMPT_PLACEHOLDER)}
              className={formControlMultilineFieldClassName}
            />
          </div>

          <BrandButton
            type="submit"
            variant="secondary"
            isDisabled={!canSend || chatMutation.isPending}
            aria-busy={chatMutation.isPending}
            className="self-start"
            startContent={<Send aria-hidden className="size-4" />}
          >
            {chatMutation.isPending
              ? t(I18nKey.CLOUD_GATEWAY$TEST_SENDING)
              : t(I18nKey.CLOUD_GATEWAY$TEST_SEND)}
          </BrandButton>
        </form>
      )}

      {chatMutation.data ? (
        <div
          aria-live="polite"
          data-testid="cloud-gateway-test-result"
          className="flex flex-col gap-2 rounded-xl border border-border bg-surface-raised/50 p-4"
        >
          <p className="text-xs text-text-secondary">
            {t(I18nKey.CLOUD_GATEWAY$TEST_ANSWERED_BY, {
              provider: chatMutation.data.provider,
              model: chatMutation.data.model,
            })}
          </p>
          {chatMutation.data.text ? (
            <p className="whitespace-pre-wrap text-sm leading-5.5 text-contrast">
              {chatMutation.data.text}
            </p>
          ) : null}
        </div>
      ) : null}

      {chatMutation.error ? (
        <div
          role="alert"
          data-testid="cloud-gateway-test-error"
          className="flex flex-col gap-1 rounded-xl border border-feedback-error/40 bg-feedback-error/10 p-4"
        >
          <p className="text-sm font-medium text-feedback-error">
            {t(I18nKey.CLOUD_GATEWAY$TEST_FAILED)}
          </p>
          {chatMutation.error instanceof Error ? (
            <p className="text-xs leading-5 text-text-secondary">
              {chatMutation.error.message}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
