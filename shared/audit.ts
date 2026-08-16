export type InteractionAuditAction = "created" | "updated" | "deleted";

export function interactionAudit(
  action: InteractionAuditAction,
  input: { id?: number; type?: string; summary?: string }
) {
  if (action === "created") {
    return {
      action: "interaction.created",
      details: `Interaction ${input.type ?? "note"} créée : ${input.summary ?? ""}`,
    } as const;
  }
  if (action === "updated") {
    return {
      action: "interaction.updated",
      details: `Interaction ${input.id ?? ""} modifiée`,
    } as const;
  }
  return {
    action: "interaction.deleted",
    details: `Interaction ${input.id ?? ""} supprimée`,
  } as const;
}
