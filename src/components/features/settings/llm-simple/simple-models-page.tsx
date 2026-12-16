import React from "react";
import { useFreeModels } from "#/hooks/query/use-free-models";
import { useSettings } from "#/hooks/query/use-settings";
import { useSaveSettings } from "#/hooks/mutation/use-save-settings";
import { displaySuccessToast, displayErrorToast } from "#/utils/custom-toast-handlers";
import { cn } from "#/utils/utils";
import {
  FALLBACK_FREE_MODEL_IDS,
  FREE_MODEL_LABELS,
} from "./main-model-section";

/**
 * Models settings — simple like Cursor / Cow / popular apps.
 *
 * 1. Tap a free model → use it
 * 2. Optional: add API keys for other providers
 * 3. Save
 *
 * No LLM profiles, no meta router, no multi-step forms.
 */
export function SimpleModelsPage() {
  const freeModelsSet = useFreeModels();
  const { data: settings } = useSettings();
  const { mutateAsync: saveSettings, isPending } = useSaveSettings();

  const freeModelIds = React.useMemo(() => {
    const fromBackend = Array.from(freeModelsSet);
    if (fromBackend.length > 0) return fromBackend;
    return [...FALLBACK_FREE_MODEL_IDS];
  }, [freeModelsSet]);

  const [currentModel, setCurrentModel] = React.useState<string>(
    freeModelIds[0] ?? "openhands/glm-5.2",
  );
  const [dirty, setDirty] = React.useState(false);

  // Hydrate from saved settings once.
  React.useEffect(() => {
    const saved = settings?.llm_model;
    if (typeof saved === "string" && saved.length > 0) {
      setCurrentModel(saved);
      setDirty(false);
    } else if (freeModelIds.length > 0) {
      setCurrentModel(freeModelIds[0]);
    }
  }, [settings?.llm_model, freeModelIds]);

  const selectModel = (id: string) => {
    setCurrentModel(id);
    setDirty(true);
  };

  const handleSave = async () => {
    if (!currentModel.trim()) {
      displayErrorToast("เลือกโมเดลก่อนบันทึก");
      return;
    }
    try {
      await saveSettings({
        agent_settings_diff: {
          llm: {
            model: currentModel.trim(),
          },
        },
      });
      setDirty(false);
      displaySuccessToast("บันทึกโมเดลแล้ว");
    } catch (err) {
      displayErrorToast(
        err instanceof Error ? err.message : "บันทึกไม่สำเร็จ",
      );
    }
  };

  const shortName = (id: string) =>
    FREE_MODEL_LABELS[id] ?? id.replace(/^openhands\//, "");

  return (
    <div
      className="mx-auto flex w-full max-w-xl flex-col gap-8 p-6"
      data-testid="simple-models-page"
    >
      <header>
        <h1 className="text-xl font-semibold text-foreground">โมเดล</h1>
        <p className="mt-1 text-sm text-foreground/60">
          เลือกโมเดลที่ใช้กับ Agent · โมเดลฟรีใช้ได้ทันที
        </p>
      </header>

      {/* —— Free models (primary) —— */}
      <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-5">
        <div className="mb-3 flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">โมเดลฟรี</h2>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
            ไม่ต้องใส่ Key
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {freeModelIds.map((id) => {
            const active = currentModel === id;
            return (
              <button
                key={id}
                type="button"
                disabled={isPending}
                data-testid={`free-model-${id}`}
                onClick={() => selectModel(id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                  active
                    ? "border-emerald-500 bg-emerald-500/15 text-foreground"
                    : "border-border bg-background text-foreground/80 hover:border-emerald-500/40",
                  isPending && "opacity-50",
                )}
              >
                <span className="font-medium">{shortName(id)}</span>
                {active && (
                  <span className="text-xs text-emerald-600">กำลังใช้</span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-foreground/50">
          แนะนำ: glm-5.2 · ผ่าน OpenHands Cloud เมื่อเชื่อม backend แล้ว
        </p>
      </section>

      {/* —— Other providers (collapsed simple list) —— */}
      <section className="rounded-2xl border border-border p-5">
        <h2 className="mb-1 text-sm font-semibold text-foreground">
          ค่ายอื่น (ถ้ามี API Key)
        </h2>
        <p className="mb-4 text-xs text-foreground/55">
          ใส่ Key ที่ Secrets หรือ LLM เดิมได้ · หน้านี้โฟกัสโมเดลฟรีเป็นหลัก
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-foreground/60">
          {["OpenAI", "Anthropic", "Google", "OpenRouter", "DeepSeek"].map(
            (name) => (
              <span
                key={name}
                className="rounded-full border border-border px-3 py-1"
              >
                {name}
              </span>
            ),
          )}
        </div>
        <p className="mt-3 text-xs text-foreground/45">
          ตั้งค่าละเอียด: Settings → Secrets / LLM (เดิม)
        </p>
      </section>

      {/* —— Current + Save —— */}
      <section className="flex flex-col gap-3">
        <div className="text-sm text-foreground/70">
          โมเดลปัจจุบัน:{" "}
          <span className="font-medium text-foreground">{currentModel}</span>
        </div>
        <button
          type="button"
          disabled={isPending || !dirty}
          data-testid="simple-models-save"
          onClick={handleSave}
          className={cn(
            "rounded-xl px-4 py-3 text-sm font-medium text-white transition-colors",
            dirty && !isPending
              ? "bg-emerald-600 hover:bg-emerald-500"
              : "cursor-not-allowed bg-foreground/20 text-foreground/50",
          )}
        >
          {isPending ? "กำลังบันทึก…" : dirty ? "บันทึก" : "บันทึกแล้ว"}
        </button>
      </section>
    </div>
  );
}
