// How much energy, water and landfill space a user's recycling saved — estimates, explained.
//
// For each scanned item:  saving = item's typical empty weight (kg) × savings per kg of that material.
// Energy figures are primary energy (all fuels and electricity), recycling vs making the material new.
//
// Savings per kg of material (sources):
//   Aluminium  49.5 kWh  International Aluminium Institute: 186 GJ/t primary vs 8.3 GJ/t recycled (≈52 − 2.3 kWh/kg, 95% less)
//   Steel       3.3 kWh  EPA (via Connecticut DEEP): recycling steel cans saves 60–74% of the energy of new steel;
//                        we take the low end, 60% of ≈5.6 kWh/kg (≈20 GJ/t for steel from iron ore)
//   Plastic     5.8 kWh  5,774 kWh per tonne — the figure most often published (e.g. Waste Management)
//   Paper       4.1 kWh  ≈4,100 kWh per ton (Waste Management, Utah State University), and
//              29.2 L water  EPA: recycling one (short) ton of paper saves 7,000 US gallons (26,500 L ÷ 907 kg)
//   Glass       0.35 kWh Glass Packaging Institute: each 10% of recycled glass (cullet) cuts furnace energy 2–3%,
//                        so all-cullet glass saves ≈25% of ≈1.4 kWh/kg melting energy
// Water is only counted for paper, the one material with a well-supported figure.
// Landfill diverted = the item's weight.

export type Material = "plastic" | "metal" | "paper" | "glass";

const PER_KG: Record<"aluminium" | "steel" | "plastic" | "paper" | "glass", { kwh: number; litres: number }> = {
  aluminium: { kwh: 49.5, litres: 0 },
  steel: { kwh: 3.3, litres: 0 },
  plastic: { kwh: 5.8, litres: 0 },
  paper: { kwh: 4.1, litres: 29.2 },
  glass: { kwh: 0.35, litres: 0 },
};

// Typical empty weight of each catalog item, and what it's made of.
export const ITEMS: Record<string, { grams: number; kind: keyof typeof PER_KG }> = {
  "water-bottle-small": { grams: 10, kind: "plastic" }, // 330 ml PET bottle
  "water-bottle-medium": { grams: 12, kind: "plastic" }, // 500 ml PET bottle
  "water-bottle-large": { grams: 30, kind: "plastic" }, // 1.5 L PET bottle
  "soda-bottle-2l": { grams: 45, kind: "plastic" }, // 2 L carbonated-drink bottle (thicker walls)
  "plastic-bag": { grams: 6, kind: "plastic" }, // carrier bag
  "plastic-container": { grams: 25, kind: "plastic" }, // takeaway food container
  "aluminum-can-small": { grams: 13, kind: "aluminium" }, // 330 ml can
  "aluminum-can-large": { grams: 16, kind: "aluminium" }, // 500 ml can
  "tin-can": { grams: 50, kind: "steel" }, // steel food can
  "metal-bottle": { grams: 300, kind: "steel" }, // 750 ml stainless-steel bottle
  paper: { grams: 100, kind: "paper" }, // a small box or about 20 sheets
  "glass-bottle": { grams: 300, kind: "glass" }, // 500 ml glass bottle
};

// Fallback by material, for items not in the list above.
const BY_MATERIAL: Record<Material, { grams: number; kind: keyof typeof PER_KG }> = {
  plastic: { grams: 15, kind: "plastic" },
  metal: { grams: 15, kind: "aluminium" },
  paper: { grams: 100, kind: "paper" },
  glass: { grams: 300, kind: "glass" },
};

export type Impact = { energyKwh: number; waterL: number; landfillKg: number };

export function impactOf(history: { itemKey?: string; material: Material }[]): Impact {
  let kwh = 0, litres = 0, kg = 0;
  for (const h of history) {
    const item = (h.itemKey && ITEMS[h.itemKey]) || BY_MATERIAL[h.material];
    if (!item) continue;
    const w = item.grams / 1000;
    kwh += w * PER_KG[item.kind].kwh;
    litres += w * PER_KG[item.kind].litres;
    kg += w;
  }
  return { energyKwh: +kwh.toFixed(2), waterL: +litres.toFixed(1), landfillKg: +kg.toFixed(2) };
}

// Everyday comparisons.
export const LED_WATTS = 10; // a typical LED bulb (≈800 lumens, a "60 W" replacement) draws 8–10 W
export const SHOWER_L_PER_MIN = 8; // ≈2.1 US gallons per minute; an average 8-minute shower ≈ 65 L
export const BOTTLE_GRAMS = 12; // one empty 500 ml plastic bottle

export const ledHours = (kwh: number) => Math.round((kwh * 1000) / LED_WATTS);
export const showerMinutes = (litres: number) => Math.round(litres / SHOWER_L_PER_MIN);
export const bottlesOfWeight = (kg: number) => Math.round((kg * 1000) / BOTTLE_GRAMS);
