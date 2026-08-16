import { describe, expect, it } from "vitest";
import { interactionAudit } from "./audit";

describe("interactionAudit", () => {
  it("produces an audit entry for interaction creation", () => {
    expect(
      interactionAudit("created", { type: "email", summary: "Relance envoyée" })
    ).toEqual({
      action: "interaction.created",
      details: "Interaction email créée : Relance envoyée",
    });
  });

  it("produces an audit entry for interaction update", () => {
    expect(interactionAudit("updated", { id: 12 })).toEqual({
      action: "interaction.updated",
      details: "Interaction 12 modifiée",
    });
  });

  it("produces an audit entry for interaction deletion", () => {
    expect(interactionAudit("deleted", { id: 12 })).toEqual({
      action: "interaction.deleted",
      details: "Interaction 12 supprimée",
    });
  });
});
