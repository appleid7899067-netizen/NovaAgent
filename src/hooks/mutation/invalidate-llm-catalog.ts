import type { QueryClient } from "@tanstack/react-query";
import { VERIFIED_MODELS_QUERY_KEY } from "#/hooks/query/use-verified-models";

/**
 * A provider connection is what makes the server report a provider's models as
 * verified, so saving or removing a key changes both lists. Without this the
 * provider picker keeps serving the pre-key catalog for its full stale window
 * and the newly added provider never shows up as supported.
 */
export async function invalidateLlmCatalogQueries(queryClient: QueryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: VERIFIED_MODELS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ["config", "providers"] }),
    queryClient.invalidateQueries({ queryKey: ["config", "models"] }),
  ]);
}
