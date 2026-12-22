import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PanuphanWelcomeScreen } from "#/components/features/home/panuphan-welcome-screen";

describe("PanuphanWelcomeScreen", () => {
  it("shows the PANUPHAN welcome and enters the existing workspace", async () => {
    const onEnter = vi.fn();
    const user = userEvent.setup();

    render(<PanuphanWelcomeScreen onEnter={onEnter} />);

    expect(screen.getByTestId("panuphan-welcome-screen")).toBeInTheDocument();
    expect(screen.getByText("เอ้าาา! บอสมาแล้วเหรอ")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "วันนี้จะสร้างโลก หรือสร้างเรื่องก่อนดี?",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByTestId("panuphan-enter-workspace"));

    expect(onEnter).toHaveBeenCalledOnce();
  });
});
