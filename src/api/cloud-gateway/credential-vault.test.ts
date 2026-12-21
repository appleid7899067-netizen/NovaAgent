import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSecret: vi.fn(),
  getSecretsOrThrow: vi.fn(),
  deleteSecret: vi.fn(),
}));
vi.mock("../secrets-service", () => ({ SecretsService: mocks }));
import { CredentialVault } from "./credential-vault";

describe("credential vault", () => {
  beforeEach(() => vi.clearAllMocks());
  it("stores credentials under provider-specific secret names", async () => {
    await CredentialVault.save("openai", "api-key");
    expect(mocks.createSecret).toHaveBeenCalledWith(
      "PANUPHAN_CLOUD_OPENAI",
      "api-key",
      "PANUPHAN cloud credential for openai",
    );
  });
  it("rejects empty credentials", async () => {
    await expect(CredentialVault.save("openai", " ")).rejects.toThrow(
      "cannot be empty",
    );
    expect(mocks.createSecret).not.toHaveBeenCalled();
  });
  it("returns metadata without exposing secret values", async () => {
    mocks.getSecretsOrThrow.mockResolvedValue([
      { name: "PANUPHAN_CLOUD_OPENAI", description: "OpenAI key" },
    ]);
    const entries = await CredentialVault.list();
    expect(entries.find((entry) => entry.provider === "openai")).toEqual({
      provider: "openai",
      secretName: "PANUPHAN_CLOUD_OPENAI",
      configured: true,
      description: "OpenAI key",
    });
    expect(JSON.stringify(entries)).not.toContain("api-key");
  });
  it("deletes the selected provider secret", async () => {
    await CredentialVault.delete("google");
    expect(mocks.deleteSecret).toHaveBeenCalledWith("PANUPHAN_CLOUD_GOOGLE");
  });
});
