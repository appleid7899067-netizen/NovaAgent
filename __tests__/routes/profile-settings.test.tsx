import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileSettingsScreen } from "#/routes/profile-settings";
import { EMPTY_PROFILE, useProfileStore } from "#/stores/profile-store";

const settingsState: { email?: string } = {};

vi.mock("#/hooks/query/use-settings", () => ({
  useSettings: () => ({ data: settingsState }),
}));

vi.mock("#/contexts/active-backend-context", () => ({
  useActiveBackend: () => ({
    backend: { id: "local", name: "Local", host: "", kind: "local" },
    orgId: null,
  }),
}));

vi.mock("#/components/features/backends/manage-backends-modal", () => ({
  ManageBackendsModal: ({ onClose }: { onClose: () => void }) => (
    <button type="button" data-testid="manage-backends-modal" onClick={onClose}>
      manage
    </button>
  ),
}));

describe("ProfileSettingsScreen", () => {
  beforeEach(() => {
    settingsState.email = undefined;
    useProfileStore.setState({ profile: EMPTY_PROFILE });
  });

  it("saves the name and address the person types", async () => {
    const user = userEvent.setup();
    render(<ProfileSettingsScreen />);

    await user.type(screen.getByTestId("profile-display-name"), "Somchai");
    await user.type(screen.getByTestId("profile-email"), "you@example.com");
    await user.click(screen.getByTestId("profile-save"));

    expect(useProfileStore.getState().profile).toEqual({
      displayName: "Somchai",
      email: "you@example.com",
    });
  });

  it("shows the saved name as the avatar initials", () => {
    useProfileStore.setState({
      profile: { displayName: "Somchai Jaidee", email: "" },
    });

    render(<ProfileSettingsScreen />);

    expect(screen.getByText("SJ")).toBeInTheDocument();
  });

  it("adopts the cloud account's email when none is set locally", () => {
    settingsState.email = "cloud@example.com";

    render(<ProfileSettingsScreen />);

    expect(screen.getByText("cloud@example.com")).toBeInTheDocument();
  });

  it("opens the connection manager from the account section", async () => {
    const user = userEvent.setup();
    render(<ProfileSettingsScreen />);

    await user.click(screen.getByTestId("profile-manage-backends"));

    expect(screen.getByTestId("manage-backends-modal")).toBeInTheDocument();
  });
});
