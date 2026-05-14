import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GameTabs } from "@/components/GameTabs";

vi.mock("@/components/HowToPlay", () => ({
  HowToPlay: ({ onClose }: { onClose: () => void }) => (
    <div data-testid="how-to-play">
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));

function renderTabs(props: Partial<Parameters<typeof GameTabs>[0]> = {}) {
  return render(
    <GameTabs
      announcements={<div>Announcements content</div>}
      actions={<div>Actions content</div>}
      identity={<div>Identity content</div>}
      {...props}
    />
  );
}

describe("GameTabs", () => {
  it("renders all three tab buttons", () => {
    renderTabs();
    expect(screen.getByRole("button", { name: /announcements/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /actions/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /identity/i })).toBeInTheDocument();
  });

  it("shows announcements content by default", () => {
    renderTabs();
    expect(screen.getByText("Announcements content")).toBeInTheDocument();
    expect(screen.queryByText("Actions content")).not.toBeInTheDocument();
    expect(screen.queryByText("Identity content")).not.toBeInTheDocument();
  });

  it("shows the tab specified by defaultTab", () => {
    renderTabs({ defaultTab: "actions" });
    expect(screen.getByText("Actions content")).toBeInTheDocument();
    expect(screen.queryByText("Announcements content")).not.toBeInTheDocument();
  });

  it("switches to actions tab on click", async () => {
    const user = userEvent.setup();
    renderTabs();
    await user.click(screen.getByRole("button", { name: /actions/i }));
    expect(screen.getByText("Actions content")).toBeInTheDocument();
    expect(screen.queryByText("Announcements content")).not.toBeInTheDocument();
  });

  it("switches to identity tab on click", async () => {
    const user = userEvent.setup();
    renderTabs();
    await user.click(screen.getByRole("button", { name: /identity/i }));
    expect(screen.getByText("Identity content")).toBeInTheDocument();
    expect(screen.queryByText("Announcements content")).not.toBeInTheDocument();
  });

  it("does not switch tabs when forceTab is set", async () => {
    const user = userEvent.setup();
    renderTabs({ forceTab: "identity" });
    expect(screen.getByText("Identity content")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /announcements/i }));
    expect(screen.getByText("Identity content")).toBeInTheDocument();
    expect(screen.queryByText("Announcements content")).not.toBeInTheDocument();
  });

  it("renders the header when provided", () => {
    renderTabs({ header: <h1>Night Phase</h1> });
    expect(screen.getByText("Night Phase")).toBeInTheDocument();
  });

  it("does not render a header section when none is provided", () => {
    renderTabs();
    expect(screen.queryByText("Night Phase")).not.toBeInTheDocument();
  });

  it("renders host controls at the bottom when provided", () => {
    renderTabs({ hostControls: <div>Host Controls Area</div> });
    expect(screen.getByText("Host Controls Area")).toBeInTheDocument();
  });

  it("renders the How to Play button", () => {
    renderTabs();
    expect(screen.getByRole("button", { name: /how to play/i })).toBeInTheDocument();
  });

  it("opens the HowToPlay overlay when ? button is clicked", async () => {
    const user = userEvent.setup();
    renderTabs();
    await user.click(screen.getByRole("button", { name: /how to play/i }));
    expect(screen.getByTestId("how-to-play")).toBeInTheDocument();
  });

  it("does not call setActiveTab when clicking the already-active tab", async () => {
    const user = userEvent.setup();
    renderTabs({ defaultTab: "announcements" });
    const announcementsContent = screen.getByText("Announcements content");
    await user.click(screen.getByRole("button", { name: /announcements/i }));
    await user.click(screen.getByRole("button", { name: /announcements/i }));
    await user.click(screen.getByRole("button", { name: /announcements/i }));
    expect(announcementsContent).toBeInTheDocument();
    expect(screen.queryByText("Actions content")).not.toBeInTheDocument();
    expect(screen.queryByText("Identity content")).not.toBeInTheDocument();
  });

  it("closes the HowToPlay overlay when onClose is triggered", async () => {
    const user = userEvent.setup();
    renderTabs();
    await user.click(screen.getByRole("button", { name: /how to play/i }));
    expect(screen.getByTestId("how-to-play")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /close/i }));
    expect(screen.queryByTestId("how-to-play")).not.toBeInTheDocument();
  });
});
