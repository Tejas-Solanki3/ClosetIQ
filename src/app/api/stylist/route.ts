import { NextRequest, NextResponse } from "next/server";
import { retrieveFashionContext } from "@/lib/ragRetriever";

export type StructuredCategory =
  | "TOPWEAR"
  | "BOTTOMWEAR"
  | "FOOTWEAR"
  | "OUTERWEAR"
  | "ACCESSORIES";

interface ClosetItemInput {
  id: string;
  name: string;
  img?: string;
}

interface ClassifiedItem {
  id: string;
  category: StructuredCategory;
  subcategory: string;
  colour: string;
  style: string;
}

const OFF_TOPIC_REGEX =
  /\b(code|python|javascript|typescript|react|sql|html|css|algorithm|math|calculus|equation|politics|election|president|recipe|cook|homework|essay|crypto|bitcoin|stock)\b/i;

function normalizeCategory(raw: string): StructuredCategory {
  const c = (raw || "").toUpperCase();
  if (c.includes("BOTTOM") || c.includes("JEAN") || c.includes("JOGGER") || c.includes("TROUSER")) {
    return "BOTTOMWEAR";
  }
  if (c.includes("FOOT") || c.includes("SHOE") || c.includes("SNEAKER") || c.includes("LOAFER")) {
    return "FOOTWEAR";
  }
  if (c.includes("OUTER") || c.includes("JACKET") || c.includes("COAT")) {
    return "OUTERWEAR";
  }
  if (c.includes("ACCESS")) {
    return "ACCESSORIES";
  }
  return "TOPWEAR";
}

function validateAndRepairOutfit(
  classified: ClassifiedItem[],
  selectedIds: string[],
  closetIds: Set<string>,
  refineNote: string
): { valid: boolean; items: ClassifiedItem[]; missingCategory?: string } {
  const lowerRefine = refineNote.toLowerCase();
  const excludeJoggers = /don'?t use joggers|no joggers|without joggers/.test(lowerRefine);
  const excludeJeans = /don'?t use jeans|no jeans|without jeans/.test(lowerRefine);
  const excludeOuterwear = /no layers|don'?t use layers|without jacket|no jacket/.test(lowerRefine);

  const isExcluded = (item: ClassifiedItem) => {
    const sub = item.subcategory.toLowerCase();
    if (excludeJoggers && sub.includes("jogger")) return true;
    if (excludeJeans && sub.includes("jean")) return true;
    if (excludeOuterwear && item.category === "OUTERWEAR") return true;
    return false;
  };

  const available = classified.filter((c) => closetIds.has(c.id) && !isExcluded(c));
  const byId = new Map(available.map((c) => [c.id, c]));

  const picked: ClassifiedItem[] = [];
  const usedIds = new Set<string>();
  let hasTop = false;
  let hasBottom = false;
  let hasFootwear = false;

  for (const id of selectedIds) {
    if (usedIds.has(id)) continue;
    const item = byId.get(id);
    if (!item) continue;
    if (item.category === "TOPWEAR" && hasTop) continue;
    if (item.category === "BOTTOMWEAR" && hasBottom) continue;
    if (item.category === "FOOTWEAR" && hasFootwear) continue;

    picked.push(item);
    usedIds.add(id);
    if (item.category === "TOPWEAR") hasTop = true;
    if (item.category === "BOTTOMWEAR") hasBottom = true;
    if (item.category === "FOOTWEAR") hasFootwear = true;
  }

  // Repair if missing primary topwear or bottomwear
  if (!hasTop) {
    const fallbackTop = available.find((c) => c.category === "TOPWEAR" && !usedIds.has(c.id));
    if (fallbackTop) {
      picked.unshift(fallbackTop);
      usedIds.add(fallbackTop.id);
      hasTop = true;
    }
  }
  if (!hasBottom) {
    const fallbackBottom =
      available.find((c) => c.category === "BOTTOMWEAR" && !usedIds.has(c.id)) ||
      available.find((c) => !usedIds.has(c.id));
    if (fallbackBottom) {
      picked.push(fallbackBottom);
      usedIds.add(fallbackBottom.id);
      hasBottom = true;
    }
  }

  if (picked.length < 2) {
    return { valid: false, items: [], missingCategory: "at least 2 distinct items" };
  }

  return { valid: true, items: picked };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const closet: ClosetItemInput[] = Array.isArray(body.closet) ? body.closet : [];
    const occasion: string = typeof body.occasion === "string" ? body.occasion : "Casual outing";
    const refineNote: string = typeof body.refineNote === "string" ? body.refineNote : "";
    const previousOutfit = body.previousOutfit || null;

    if (OFF_TOPIC_REGEX.test(occasion) || OFF_TOPIC_REGEX.test(refineNote)) {
      return NextResponse.json(
        {
          refused: true,
          message:
            "I'm ClosetIQ, your personal fashion stylist! I can only help with outfit styling, wardrobe choices, and fashion advice.",
        },
        { status: 200 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    const ragSnippet = retrieveFashionContext(occasion, refineNote);

    const systemPrompt = `You are ClosetIQ, a personal fashion stylist.
${ragSnippet}

STRICT GUARDRAIL:
- ONLY answer fashion, outfit, wardrobe, styling, and occasion questions.
- For anything else, return ONLY: {"refused": true, "message": "I'm ClosetIQ, your personal fashion stylist! I can only help with outfit styling, wardrobe choices, and fashion advice."}

TASK:
1. Classify EVERY uploaded clothing image into: TOPWEAR, BOTTOMWEAR, FOOTWEAR, OUTERWEAR, or ACCESSORIES, with subcategory (e.g. jeans, joggers, sweatshirt, sneakers, jacket) and colour.
2. Pick the SINGLE BEST outfit for the occasion:
   - Exactly 1 TOPWEAR + exactly 1 BOTTOMWEAR + 0 or 1 FOOTWEAR + optional OUTERWEAR/ACCESSORIES.
   - NEVER pick two BOTTOMWEAR items together (e.g. joggers + jeans), NEVER pick two TOPWEAR items together, NEVER pick the same id twice.
3. Write "explanation" in natural, friendly English (like ChatGPT/Gemini). No robotic buzzwords ("Engineered for", "Clean proportion play", "Disciplined palette"). If the user asked a follow-up question in "Refinement", answer it directly.

Return ONLY valid JSON:
{
  "refused": false,
  "classified": [
    { "id": "item_id", "category": "TOPWEAR", "subcategory": "sweatshirt", "colour": "blue", "style": "casual" }
  ],
  "title": "Short 2-3 word outfit name",
  "selectedIds": ["top_id", "bottom_id"],
  "explanation": "Natural, friendly explanation + quick styling tip."
}`;

    const contentParts: Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string; detail?: "low" } }
    > = [
      {
        type: "text",
        text: `Occasion: "${occasion}"${
          previousOutfit ? `\nPrevious outfit: ${JSON.stringify(previousOutfit)}` : ""
        }${refineNote ? `\nFollow-up / Refinement: "${refineNote}"` : ""}\n\nWardrobe items:`,
      },
    ];

    for (const item of closet.slice(0, 8)) {
      contentParts.push({
        type: "text",
        text: `Item id: "${item.id}", filename: "${item.name}"`,
      });
      if (item.img && item.img.startsWith("data:image/")) {
        contentParts.push({
          type: "image_url",
          image_url: { url: item.img, detail: "low" },
        });
      }
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.25,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: contentParts },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        { error: `Stylist service error (${res.status}): ${errText.slice(0, 140)}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json({ error: "Empty response from stylist." }, { status: 502 });
    }

    const cleaned = content
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    let parsed: {
      refused?: boolean;
      message?: string;
      classified?: ClassifiedItem[];
      title?: string;
      selectedIds?: string[];
      explanation?: string;
    } = {};
    try {
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
    } catch {
      // If model returned plain text instead of JSON, build a valid outfit from closet
      // and keep the model's text as the explanation so the user never gets a 502.
      parsed = {
        refused: false,
        title: "Curated Fit",
        classified: closet.map((c) => ({
          id: c.id,
          category: normalizeCategory(c.name),
          subcategory: c.name,
          colour: "",
          style: "",
        })),
        selectedIds: [],
        explanation: cleaned.slice(0, 260),
      };
    }
    if (parsed.refused) {
      return NextResponse.json(parsed, { status: 200 });
    }

    const closetIds = new Set(closet.map((c) => c.id));
    const classified: ClassifiedItem[] = Array.isArray(parsed.classified)
      ? parsed.classified.map((c: ClassifiedItem) => ({
          id: c.id,
          category: normalizeCategory(c.category),
          subcategory: c.subcategory || "garment",
          colour: c.colour || "",
          style: c.style || "",
        }))
      : [];

    const selectedIds: string[] = Array.isArray(parsed.selectedIds) ? parsed.selectedIds : [];
    const validation = validateAndRepairOutfit(classified, selectedIds, closetIds, refineNote);

    if (!validation.valid) {
      return NextResponse.json(
        {
          insufficient: true,
          message: `You're missing ${validation.missingCategory} in your uploaded wardrobe. Upload at least one to complete the outfit!`,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        refused: false,
        title: parsed.title || "Curated Fit",
        items: validation.items.map((i) => ({
          id: i.id,
          label: i.category,
          subcategory: i.subcategory,
        })),
        explanation: parsed.explanation || "",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to process wardrobe. Please try again." },
      { status: 500 }
    );
  }
}
