// Display copy of the catalog for the scan page's reward table.
// The backend's database (database/seed.sql) is the source of truth for points.
export type ItemKey =
  | "water-bottle-small"
  | "water-bottle-medium"
  | "water-bottle-large"
  | "soda-bottle-2l"
  | "plastic-bag"
  | "plastic-container"
  | "aluminum-can-small"
  | "aluminum-can-large"
  | "tin-can"
  | "metal-bottle"
  | "paper"
  | "glass-bottle";

export type Material = "plastic" | "metal" | "paper" | "glass";
export type Size = "small" | "medium" | "large";

export type CatalogEntry = {
  label: string;
  material: Material;
  lengthCm: number;
  volumeMl: number;
  size: Size;
  points: number;
};

export const CATALOG: Record<ItemKey, CatalogEntry> = {
  "water-bottle-small":  { label: "Plastic Water Bottle (330ml)", material: "plastic", lengthCm: 16, volumeMl: 330,  size: "small",  points: 4  },
  "water-bottle-medium": { label: "Plastic Water Bottle (500ml / 600ml)", material: "plastic", lengthCm: 19, volumeMl: 500,  size: "small",  points: 5  },
  "water-bottle-large":  { label: "Plastic Water Bottle (1.5L)",  material: "plastic", lengthCm: 31, volumeMl: 1500, size: "large",  points: 10 },
  "soda-bottle-2l":      { label: "Plastic Soda Bottle (2L)",     material: "plastic", lengthCm: 33, volumeMl: 2000, size: "large",  points: 11 },
  "plastic-bag":         { label: "Plastic Bag",                  material: "plastic", lengthCm: 40, volumeMl: 0,    size: "medium", points: 4  },
  "plastic-container":   { label: "Plastic Food Container",       material: "plastic", lengthCm: 18, volumeMl: 750,  size: "medium", points: 6  },
  "aluminum-can-small":  { label: "Aluminum Can (330ml)",         material: "metal",   lengthCm: 12, volumeMl: 330,  size: "small",  points: 8  },
  "aluminum-can-large":  { label: "Aluminum Can (500ml)",         material: "metal",   lengthCm: 17, volumeMl: 500,  size: "medium", points: 12 },
  "tin-can":             { label: "Tin / Steel Food Can",         material: "metal",   lengthCm: 11, volumeMl: 400,  size: "medium", points: 10 },
  "metal-bottle":        { label: "Reusable Metal Bottle",        material: "metal",   lengthCm: 24, volumeMl: 750,  size: "large",  points: 15 },
  "paper":               { label: "Paper / Cardboard",            material: "paper",   lengthCm: 21, volumeMl: 0,    size: "small",  points: 3  },
  "glass-bottle":        { label: "Glass Bottle",                 material: "glass",   lengthCm: 25, volumeMl: 500,  size: "medium", points: 9  },
};
