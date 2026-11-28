import type { Json } from "@/types/database.types";

export function readTutorialNotes(value: Json | null) {
  if (value && typeof value === "object" && !Array.isArray(value) &&
    typeof value.materialsText === "string" && typeof value.chartText === "string") {
    return {
      materialsText: value.materialsText,
      chartText: value.chartText,
      legacyMaterials: value.legacyMaterials ?? null,
    };
  }

  return { materialsText: "", chartText: "", legacyMaterials: value };
}
