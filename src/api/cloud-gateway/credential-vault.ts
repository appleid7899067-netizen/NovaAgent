import { SecretsService } from "../secrets-service";
import {
  getProviderDefinition,
  listProviders,
  type ProviderId,
} from "./provider-registry";

export interface ProviderCredentialMetadata {
  provider: ProviderId;
  secretName: string;
  configured: boolean;
  description?: string;
}

function secretName(provider: ProviderId): string {
  return getProviderDefinition(provider).credentialPrefix;
}

export class CredentialVault {
  static async save(provider: ProviderId, value: string): Promise<void> {
    const normalized = value.trim();
    if (!normalized) throw new Error("Credential value cannot be empty.");
    await SecretsService.createSecret(
      secretName(provider),
      normalized,
      `PANUPHAN cloud credential for ${provider}`,
    );
  }

  static async list(): Promise<ProviderCredentialMetadata[]> {
    const secrets = await SecretsService.getSecretsOrThrow();
    return listProviders().map(({ id: provider }) => {
      const name = secretName(provider);
      const match = secrets.find((secret) => secret.name === name);
      return {
        provider,
        secretName: name,
        configured: Boolean(match),
        ...(match?.description ? { description: match.description } : {}),
      };
    });
  }

  static async delete(provider: ProviderId): Promise<void> {
    await SecretsService.deleteSecret(secretName(provider));
  }
}
