import { NextRequest, NextResponse } from "next/server";
import { FASHION_RAG_CONTEXT } from "@/lib/fashionRag";

interface ClosetItemInput {
  id: string;
  name: string;
  img?: string;
}

const OFF_TOPIC_REGEX =
  /\b(code|python|javascript|typescript|react|sql|html|css|algorithm|math|calculus|equation|politics|election|president|recipe|cook|homework|essay|crypto|bitcoin|stock)\b/i;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const closet: ClosetItemInput[] = Array.isArray(body.closet) ? body.closet : [];
    const occasion: string = typeof body.occasion === "string" ? body.occasion : "Casual outing";
    const refineNote: string = typeof body.refineNote === "string" ? body.refineNote : "";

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

    const apiKey = process.env.MISTRAL_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ fallback: true }, { status: 200 });
    }

    const systemPrompt = `You are ClosetIQ, a personal fashion stylist.
${FASHION_RAG_CONTEXT}

STRICT GUARDRAIL:
- You ONLY respond to fashion, outfit, wardrobe, styling, and occasion-dressing requests.
- If the user asks about anything unrelated to fashion, return ONLY:
  {"refused": true, "message": "I'm ClosetIQ, your personal fashion stylist! I can only help with outfit styling, wardrobe choices, and fashion advice."}

TASK:
1. Carefully inspect every uploaded clothing image and classify it using the Fashion Knowledge Base above (Top/Jacket vs Bottom/Jeans/Joggers/Trousers vs Shoes vs Accessory).
2. Select the SINGLE BEST outfit combination for the occasion:
   - You MUST pick 1 Top/Jacket AND 1 Bottom (NEVER pick two bottoms like joggers + jeans together, and NEVER pick two tops/jackets together).
   - NEVER pick the same id twice.
3. Write "explanation" in natural, friendly, conversational English (like ChatGPT or Gemini). Answer any question the user asked in "Refinement" directly, and add a quick Gen-Z styling tip.
Return ONLY valid JSON:
{
  "refused": false,
  "title": "Short 2-3 word outfit name",
  "score": 96,
  "items": [
    { "id": "top_item_id", "label": "Top" },
    { "id": "bottom_item_id", "label": "Bottom" }
  ],
  "explanation": "Direct, natural answer to the user's question + quick styling tip."
}`;

    const contentParts: Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    > = [
      {
        type: "text",
        text: `Occasion: "${occasion}"${refineNote ? `\nRefinement: "${refineNote}"` : ""}\n\nHere are the closet items:`,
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
          image_url: { url: item.img },
        });
      }
    }

    const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "pixtral-12b-2409",
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: contentParts },
        ],
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ fallback: true }, { status: 200 });
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json({ fallback: true }, { status: 200 });
    }

    const parsed = JSON.parse(content);
    return NextResponse.json(parsed, { status: 200 });
  } catch {
    return NextResponse.json({ fallback: true }, { status: 200 });
  }
}
