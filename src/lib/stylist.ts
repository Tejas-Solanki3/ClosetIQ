export type ClothingCategory = "Top" | "Bottom" | "Shoes" | "Accessory";

export interface ClothingItem {
  id: string;
  name: string;
  category: ClothingCategory;
  img: string;
  formality: number; // 1 = casual, 2 = smart-casual, 3 = formal
}

export interface OutfitPiece {
  label: ClothingCategory;
  item: ClothingItem;
}

export interface OutfitLook {
  id: number;
  title: string;
  score: number;
  occasion: string;
  pieces: OutfitPiece[];
  explanation: string;
  tags: string[];
}

function makeEditorialThumb(label: string, bg1: string, bg2: string, text = "#F5F4F0"): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#g)"/>
    <rect x="20" y="20" width="360" height="360" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
    <text x="50%" y="51%" dominant-baseline="middle" text-anchor="middle" fill="${text}" font-family="system-ui, sans-serif" font-size="24" font-weight="700" letter-spacing="2">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_CLOSET: ClothingItem[] = [
  {
    id: "sample-1",
    name: "Boxy Heavyweight White Tee",
    category: "Top",
    formality: 1,
    img: makeEditorialThumb("WHITE TEE", "#27272A", "#18181B"),
  },
  {
    id: "sample-2",
    name: "Slate Knit Camp Collar Shirt",
    category: "Top",
    formality: 2,
    img: makeEditorialThumb("CAMP SHIRT", "#334155", "#1E293B"),
  },
  {
    id: "sample-3",
    name: "Charcoal Structured Overshirt",
    category: "Top",
    formality: 3,
    img: makeEditorialThumb("OVERSHIRT", "#18181B", "#09090B"),
  },
  {
    id: "sample-4",
    name: "Relaxed Raw Indigo Denim",
    category: "Bottom",
    formality: 1,
    img: makeEditorialThumb("INDIGO DENIM", "#1E3A5F", "#0F172A"),
  },
  {
    id: "sample-5",
    name: "Pleated Obsidian Trousers",
    category: "Bottom",
    formality: 3,
    img: makeEditorialThumb("TROUSERS", "#27272A", "#09090B"),
  },
  {
    id: "sample-6",
    name: "Chalk Suede Low Sneakers",
    category: "Shoes",
    formality: 1,
    img: makeEditorialThumb("SNEAKERS", "#3F3F46", "#27272A"),
  },
  {
    id: "sample-7",
    name: "Black Leather Derby Loafers",
    category: "Shoes",
    formality: 3,
    img: makeEditorialThumb("LOAFERS", "#1C1917", "#09090B"),
  },
  {
    id: "sample-8",
    name: "Brushed Silver Chain & Shades",
    category: "Accessory",
    formality: 2,
    img: makeEditorialThumb("ACCESSORIES", "#2E2E32", "#141416"),
  },
];

export function guessCategory(filename: string): ClothingCategory {
  const f = filename.toLowerCase();
  if (/(jean|trouser|pant|short|skirt|chino|denim)/.test(f)) return "Bottom";
  if (/(shoe|sneaker|boot|loafer|heel|sandal|trainer)/.test(f)) return "Shoes";
  if (/(bag|watch|glass|cap|hat|belt|chain|ring|scarf|shade)/.test(f)) return "Accessory";
  return "Top";
}

export function generateOutfitCombinations(
  closet: ClothingItem[],
  occasion: string,
  shuffleSeed: number,
  refineNote = ""
): OutfitLook[] {
  const tops = closet.filter((i) => i.category === "Top");
  const bottoms = closet.filter((i) => i.category === "Bottom");
  const shoes = closet.filter((i) => i.category === "Shoes");
  const accs = closet.filter((i) => i.category === "Accessory");

  const pick = (arr: ClothingItem[], idx: number): ClothingItem | null =>
    arr.length ? arr[(idx + shuffleSeed) % arr.length] : null;

  const cleanOccasion = occasion.trim() || "Everyday smart casual";
  const lowerRefine = refineNote.toLowerCase();

  const archetypes = [
    {
      title: "Editorial Effortless",
      score: 98,
      tags: ["Balanced Silhouette", "High Contrast"],
      note: `Engineered for "${cleanOccasion}". Clean proportion play between upper and lower layers keeps the look intentional without over-styling.`,
    },
    {
      title: "Atelier Street",
      score: 95,
      tags: ["Relaxed Volume", "All-Day Comfort"],
      note: `Tailored to "${cleanOccasion}". Pairs grounded footwear with effortless upper-body structure for sharp movement.`,
    },
    {
      title: "Minimalist Sharp",
      score: 93,
      tags: ["Tonal Harmony", "Clean Lines"],
      note: `Curated for "${cleanOccasion}". A disciplined palette lets your silhouette and accessories carry the presence.`,
    },
  ];

  return archetypes.map((arch, idx) => {
    const top = pick(tops, idx) || closet[idx % closet.length];
    const bottomCandidate = pick(bottoms, idx);
    const bottom =
      bottomCandidate && bottomCandidate.id !== top.id
        ? bottomCandidate
        : closet.find((c) => c.id !== top.id) || closet[(idx + 1) % closet.length];
    const shoe = pick(shoes, idx);
    const acc = pick(accs, idx);

    const pieces: OutfitPiece[] = [
      { label: "Top", item: top },
      { label: "Bottom", item: bottom },
    ];
    if (shoe) pieces.push({ label: "Shoes", item: shoe });
    if (acc) pieces.push({ label: "Accessory", item: acc });

    let extra = "";
    if (lowerRefine) {
      extra = ` Refined via AI Stylist for "${refineNote}".`;
    }

    return {
      id: idx + 1,
      title: arch.title,
      score: arch.score,
      occasion: cleanOccasion,
      pieces,
      explanation: arch.note + extra,
      tags: arch.tags,
    };
  });
}
