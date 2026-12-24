import { useMutation, useQuery } from "@tanstack/react-query";
import {
  fetchCloudGatewayStatus,
  sendCloudGatewayChat,
  type CloudGatewayChatRequest,
} from "#/api/cloud-gateway/client";
import { CLOUD_GATEWAY_QUERY_KEYS } from "./query-keys";

/**
 * Server proxy health and provider catalog. Errors are rendered inline by the
 * Cloud Gateway settings page (`unauthorized` → token field, `gateway_disabled`
 * → enable instructions), so keep them out of the global toast.
 */
export function useCloudGatewayStatus() {
  return useQuery({
    queryKey: CLOUD_GATEWAY_QUERY_KEYS.status,
    queryFn: ({ signal }) => fetchCloudGatewayStatus(signal),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 30_000,
    meta: { disableToast: true },
  });
}

export function useCloudGatewayChat() {
  return useMutation({
    mutationFn: ({
      request,
      signal,
    }: {
      request: CloudGatewayChatRequest;
      signal?: AbortSignal;
    }) => sendCloudGatewayChat(request, signal),
    meta: { disableToast: true },
  });
}
