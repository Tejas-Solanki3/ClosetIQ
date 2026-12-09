import { FASHION_RAG_CONTEXT } from "./fashionRag";

/**
 * Extracts relevant sections from FASHION_RAG_CONTEXT so we supply
 * focused garment taxonomy, occasion, and explanation guidance
 * without exceeding model token/latency limits.
 */
export function retrieveFashionContext(occasion: string, refineNote: string): string {
  const sections = FASHION_RAG_CONTEXT.split(/\n(?=#{1,3}\s)/);
  const query = `${occasion} ${refineNote}`.toLowerCase();

  const keywords = [
    "taxonomy",
    "category",
    "bottomwear",
    "topwear",
    "footwear",
    "outerwear",
    "composition",
    "occasion",
    "explanation",
    "refinement",
  ];

  if (/date|dinner|cafe|rooftop/.test(query)) keywords.push("date");
  if (/party|club|night/.test(query)) keywords.push("party");
  if (/college|campus|casual/.test(query)) keywords.push("college", "casual");

  const matched = sections.filter((sec) => {
    const lower = sec.toLowerCase();
    return keywords.some((kw) => lower.includes(kw));
  });

  // Cap at ~3500 chars to keep Pixtral Vision fast (<2s)
  return matched.slice(0, 4).join("\n\n").slice(0, 3500);
}
