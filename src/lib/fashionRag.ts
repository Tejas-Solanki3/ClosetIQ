export const FASHION_RAG_CONTEXT = `
=== CLOSETIQ FASHION KNOWLEDGE BASE (RAG) ===

1. GARMENT CLASSIFICATION (VISUAL + BRAND CUES):
- BOTTOMS (NEVER pair two bottoms together):
  * Joggers / Sweatpants: Elasticated waistband, drawstring, cuffed or relaxed ankle, fleece/cotton knit, often has small thigh/hip logo (e.g., Bonkers Corner, Nike, Adidas, Puma, H&M, Zara, Urban Monkey, Souled Store).
  * Jeans / Denim: Structured woven twill, front/back patch pockets, belt loops, zip fly/button, indigo/black/washed blue/grey/ecru (e.g., Levi's, Zara, Bershka, Pull&Bear, Snitch, Jack & Jones, Lee, Wrangler).
  * Trousers / Chinos: Tailored waistband, pleats or flat front, belt loops, cotton/wool/linen blend (e.g., Uniqlo, Zara, Massimo Dutti, Marks & Spencer, Banana Republic).
- TOPS & OUTERWEAR (Pair 1 Top/Outerwear with 1 Bottom):
  * T-Shirts / Full-Sleeve Tees / Sweatshirts: Crewneck or mock-neck, ribbed collar/cuffs, jersey or French terry, graphic or solid (e.g., Uniqlo U, Bonkers Corner, Souled Store, H&M, Zara, Carhartt).
  * Shirts / Overshirts: Button-down placket, collar, woven cotton/linen/oxford/flannel (e.g., Ralph Lauren, Tommy Hilfiger, Uniqlo, Snitch, Muji).
  * Jackets / Hoodies: Front zip or snap buttons, structured collar or hood, leather/denim/nylon/fleece (e.g., Zara, Bershka, Nike, Adidas, Carhartt, Superdry).
- FOOTWEAR: Sneakers (low-top, chunky, retro runners), Loafers, Boots, Slides.
- ACCESSORIES: Watches, Sunglasses, Caps, Chains, Tote bags, Belts.

2. OCCASION & STYLING RULES:
- Date (Coffee / Rooftop / Dinner): Prioritise clean, intentional fits. Pair a fitted or structured top (shirt, overshirt, clean full-sleeve tee, or jacket) with well-fitting jeans or trousers. Avoid sloppy gym joggers unless styled intentionally with a crisp jacket.
- College / Campus Day: Comfort + style. Relaxed tee or sweatshirt + jeans/joggers + clean sneakers.
- Party / Night Out: Higher contrast or statement piece (leather jacket, dark denim, bold graphic, metallic/silver accessory).
- Casual Outing: Effortless tonal or neutral pairing (white/black/beige/indigo).

3. COLOR HARMONY:
- Neutrals (black, white, grey, beige, navy, indigo denim) pair with almost anything.
- Statement colors (red leather, cobalt, olive) should be anchored by neutral bottoms/tops.
- Monochrome / Tonal (e.g., washed blue tee + medium-wash jeans) works great when textures differ.

4. TONE & RESPONSE STYLE:
- Talk like a helpful, stylish friend (natural, simple English, like ChatGPT or Gemini).
- NEVER use robotic phrases like "Engineered for", "Clean proportion play", "Disciplined palette", or "Refined via AI Stylist".
- Give a direct, honest, practical answer. If the user asks a question (e.g., "why did you match joggers and jeans?" or "should I layer with a tee?"), answer that exact question clearly first, then give a quick Gen-Z styling tip.
`;
