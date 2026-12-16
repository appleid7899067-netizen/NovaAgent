import React from "react";
import { useTranslation } from "react-i18next";
import { cn } from "#/utils/utils";

export type ProviderId =
  | "openhands-free"
  | "openai"
  | "anthropic"
  | "google"
  | "openrouter"
  | "xai"
  | "deepseek"
  | "ollama"
  | string;

export interface ProviderCardInfo {
  id: ProviderId;
  name: string;
  /** True when this provider does not require a user API key */
  isFree?: boolean;
  /** True when credentials are already saved */
  isConfigured?: boolean;
  description?: string;
  logoLabel?: string;
}

const DEFAULT_PROVIDERS: ProviderCardInfo[] = [
  {
    id: "openhands-free",
    name: "Free OpenHands",
    isFree: true,
    isConfigured: true,
    description: "โมเดลฟรีหลักของ Nova · ไม่ต้องใส่ API Key",
    logoLabel: "OH",
  },
  {
    id: "openai",
    name: "OpenAI",
    description: "GPT series",
    logoLabel: "O",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    description: "Claude series",
    logoLabel: "A",
  },
  {
    id: "google",
    name: "Google",
    description: "Gemini series",
    logoLabel: "G",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    description: "หลายค่ายในที่เดียว",
    logoLabel: "OR",
  },
  {
    id: "xai",
    name: "xAI / Grok",
    description: "Grok models",
    logoLabel: "X",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    description: "DeepSeek models",
    logoLabel: "D",
  },
  {
    id: "ollama",
    name: "Ollama / Local",
    description: "รันบนเครื่อง · ใส่ Base URL",
    logoLabel: "OL",
  },
];

interface ProviderCredentialsProps {
  providers?: ProviderCardInfo[];
  selectedProviderId?: ProviderId | null;
  isDisabled?: boolean;
  onSelectProvider?: (id: ProviderId) => void;
  onConfigureProvider?: (id: ProviderId) => void;
  onAddProvider?: () => void;
  className?: string;
}

/**
 * CowAgent-style provider credential cards.
 * Free OpenHands stays on top and does not require a key.
 */
export function ProviderCredentials({
  providers = DEFAULT_PROVIDERS,
  selectedProviderId,
  isDisabled,
  onSelectProvider,
  onConfigureProvider,
  onAddProvider,
  className,
}: ProviderCredentialsProps) {
  const { t } = useTranslation("openhands");

  return (
    <section
      className={cn("rounded-xl border border-border bg-background p-5", className)}
      data-testid="provider-credentials"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Provider Credentials
          </h2>
          <p className="mt-0.5 text-sm text-foreground/60">
            ใส่ API Key ครั้งเดียว ใช้ร่วมกันได้หลายโมเดล
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {providers.map((provider) => {
          const isSelected = selectedProviderId === provider.id;
          const isFree = Boolean(provider.isFree);
          const isConfigured = Boolean(provider.isConfigured) || isFree;

          return (
            <button
              key={provider.id}
              type="button"
              disabled={isDisabled}
              data-testid={`provider-card-${provider.id}`}
              onClick={() => {
                onSelectProvider?.(provider.id);
                if (!isFree) onConfigureProvider?.(provider.id);
              }}
              className={cn(
                "flex flex-col items-start rounded-xl border p-4 text-left transition-colors",
                isSelected
                  ? "border-[var(--nova-accent,#8b7cf6)] bg-[var(--nova-accent,#8b7cf6)]/5"
                  : "border-border hover:border-foreground/30",
                isFree && "ring-1 ring-emerald-500/30",
                isDisabled && "cursor-not-allowed opacity-50",
              )}
            >
              <div className="flex w-full items-center gap-3">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                    isFree
                      ? "bg-emerald-500/15 text-emerald-600"
                      : "bg-foreground/5 text-foreground/70",
                  )}
                >
                  {provider.logoLabel ?? provider.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-foreground">
                      {provider.name}
                    </span>
                    {isFree && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
                        ฟรี
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-foreground/55">
                    {provider.description ??
                      (isConfigured ? "ตั้งค่าแล้ว" : "ยังไม่ได้ใส่ API Key")}
                  </p>
                </div>
                <span
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    isConfigured ? "bg-emerald-500" : "bg-foreground/20",
                  )}
                  title={isConfigured ? "configured" : "not configured"}
                />
              </div>

              {!isFree && (
                <span className="mt-3 text-xs text-foreground/50">
                  {isConfigured ? "แก้ไข Key" : "ตั้งค่า Key"}
                </span>
              )}
              {isFree && (
                <span className="mt-3 text-xs text-emerald-600">
                  ใช้ได้ทันที · ไม่ต้องใส่ Key
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          disabled={isDisabled}
          data-testid="provider-card-add"
          onClick={onAddProvider}
          className={cn(
            "flex min-h-[88px] items-center justify-center rounded-xl border border-dashed border-border p-4 text-sm text-foreground/55 transition-colors hover:border-foreground/30 hover:text-foreground",
            isDisabled && "cursor-not-allowed opacity-50",
          )}
        >
          + เพิ่ม Provider
        </button>
      </div>
    </section>
  );
}
