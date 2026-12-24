import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSecret: vi.fn(),
  deleteSecret: vi.fn(),
  getSecretsOrThrow: vi.fn(),
}));

vi.mock("#/api/secrets-service", () => ({
  SecretsService: {
    createSecret: mocks.createSecret,
    deleteSecret: mocks.deleteSecret,
    getSecretsOrThrow: mocks.getSecretsOrThrow,
  },
}));

import { CredentialVault } from "#/api/cloud-gateway/credential-vault";
import { listProviders } from "#/api/cloud-gateway/provider-registry";

describe("CredentialVault", () => {
  beforeEach(() => {
    mocks.createSecret.mockReset();
    mocks.deleteSecret.mockReset();
    mocks.getSecretsOrThrow.mockReset();
  });

  it("stores the trimmed credential value", async () => {
    await CredentialVault.save("openai", "  sk-abc \n");
    expect(mocks.createSecret).toHaveBeenCalledWith(
      "PANUPHAN_CLOUD_OPENAI",
      "sk-abc",
      expect.stringContaining("openai"),
    );
  });

  it("rejects a whitespace-only value without saving", async () => {
    await expect(CredentialVault.save("openai", "   ")).rejects.toThrow(
      /empty/,
    );
    expect(mocks.createSecret).not.toHaveBeenCalled();
  });

  it("lists every registered provider", async () => {
    mocks.getSecretsOrThrow.mockResolvedValue([
      { name: "PANUPHAN_CLOUD_OPENAI", description: "saved" },
    ]);

    const listed = await CredentialVault.list();

    expect(listed.map((entry) => entry.provider)).toEqual(
      listProviders().map((provider) => provider.id),
    );
    expect(listed[0]).toEqual({
      provider: "openai",
      secretName: "PANUPHAN_CLOUD_OPENAI",
      configured: true,
      description: "saved",
    });
    expect(
      listed.every((entry) => entry.configured || entry.provider !== "openai"),
    ).toBe(true);
  });
});
