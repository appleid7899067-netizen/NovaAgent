import { useQuery } from "@tanstack/react-query";

/**
 * A model OpenRouter serves at no cost. OpenRouter publishes its whole
 * catalogue — price included — on a public, CORS-open endpoint, so the picker
 * can offer the free ones without a key, an account, or a backend change.
 */
export interface OpenRouterFreeModel {
  /** OpenRouter model id, e.g. ``deepseek/deepseek-r1:free``. */
  id: string;
  /** Human-readable label the picker shows. */
  name: string;
  /** Context window in tokens; used to rank the list. */
  contextLength: number;
}

const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models";
const FREE_MODELS_STALE_TIME = 60 * 60 * 1000;

interface OpenRouterModelPayload {
  id?: unknown;
  name?: unknown;
  context_length?: unknown;
  pricing?: { prompt?: unknown; completion?: unknown };
}

const isZeroPrice = (value: unknown) => {
  const price = typeof value === "string" ? Number(value) : value;
  return typeof price === "number" && Number.isFinite(price) && price === 0;
};

/**
 * Keep only models that cost nothing on both legs of the call. A model that is
 * free to prompt but paid to complete is not free, so both prices must be zero.
 */
export function toOpenRouterFreeModels(
  payload: unknown,
): OpenRouterFreeModel[] {
  const data = (payload as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];

  return (data as OpenRouterModelPayload[])
    .flatMap((model) => {
      if (typeof model?.id !== "string" || model.id.length === 0) return [];
      if (
        !isZeroPrice(model.pricing?.prompt) ||
        !isZeroPrice(model.pricing?.completion)
      ) {
        return [];
      }

      const name = typeof model.name === "string" ? model.name : model.id;
      const contextLength =
        typeof model.context_length === "number" ? model.context_length : 0;
      return [{ id: model.id, name, contextLength }];
    })
    .sort(
      (a, b) => b.contextLength - a.contextLength || a.id.localeCompare(b.id),
    );
}

export const useOpenRouterFreeModels = () => {
  const query = useQuery({
    queryKey: ["openrouter", "free-models"],
    queryFn: async (): Promise<OpenRouterFreeModel[]> => {
      const response = await fetch(OPENROUTER_MODELS_URL);
      if (!response.ok) {
        throw new Error(`OpenRouter models: ${response.status}`);
      }
      return toOpenRouterFreeModels(await response.json());
    },
    staleTime: FREE_MODELS_STALE_TIME,
    gcTime: FREE_MODELS_STALE_TIME,
    // The catalogue is a convenience: an offline device or a blocked host must
    // leave the picker exactly as it was, not show a retry loop.
    retry: false,
  });

  return query;
};
