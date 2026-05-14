import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoleCard } from "@/components/RoleCard";
import { mockRole } from "@/test/mockGameContext";

describe("RoleCard", () => {
  it("renders the role name", () => {
    render(<RoleCard role={mockRole({ roleName: "Bystander" })} />);
    expect(screen.getByText("Bystander")).toBeInTheDocument();
  });

  it("renders the role description", () => {
    render(<RoleCard role={mockRole({ roleDescription: "A regular townsperson with no special ability." })} />);
    expect(screen.getByText("A regular townsperson with no special ability.")).toBeInTheDocument();
  });

  it("renders the 'Civilian' faction badge for civilian roles", () => {
    render(<RoleCard role={mockRole({ faction: "civilian" })} />);
    expect(screen.getByText("Civilian")).toBeInTheDocument();
  });

  it("renders the 'Mafia' faction badge for mafia roles", () => {
    render(<RoleCard role={mockRole({ roleId: "thug", roleName: "Thug", faction: "mafia" })} />);
    expect(screen.getByText("Mafia")).toBeInTheDocument();
  });

  it("does not render a mafia badge for civilian roles", () => {
    render(<RoleCard role={mockRole({ faction: "civilian" })} />);
    expect(screen.queryByText("Mafia")).not.toBeInTheDocument();
  });

  it("does not render a civilian badge for mafia roles", () => {
    render(<RoleCard role={mockRole({ roleId: "godfather", roleName: "Godfather", faction: "mafia" })} />);
    expect(screen.queryByText("Civilian")).not.toBeInTheDocument();
  });

  it("renders the known role icon for bystander", () => {
    render(<RoleCard role={mockRole({ roleId: "bystander" })} />);
    expect(screen.getByText("~")).toBeInTheDocument();
  });

  it("renders the known role icon for detective", () => {
    render(<RoleCard role={mockRole({ roleId: "detective", roleName: "Detective", faction: "civilian" })} />);
    expect(screen.getByText("?")).toBeInTheDocument();
  });

  it("renders a fallback '?' icon for unknown role ids", () => {
    render(
      <RoleCard
        role={mockRole({
          roleId: "journalist",
          roleName: "Journalist",
          faction: "civilian",
        })}
      />
    );
    expect(screen.getByText("?")).toBeInTheDocument();
  });

  it("does not render the 'Your crew' section when mafiaTeammates is null", () => {
    render(<RoleCard role={mockRole({ mafiaTeammates: null })} />);
    expect(screen.queryByText(/your crew/i)).not.toBeInTheDocument();
  });

  it("does not render the 'Your crew' section when mafiaTeammates is empty", () => {
    render(<RoleCard role={mockRole({ mafiaTeammates: [] })} />);
    expect(screen.queryByText(/your crew/i)).not.toBeInTheDocument();
  });

  it("renders mafia teammates when present", () => {
    render(
      <RoleCard
        role={mockRole({
          roleId: "thug",
          roleName: "Thug",
          faction: "mafia",
          mafiaTeammates: [
            { id: "gf-1", name: "Don Corleone" },
            { id: "thug-2", name: "Luca Brasi" },
          ],
        })}
      />
    );
    expect(screen.getByText(/your crew/i)).toBeInTheDocument();
    expect(screen.getByText("Don Corleone")).toBeInTheDocument();
    expect(screen.getByText("Luca Brasi")).toBeInTheDocument();
  });

  it("renders the flavor text for known roles", () => {
    render(<RoleCard role={mockRole({ roleId: "detective", roleName: "Detective", faction: "civilian" })} />);
    expect(screen.getByText(/truth hides in plain sight/i)).toBeInTheDocument();
  });

  it("renders in compact mode without throwing", () => {
    const { container } = render(<RoleCard role={mockRole()} compact />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it("renders the detective role name and faction together", () => {
    render(
      <RoleCard
        role={mockRole({ roleId: "detective", roleName: "Detective", faction: "civilian" })}
      />
    );
    expect(screen.getByText("Detective")).toBeInTheDocument();
    expect(screen.getByText("Civilian")).toBeInTheDocument();
  });
});
