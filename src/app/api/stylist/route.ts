import { NextRequest, NextResponse } from "next/server";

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
STRICT GUARDRAIL:
- ONLY answer fashion, outfit, wardrobe, styling, and occasion questions.
- For anything else, return ONLY: {"refused": true, "message": "I'm ClosetIQ, your personal fashion stylist! I can only help with outfit styling, wardrobe choices, and fashion advice."}

TASK:
1. Look at each uploaded clothing image and classify it accurately: Top/Jacket, Bottom (Jeans/Joggers/Trousers), Shoes, or Accessory.
2. Pick the SINGLE BEST outfit for the occasion:
   - Pick 1 Top/Jacket + 1 Bottom (+ Shoes/Accessory if uploaded).
   - NEVER pair two bottoms together (e.g. joggers + jeans), NEVER pair two tops/jackets together, and NEVER pick the same id twice.
3. Write "explanation" in natural, friendly English (like ChatGPT/Gemini). Answer any user question in "Refinement" directly and add a quick Gen-Z styling tip.
Return ONLY valid JSON:
{
  "refused": false,
  "title": "Short 2-3 word outfit name",
  "score": 96,
  "items": [
    { "id": "top_id", "label": "Top" },
    { "id": "bottom_id", "label": "Bottom" }
  ],
  "explanation": "Direct, natural answer + quick styling tip."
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
