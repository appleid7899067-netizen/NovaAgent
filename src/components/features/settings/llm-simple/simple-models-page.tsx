import React from "react";
import {
  ProviderCredentials,
  type ProviderCardInfo,
  type ProviderId,
} from "./provider-credentials";
import {
  MainModelSection,
  FALLBACK_FREE_MODEL_IDS,
} from "./main-model-section";
import { useFreeModels } from "#/hooks/query/use-free-models";
import { useSettings } from "#/hooks/query/use-settings";

/**
 * Simplified Models settings page (CowAgent-style, single layer).
 *
 * - Free OpenHands stays on top and requires no API key
 * - Provider credentials are cards; keys configured once and shared
 * - Main model is a simple provider + model selection
 *
 * This page does not yet replace the legacy LLM Profiles flow.
 * Wire it into the settings route when ready for adoption.
 */
export function SimpleModelsPage() {
  const freeModelsSet = useFreeModels();
  const { data: settings } = useSettings();

  const [selectedProviderId, setSelectedProviderId] =
    React.useState<ProviderId>("openhands-free");
  const [currentModel, setCurrentModel] = React.useState<string | null>(null);

  // Prefer backend free list; fall back to shipped defaults.
  const freeModelIds = React.useMemo(() => {
    const fromBackend = Array.from(freeModelsSet);
    if (fromBackend.length > 0) return fromBackend;
    return [...FALLBACK_FREE_MODEL_IDS];
  }, [freeModelsSet]);

  // Hydrate current model from settings once available.
  React.useEffect(() => {
    const saved = settings?.llm_model ?? null;
    if (saved) {
      setCurrentModel(saved);
      if (saved.startsWith("openhands/")) {
        setSelectedProviderId("openhands-free");
      }
    } else if (freeModelIds.length > 0) {
      setCurrentModel(freeModelIds[0]);
    }
  }, [settings?.llm_model, freeModelIds]);

  const handleSelectProvider = (id: ProviderId) => {
    setSelectedProviderId(id);
    if (id === "openhands-free" && freeModelIds.length > 0) {
      setCurrentModel(freeModelIds[0]);
    }
  };

  const handleSelectFreeModel = (modelId: string) => {
    setSelectedProviderId("openhands-free");
    setCurrentModel(modelId);
  };

  const handleConfigureProvider = (id: ProviderId) => {
    // Placeholder: open key modal for this provider.
    // Wire to existing provider-connection modal when integrating.
    console.info("[SimpleModelsPage] configure provider", id);
  };

  const handleAddProvider = () => {
    console.info("[SimpleModelsPage] add provider");
  };

  const handleSave = () => {
    // Placeholder: persist currentModel via existing settings mutation.
    console.info("[SimpleModelsPage] save model", currentModel);
  };

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6"
      data-testid="simple-models-page"
    >
      <header>
        <h1 className="text-xl font-semibold text-foreground">Models</h1>
        <p className="mt-1 text-sm text-foreground/60">
          จัดการ Provider และโมเดลหลัก · โมเดลฟรีใช้ได้ทันที
        </p>
      </header>

      <ProviderCredentials
        selectedProviderId={selectedProviderId}
        onSelectProvider={handleSelectProvider}
        onConfigureProvider={handleConfigureProvider}
        onAddProvider={handleAddProvider}
      />

      <MainModelSection
        currentModel={currentModel}
        selectedProviderId={selectedProviderId}
        freeModelIds={freeModelIds}
        onSelectFreeModel={handleSelectFreeModel}
        onSelectModel={setCurrentModel}
        onChangeCustomModel={setCurrentModel}
        onSave={handleSave}
      />
    </div>
  );
}
