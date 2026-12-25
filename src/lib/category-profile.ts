/**
 * Which specification fields make sense for a listing category.
 * A bare land plot has no rooms or floors; a shop has no bedrooms.
 * Used by the submit form (to show fields) and by the API routes (to drop
 * values that do not apply, so stored data stays consistent).
 */

export type SpecField =
  | "area"
  | "landArea"
  | "rooms"
  | "bathrooms"
  | "floor"
  | "totalFloors"
  | "yearBuilt"
  | "documentType"
  | "direction";

export const ALL_SPEC_FIELDS: SpecField[] = [
  "area", "landArea", "rooms", "bathrooms", "floor", "totalFloors", "yearBuilt", "documentType", "direction",
];

export type CategoryKind = "residential" | "land" | "oldHouse" | "unit" | "space";

const KIND_BY_SLUG: Record<string, CategoryKind> = {
  "sale-land": "land",
  "sale-land-commercial": "land",
  "sale-garden": "land",
  "sale-farm": "land",
  "old-house": "oldHouse",
  "sale-shop": "unit",
  "sale-office": "unit",
  "sale-clinic": "unit",
  "rent-shop": "unit",
  "rent-office": "unit",
  "mortgage-office": "unit",
  "sale-industrial": "space",
  "sale-warehouse": "space",
  "sale-parking": "space",
  "rent-industrial": "space",
  "rent-warehouse": "space",
};

const FIELDS_BY_KIND: Record<CategoryKind, SpecField[]> = {
  residential: ALL_SPEC_FIELDS,
  land: ["area", "documentType"],
  oldHouse: ["area", "landArea", "rooms", "bathrooms", "yearBuilt", "documentType", "direction"],
  unit: ["area", "bathrooms", "floor", "totalFloors", "yearBuilt", "documentType", "direction"],
  space: ["area", "yearBuilt", "documentType", "direction"],
};

export type CategoryProfile = {
  kind: CategoryKind;
  fields: Set<SpecField>;
  areaLabel: string;
};

export function categoryProfile(slug: string | null | undefined): CategoryProfile {
  const kind = (slug && KIND_BY_SLUG[slug]) || "residential";
  return {
    kind,
    fields: new Set(FIELDS_BY_KIND[kind]),
    areaLabel: kind === "land" ? "متراژ زمین (متر)" : kind === "oldHouse" ? "متراژ بنا (متر)" : "متراژ (متر)",
  };
}

/** Returns a copy of `values` where every spec field not used by the category is null. */
export function applyCategoryFields<T extends Partial<Record<SpecField, number | string | null | undefined>>>(
  slug: string | null | undefined,
  values: T,
): T {
  const { fields } = categoryProfile(slug);
  const out = { ...values };
  for (const key of ALL_SPEC_FIELDS) {
    if (!fields.has(key)) (out as Record<string, unknown>)[key] = null;
  }
  return out;
}
