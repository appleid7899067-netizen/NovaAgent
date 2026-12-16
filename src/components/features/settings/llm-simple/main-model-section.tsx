import React from "react";
import { cn } from "#/utils/utils";
import type { ProviderId } from "./provider-credentials";

/** Fallback free models shipped with Nova when backend has no free flags. */
export const FALLBACK_FREE_MODEL_IDS = [
  "openhands/glm-5.2",
  "openhands/deepseek-v4-flash",
  "openhands/qwen3-coder",
] as const;

export const FREE_MODEL_LABELS: Record<string, string> = {
  "openhands/glm-5.2": "glm-5.2",
  "openhands/deepseek-v4-flash": "DeepSeek V4 Flash",
  "openhands/qwen3-coder": "qwen3-coder",
};

interface MainModelSectionProps {
  /** Currently selected full model id, e.g. openhands/glm-5.2 */
  currentModel?: string | null;
  /** Selected provider card id */
  selectedProviderId?: ProviderId | null;
  /** Free model ids to show (from backend or fallback) */
  freeModelIds?: readonly string[];
  /** Paid/custom model options for the current provider */
  modelOptions?: { id: string; label: string }[];
  isDisabled?: boolean;
  onSelectFreeModel?: (modelId: string) => void;
  onSelectModel?: (modelId: string) => void;
  onChangeCustomModel?: (value: string) => void;
  customModelValue?: string;
  onSave?: () => void;
  className?: string;
}

/**
 * CowAgent-style Main Model block.
 * Free OpenHands models stay prominent at the top.
 */
export function MainModelSection({
  currentModel,
  selectedProviderId = "openhands-free",
  freeModelIds = FALLBACK_FREE_MODEL_IDS,
  modelOptions = [],
  isDisabled,
  onSelectFreeModel,
  onSelectModel,
  onChangeCustomModel,
  customModelValue = "",
  onSave,
  className,
}: MainModelSectionProps) {
  const isFreeProvider =
    selectedProviderId === "openhands-free" ||
    selectedProviderId == null ||
    currentModel?.startsWith("openhands/");

  return (
    <section
      className={cn("rounded-xl border border-border bg-background p-5", className)}
      data-testid="main-model-section"
    >
      <div className="mb-4">
        <h2 className="text-base font-semibold text-foreground">Main Model</h2>
        <p className="mt-0.5 text-sm text-foreground/60">
          ใช้สำหรับแชทและ reasoning ของ Agent
        </p>
      </div>

      {/* Free OpenHands — always visible */}
      <div className="mb-5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">
            Free OpenHands
          </span>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
            ไม่ต้องใส่ Key
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {freeModelIds.map((id) => {
            const isActive = currentModel === id;
            const label = FREE_MODEL_LABELS[id] ?? id.replace(/^openhands\//, "");
            return (
              <button
                key={id}
                type="button"
                disabled={isDisabled}
                data-testid={`free-model-chip-${id}`}
                aria-pressed={isActive}
                onClick={() => onSelectFreeModel?.(id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs transition-colors",
                  isActive
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-700"
                    : "border-border text-foreground/75 hover:border-emerald-500/40 hover:text-foreground",
                  isDisabled && "cursor-not-allowed opacity-50",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-foreground/50">
          ค่าเริ่มต้นแนะนำ: glm-5.2
        </p>
      </div>

      {/* Paid / other provider model picker */}
      {!isFreeProvider && (
        <div className="flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Model
            </label>
            {modelOptions.length > 0 ? (
              <select
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                value={currentModel ?? ""}
                disabled={isDisabled}
                onChange={(e) => onSelectModel?.(e.target.value)}
                data-testid="main-model-select"
              >
                <option value="">เลือกโมเดล</option>
                {modelOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="provider/model-name"
                value={customModelValue || currentModel || ""}
                disabled={isDisabled}
                onChange={(e) => onChangeCustomModel?.(e.target.value)}
                data-testid="main-model-custom-input"
              />
            )}
          </div>
        </div>
      )}

      {onSave && (
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            disabled={isDisabled}
            onClick={onSave}
            data-testid="main-model-save"
            className={cn(
              "rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-500",
              isDisabled && "cursor-not-allowed opacity-50",
            )}
          >
            บันทึก
          </button>
        </div>
      )}
    </section>
  );
}
