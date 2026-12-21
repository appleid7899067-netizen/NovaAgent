import { SecretsService } from "../secrets-service";
import { getProviderDefinition, type ProviderId } from "./provider-registry";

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
    if (!value.trim()) throw new Error("Credential value cannot be empty.");
    await SecretsService.createSecret(
      secretName(provider),
      value,
      `PANUPHAN cloud credential for ${provider}`,
    );
  }

  static async list(): Promise<ProviderCredentialMetadata[]> {
    const secrets = await SecretsService.getSecretsOrThrow();
    return (
      [
        "openai",
        "anthropic",
        "google",
        "openrouter",
        "openai-compatible",
        "openhands",
        "cow",
      ] as ProviderId[]
    ).map((provider) => {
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
