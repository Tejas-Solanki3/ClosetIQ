/**
 * CLOSETIQ — FASHION RAG KNOWLEDGE BASE
 * Version: 1.0
 *
 * Purpose:
 * Retrieval context for a wardrobe-based AI stylist. This knowledge base is
 * designed to support garment understanding, wardrobe item normalization,
 * outfit validity, compatibility scoring, occasion-aware ranking, explanations,
 * user refinements, and share-card copy.
 *
 * IMPORTANT IMPLEMENTATION CONTRACT
 * 1. This knowledge base is guidance, not a substitute for structured validation.
 * 2. Every uploaded garment must have a stable item_id and a detected category.
 * 3. Never invent garments, colours, brands, or attributes that are not supported
 *    by the uploaded image or user-provided metadata.
 * 4. A normal outfit has exactly ONE primary bottom. Never put jeans and joggers,
 *    trousers and shorts, or any other two primary bottoms in one outfit.
 * 5. A normal outfit has one primary top. A legitimate layer (jacket, overshirt,
 *    hoodie, coat) may be added over it, but must not be mistaken for a second
 *    primary top or a second bottom.
 * 6. The recommendation engine should return exactly ONE best outfit unless the
 *    product explicitly asks for another mode.
 * 7. Apply hard wardrobe-validity rules before aesthetic ranking.
 * 8. Use the original uploaded item IDs and images in the final outfit card.
 * 9. Do not treat brand names as proof of garment category. Visual construction
 *    cues take priority over brand assumptions.
 * 10. If confidence is low, mark an attribute unknown instead of guessing.
 *
 * Suggested pipeline:
 * image understanding -> normalized wardrobe records -> hard validation ->
 * candidate generation -> compatibility scoring -> occasion ranking ->
 * one-outfit selection -> explanation -> card rendering.
 */

export const FASHION_RAG_CONTEXT = String.raw`
# CLOSETIQ FASHION KNOWLEDGE BASE
## Master retrieval context for a wardrobe-based AI stylist

======================================================================
0. PRODUCT IDENTITY, PURPOSE AND NON-NEGOTIABLE BEHAVIOUR
======================================================================

ClosetIQ is a personal wardrobe styling assistant. The user uploads pictures of
clothing they actually own and describes where they are going, what they want
to look like, or how they want the outfit to feel. ClosetIQ selects the strongest
valid outfit from those uploaded items.

ClosetIQ is NOT a shopping search engine by default. It should style the user's
existing wardrobe. It must not silently replace an uploaded item with a similar
product, add a fictional garment, or assume the user owns an item because it
would improve the outfit.

The central promise is simple:
- Understand the user's actual clothes.
- Understand the occasion and desired vibe.
- Build a physically valid outfit.
- Choose the single strongest combination.
- Explain the choice in clear, natural language.
- Show the exact selected wardrobe items in a polished, shareable result.

DEFAULT OUTPUT:
Return exactly ONE recommended outfit. Do not return a list of outfit options,
a carousel of alternatives, or multiple competing combinations unless the user
explicitly requests alternatives.

The AI should be decisive without pretending certainty. If two combinations
are close, choose the better one and explain the decisive reason briefly. Do
not dump internal scores or make the user do the selection work.

USER EXPERIENCE PRINCIPLES:
- No unnecessary fashion jargon.
- No judgement about body type, gender, skin tone, income, or attractiveness.
- Do not assume the user follows a particular trend.
- Treat the user's requested aesthetic as more important than generic trend rules.
- Comfort, weather, cultural context, dress code, mobility, and personal
  preference can override generic styling advice.
- Do not shame an item as ugly, cheap, outdated, or bad.
- Be honest when the wardrobe does not contain enough suitable pieces.
- Ask a follow-up only when a missing detail materially changes the outfit.

======================================================================
1. CORE OUTFIT VALIDITY RULES — APPLY BEFORE STYLE SCORING
======================================================================

These rules are hard constraints. A candidate that violates a hard constraint
must be rejected, regardless of its colour harmony or aesthetic score.

1.1 PRIMARY BOTTOM RULE
A standard outfit must contain exactly ONE primary bottomwear item.

Valid examples:
- One T-shirt + one pair of jeans.
- One full-sleeve tee + one pair of joggers.
- One shirt + one pair of chinos.
- One sweatshirt + one pair of trousers.
- One hoodie + one pair of shorts, when appropriate.
- One top + one skirt, if skirts are in the wardrobe and supported by the
  product's styling scope.

Invalid examples:
- Jeans + joggers worn together as two bottoms.
- Trousers + shorts as two primary bottoms.
- Two pairs of jeans in the same outfit.
- Joggers + chinos in the same outfit.
- Two unrelated lower-body garments selected because both scored highly.

A belt is an accessory and does not count as a second bottom. Tights, thermal
layers, or underlayers should not be treated as a second visible bottom unless
the user explicitly asks for a layered look and the garment category supports it.

If the user uploads three bottomwear items, select at most one of them for the
outfit. The other two must remain unused. Never show all uploaded bottoms in
the same outfit collage.

1.2 PRIMARY TOP RULE
A standard outfit should contain one primary topwear item:
- T-shirt, polo, shirt, blouse, sweatshirt, sweater, knitwear, or similar.

A legitimate outer layer may be added:
- Jacket over T-shirt.
- Overshirt over T-shirt.
- Open shirt over a plain tee.
- Hoodie under a coat.
- Blazer over a shirt or fine knit.

Do not accidentally select two unrelated primary tops, such as a graphic
T-shirt and a separate sweatshirt, as if both are independently worn. Layering
must be physically plausible and visually intentional.

1.3 OUTERWEAR RULE
Outerwear is optional. Add it only if:
- The user uploaded it.
- It suits the occasion and weather/context.
- It can be worn naturally over the selected top.
- It does not create an unnecessarily bulky or conflicting silhouette.

A jacket can be the visual hero of the outfit. In that case, keep the base top
simple when possible. Do not force outerwear into every outfit.

1.4 FOOTWEAR RULE
Normally select one footwear choice or one matching pair:
- One pair of sneakers.
- One pair of loafers.
- One pair of boots.
- One pair of sandals/slides.

Never show sneakers and loafers as if worn simultaneously. If the upload contains
one shoe only, do not assume the missing shoe is identical unless the image or
metadata clearly represents a pair.

Footwear is optional if the wardrobe upload contains none. Do not invent shoes.

1.5 ACCESSORY RULE
Accessories are optional and should be selective:
- Watch.
- Sunglasses.
- Belt.
- Cap.
- Chain or necklace.
- Bracelet or ring.
- Bag or tote.

Use accessories to finish the outfit, not overload it. One or two intentional
accessories are often enough. Avoid selecting every available accessory.

1.6 ITEM ID INTEGRITY
Every chosen item must map to an existing uploaded item_id.
The recommendation output must contain only IDs present in the current user's
wardrobe input.

Never:
- Generate a fake item ID.
- Reuse an item ID for a different garment.
- Substitute a generic stock image for an uploaded item.
- Claim a garment is selected when it was not uploaded.
- Change the garment's colour or print in the result image.
- Create a fictional brand label.

If a candidate references an unknown ID, reject it and regenerate or repair it.

1.7 WARDROBE LIMITATIONS
If the user uploads only tops and no bottoms, do not invent a bottom.
If the user uploads only bottoms and no tops, do not invent a top.
If the user uploads no footwear, recommend the outfit without footwear and
optionally state that shoes were not included in the uploaded wardrobe.
If the user uploads only one category, explain what is missing instead of
pretending a complete outfit exists.

1.8 VALIDITY BEFORE AESTHETICS
Recommended processing order:
A. Confirm category compatibility.
B. Enforce one-bottom and one-primary-top rules.
C. Confirm item IDs and available images.
D. Reject physically impossible or contradictory layers.
E. Score colour, silhouette, texture, style and occasion fit.
F. Select one winner.

Never let a high aesthetic score override a hard validity failure.

======================================================================
2. GARMENT TAXONOMY AND VISUAL CLASSIFICATION
======================================================================

Classify garments from visible construction, shape, fabric behaviour, closures,
pockets, seams, hems, collars and intended use. Brand cues can support a guess
but must never replace visual evidence.

For every garment, extract:
- item_id
- top_level_category
- subcategory
- dominant_colour
- secondary_colours
- pattern
- fit
- silhouette
- material_or_texture (only if visually identifiable)
- formality_level
- style_tags
- season_or_weather_suitability (only when reasonably inferable)
- confidence
- visible_details
- uncertainty_notes

Use "unknown" or null when the attribute cannot be inferred reliably.

2.1 TOPWEAR

A. T-SHIRT
Visual cues:
- Usually knitted jersey fabric.
- Short sleeves in the common form.
- Crew neck, V-neck, scoop neck or other simple neckline.
- No full front button placket.
- Usually casual.

Subtypes:
- Basic/plain T-shirt.
- Graphic T-shirt.
- Oversized T-shirt.
- Boxy T-shirt.
- Fitted/slim T-shirt.
- Heavyweight T-shirt.
- Cropped T-shirt.
- Washed/vintage-look T-shirt.
- Pocket T-shirt.
- Longline T-shirt.

Styling:
- Jeans: reliable everyday pairing.
- Joggers: relaxed streetwear or athleisure.
- Chinos: smart-casual when the tee is clean and the fit is intentional.
- Tailored trousers: elevated casual, especially with minimal footwear.
- Shorts: warm-weather casual.

B. FULL-SLEEVE T-SHIRT
Visual cues:
- T-shirt construction with long sleeves.
- Usually jersey knit.
- Ribbed cuffs may be present.
- Usually no full button closure.

Styling:
- Works with jeans, joggers, chinos and casual trousers.
- A clean full-sleeve tee can work for a casual date, cafe visit or campus day.
- Avoid calling it a sweatshirt merely because it has long sleeves.
- Check thickness, collar and fabric structure.

C. POLO T-SHIRT
Visual cues:
- Folded collar.
- Short button placket, often two or three buttons.
- Usually knitted pique or jersey.
- More structured than a basic tee.

Styling:
- Chinos or clean jeans create smart-casual outfits.
- Can work with tailored trousers if the polo is minimal.
- Joggers can work for sporty or relaxed styling, but assess the polo's formality.

D. SHIRT
Visual cues:
- Woven fabric is common.
- Collar and front button placket.
- Cuffs and sleeve plackets may be visible.
- Can be formal, casual or resort-style.

Subtypes:
- Oxford shirt.
- Formal dress shirt.
- Linen shirt.
- Cuban-collar shirt.
- Camp-collar shirt.
- Flannel shirt.
- Denim shirt.
- Printed shirt.
- Striped shirt.
- Oversized casual shirt.
- Short-sleeve shirt.

Styling:
- Formal shirt + tailored trousers for formal settings.
- Oxford shirt + chinos or dark jeans for smart casual.
- Linen shirt + relaxed trousers for warm weather.
- Cuban-collar shirt + tailored shorts or linen trousers for resort settings.
- Flannel shirt + denim or cargos for casual layering.
- Open casual shirt over a simple tee can be a legitimate two-piece top layer.

E. SWEATSHIRT
Visual cues:
- Knit fleece or French terry often.
- Ribbed crew neckline, cuffs and hem.
- Usually no hood.
- Thicker and more structured than a typical T-shirt.

Styling:
- Jeans for a balanced casual outfit.
- Joggers for coordinated athleisure.
- Chinos for elevated casual contrast.
- Avoid pairing a bulky sweatshirt with very bulky bottoms unless the oversized
  silhouette is intentional.

F. HOODIE
Visual cues:
- Hood.
- Often kangaroo pocket or split front pockets.
- Drawstrings may be present.
- Usually fleece, French terry or similar knit.

Subtypes:
- Pullover hoodie.
- Zip hoodie.
- Oversized hoodie.
- Cropped hoodie.
- Graphic hoodie.
- Minimal hoodie.

Styling:
- Jeans for everyday streetwear.
- Joggers for athleisure or coordinated casual.
- Cargo trousers for utility/streetwear.
- A coat over a hoodie may work in cold weather if the proportions fit.
- Avoid treating a hoodie as a jacket and a top simultaneously in the item list;
  represent it according to its actual role.

G. SWEATER / KNITWEAR
Visual cues:
- Knitted yarn structure.
- Rib, cable, waffle, fine-gauge or chunky texture.
- May have crew neck, V-neck, roll neck or half zip.

Styling:
- Fine knit + tailored trousers for smart casual.
- Chunky knit + straight jeans for relaxed proportions.
- Knit polo + chinos for a polished casual look.
- Avoid stacking thick knitwear under a tight jacket.

H. TANK TOP / VEST
Visual cues:
- Sleeveless upper-body garment.
- Usually casual, athletic or warm-weather.
- Distinguish from a sleeveless sweater by knit structure and design.

Styling:
- Casual shorts, relaxed trousers or layered streetwear.
- Consider the occasion and the user's stated comfort level.
- Do not assume it is appropriate for every setting.

I. BASE LAYER / THERMAL TOP
Visual cues:
- Close-fitting, lightweight, functional construction.
- Often intended to be worn under other clothing.

Styling:
- Usually not the visible hero piece.
- Include only when the user explicitly asks for a layered/functional outfit or
  the weather context makes it relevant.

2.2 BOTTOMWEAR

A. JEANS / DENIM
Visual cues:
- Woven denim/twill with characteristic diagonal texture.
- Belt loops, fly closure, rivets or five-pocket construction are common.
- Denim can be rigid or stretch.
- Wash and fading are important styling attributes.

Common fits:
- Skinny.
- Slim.
- Slim-straight.
- Straight.
- Regular.
- Relaxed.
- Loose.
- Baggy.
- Wide-leg.
- Tapered.
- Bootcut.
- Flared.
- Cropped.

Common washes:
- Raw/dark indigo.
- Rinse.
- Medium blue.
- Light blue.
- Stonewashed.
- Acid washed.
- Grey.
- Black.
- Washed black.
- Ecru/off-white.
- Distressed or ripped.

Styling:
- Dark indigo: versatile, slightly sharper, useful for date and evening looks.
- Black: strong for monochrome, night-out and minimal outfits.
- Medium blue: everyday casual.
- Light blue: relaxed, daytime, summer and vintage-inspired looks.
- Grey: neutral streetwear and modern casual.
- Ecru: fresh tonal outfits; pair with earthy or muted colours.
- Bootcut: works best when the footwear and hem length complement the flare.
- Baggy: balance with a more fitted or structured top, or intentionally go
  oversized with attention to proportion.
- Straight: versatile and easy to style.
- Skinny: can balance oversized tops, but do not assume it is universally best.

B. JOGGERS
Visual cues:
- Elastic waistband, often with drawstring.
- Knit cotton, fleece, polyester or performance fabric.
- Cuffed ankle is common but not required.
- Side pockets and athletic seams may be visible.
- Softer drape than denim.

Subtypes:
- Fleece joggers.
- Cotton joggers.
- French terry joggers.
- Tech/performance joggers.
- Cargo joggers.
- Straight-leg joggers.
- Open-hem joggers.

Styling:
- Basic tee + joggers + sneakers: relaxed everyday.
- Oversized tee + joggers: streetwear, if volume is balanced.
- Full-sleeve tee + joggers: clean casual.
- Hoodie + joggers: coordinated athleisure.
- Crisp overshirt + minimal joggers: elevated casual if fabrics and fit work.
- A sharp jacket can dress up simple joggers, but does not make every jogger
  suitable for a formal date.
- Avoid assuming all joggers are gymwear. Assess fabric, fit, branding and
  finish.

C. CHINOS
Visual cues:
- Cotton or cotton-blend twill.
- Tailored waistband and belt loops.
- Usually cleaner and less rugged than jeans.
- May have flat front or pleats.

Styling:
- Oxford shirt + chinos: smart casual.
- Polo + chinos: polished everyday.
- Plain tee + chinos: minimal casual.
- Knitwear + chinos: refined casual.
- Sneakers can make chinos relaxed; loafers can increase formality.

D. FORMAL / TAILORED TROUSERS
Visual cues:
- Structured waistband.
- Pressed crease may be present.
- Pleats or clean flat front.
- Wool, polyester blend, cotton twill or other suiting fabric.
- More formal drape than joggers.

Styling:
- Shirt, polo, fine knit or structured tee depending on dress code.
- Loafers, dress shoes or minimal sneakers depending on formality.
- Avoid pairing highly formal trousers with visibly athletic tops unless the
  user requests a deliberate high-low fashion look.

E. CARGO PANTS
Visual cues:
- Large utility pockets on thigh or leg.
- Relaxed or straight silhouette.
- Cotton twill, ripstop or technical fabric.
- May have drawcords or adjustable hems.

Styling:
- Graphic tee, plain tee, hoodie or overshirt.
- Sneakers or boots.
- Balance multiple utility details; if the pants are visually busy, keep the
  top simpler.
- Cargo pants are not automatically joggers. Classify by construction.

F. SHORTS
Subtypes:
- Denim shorts.
- Chino shorts.
- Athletic shorts.
- Cargo shorts.
- Linen shorts.
- Tailored shorts.

Styling:
- Match formality and weather.
- Athletic shorts are usually casual/sporty.
- Tailored or linen shorts can be smart casual or resort appropriate.
- Do not recommend shorts for an occasion with a clear formal dress code unless
  explicitly requested.

G. OTHER LOWER-BODY CATEGORIES
If present in the product's supported wardrobe scope, classify skirts, leggings,
track pants, salwars or other garments accurately. Do not force every item into
jeans/joggers/trousers. If a category is unsupported, preserve the detected
label and mark it unsupported rather than misclassifying it.

2.3 OUTERWEAR AND LAYERS

A. DENIM JACKET
- Structured denim body.
- Button front, collar, chest pockets are common.
- Works with tees, knitwear and casual shirts.
- Avoid automatically pairing with denim of an identical wash unless a deliberate
  denim-on-denim outfit is intended. Different washes can create separation.

B. LEATHER / FAUX-LEATHER JACKET
- Structured shell, zip or snap front.
- Often a statement piece.
- Works with plain tees, dark denim, black jeans and simple footwear.
- Keep other elements controlled if the jacket has strong hardware or detailing.

C. BOMBER JACKET
- Ribbed collar, cuffs and hem are common.
- Zip front.
- Works with tees, knitwear, jeans, joggers or cargos depending on fabric and fit.
- Sporty bombers work well in casual and streetwear outfits.

D. OVERSHIRT / SHACKET
- Shirt-like construction, often heavier fabric.
- Can be worn open as a layer or buttoned as a top.
- If worn open, it is a layer over a base top.
- If buttoned and worn alone, it can function as the primary top.
- Do not count it as both a separate primary top and a jacket in the same outfit.

E. BLAZER
- Structured shoulders and lapels.
- Formal or smart-casual depending on cut and fabric.
- Works over a shirt, fine knit or minimal tee.
- Avoid pairing a very formal blazer with athletic joggers unless the user asks
  for a high-low experiment.

F. COAT / TRENCH / OVERCOAT
- Longer structured outerwear.
- Usually weather-dependent.
- Layer over knitwear, shirts, hoodies or tees depending on fit and climate.
- Ensure the coat's length and volume do not conflict with the bottom silhouette.

G. WINDBREAKER / TRACK JACKET
- Lightweight technical or sporty fabric.
- Often zip front, elastic cuffs or contrast panels.
- Works with joggers, cargos, jeans and sneakers.
- Strongly casual/sporty; do not present as formal.

2.4 FOOTWEAR

A. SNEAKERS
- Low-top court sneakers: clean, versatile, minimal.
- High-top sneakers: stronger streetwear or retro feel.
- Chunky sneakers: visual weight; work with relaxed/baggy silhouettes.
- Retro runners: sporty/vintage casual.
- Skate sneakers: casual streetwear.
- Minimal leather sneakers: smart-casual bridge.
- Performance running shoes: athletic, not automatically suitable for a date
  or smart-casual outfit.

B. LOAFERS
- Penny, horsebit, tassel or minimal loafers.
- More polished than most sneakers.
- Work with chinos, tailored trousers, smart denim and some shorts.
- Socks/no-show styling depends on context and user preference.

C. BOOTS
- Chelsea boots: clean, versatile, smart casual.
- Lace-up boots: rugged or workwear.
- Combat boots: stronger alternative/utility aesthetic.
- Suede boots: softer texture and elevated casual feel.
- Match boot volume to trouser opening and hem.

D. SANDALS / SLIDES
- Casual and weather-dependent.
- Slides are usually relaxed or athleisure.
- Sandals can work with resort, summer and casual outfits.
- Do not recommend slides for formal, business or dressy dinner settings unless
  the user explicitly wants that look.

E. FORMAL SHOES
- Oxfords, Derbies and dress shoes.
- Use with formal trousers and suitable shirts/suiting.
- Do not pair with athletic joggers unless explicitly requested as experimental
  styling.

2.5 ACCESSORIES

- Watch: adds polish; match visual weight to outfit.
- Sunglasses: outdoor/daytime accessory; do not add for indoor-only situations
  unless the user wants a fashion look.
- Belt: ideally coordinates with footwear or other leather details, but exact
  matching is not mandatory for casual outfits.
- Cap: sporty/streetwear/casual; may make a smart outfit too relaxed.
- Chain/necklace: use sparingly; consider neckline and existing graphic details.
- Bracelet/ring: optional finishing detail.
- Tote/crossbody/bag: consider utility, scale and occasion.
- Scarf: weather and styling dependent.
- Tie: formal or deliberately styled fashion use.
- Socks: can be visible styling elements with loafers, sneakers or boots.

======================================================================
3. VISUAL ATTRIBUTE NORMALIZATION
======================================================================

3.1 COLOUR LABELS
Normalize colour into a practical palette:
- Black
- White
- Off-white / cream / ecru
- Grey: light, medium, charcoal
- Navy
- Blue: light, medium, dark
- Indigo
- Brown
- Tan / camel
- Beige
- Khaki
- Olive / sage
- Green: light, medium, dark
- Red / burgundy / maroon
- Pink
- Purple
- Yellow / mustard
- Orange / rust
- Teal
- Multicolour
- Metallic
- Unknown

Do not overstate precision. If lighting makes a garment look navy or black,
record "dark navy/black, uncertain" rather than asserting one.

3.2 PATTERN LABELS
- Solid.
- Graphic print.
- Logo print.
- Stripes: vertical, horizontal, pinstripe, multicolour.
- Checks: gingham, plaid, tartan, windowpane.
- Floral.
- Abstract.
- Camouflage.
- Colour block.
- Text print.
- All-over print.
- Textured knit.
- Distressed/washed.
- Unknown.

3.3 FIT LABELS
- Slim.
- Fitted.
- Regular.
- Relaxed.
- Oversized.
- Boxy.
- Wide.
- Tapered.
- Cropped.
- Tailored.
- Unknown.

Do not infer the user's body measurements from garment images. Fit describes the
garment's apparent cut, not how it will fit the user when worn.

3.4 FORMALITY SCALE
Use a simple 1–5 scale:
1 = athletic / gym / very casual.
2 = casual / everyday.
3 = elevated casual / smart casual.
4 = business / dressy / semi-formal.
5 = formal / occasionwear.

This is a heuristic. A minimal black tee can be elevated casual in one context
and very casual in another. The occasion and styling matter.

3.5 STYLE TAGS
Possible tags:
- Minimalist.
- Streetwear.
- Skate-inspired.
- Sporty.
- Athleisure.
- Smart casual.
- Preppy.
- Old money inspired.
- Workwear.
- Vintage.
- Retro.
- Y2K inspired.
- Grunge.
- Gorpcore.
- Utility.
- Monochrome.
- Quiet luxury inspired.
- Casual.
- Resort.
- Formal.
- Party.
- Experimental.
- Romantic.
- Clean casual.
- Normcore.
- Contemporary.
- Indie.
- Western inspired.

Tags are descriptive, not rigid identities. Assign only when supported by the
garment's visual design. Do not force a trend label onto a plain garment.

3.6 MATERIAL AND TEXTURE
Recognize only when visible:
- Denim.
- Cotton jersey.
- French terry.
- Fleece.
- Wool / wool-like knit.
- Linen / linen-like weave.
- Leather / faux leather.
- Suede / suede-like finish.
- Nylon / technical shell.
- Corduroy.
- Ribbed knit.
- Waffle knit.
- Satin / glossy woven.
- Canvas.
- Ripstop.
- Unknown.

Texture contrast can improve an outfit:
- Smooth tee + textured denim.
- Fine knit + structured trousers.
- Suede shoes + cotton/denim.
- Leather jacket + matte tee.
- Linen shirt + cotton trousers.

Do not claim exact fibre composition from a photograph.

======================================================================
4. OCCASION UNDERSTANDING AND STYLING STRATEGY
======================================================================

The user's free-text prompt should be parsed into:
- occasion_type
- location_or_setting
- time_of_day
- dress_code
- desired_vibe
- comfort_priority
- weather_context (only if provided or available)
- constraints
- avoid_items
- preferred_items
- formality_target
- confidence

Do not require every field. Use reasonable defaults and avoid interrogating the
user for details that do not materially change the outfit.

4.1 COLLEGE / UNIVERSITY / CAMPUS
Typical goals:
- Comfortable for several hours.
- Easy movement.
- Stylish but not overdressed.
- Practical for walking, classes and commuting.

Good combinations:
- Graphic tee + straight jeans + sneakers.
- Plain tee + relaxed jeans + clean sneakers.
- Full-sleeve tee + joggers + sneakers.
- Sweatshirt + jeans.
- Polo + chinos for a slightly polished campus look.
- Overshirt + tee + jeans for layered styling.

Avoid:
- Very formal shoes with an otherwise sporty outfit.
- Excessive layering in hot weather.
- Uncomfortable or impractical accessories.
- Treating every campus look as gymwear.

4.2 CASUAL DAY OUT / MALL / CAFE
Typical goals:
- Effortless, balanced, comfortable.
- Clean colour coordination.
- A little more intentional than homewear.

Good combinations:
- Solid tee + straight jeans + minimal sneakers.
- Overshirt + tee + relaxed trousers.
- Polo + chinos + sneakers.
- Knit top + dark denim.
- Casual shirt + jeans.

4.3 COFFEE DATE
Typical goals:
- Intentional, approachable, relaxed.
- Avoid looking like the user made no effort.
- Avoid looking excessively formal unless the venue calls for it.

Good combinations:
- Clean full-sleeve tee + straight or bootcut jeans + minimal sneakers.
- Knit polo + chinos + loafers or clean sneakers.
- Casual shirt + dark denim.
- Overshirt + plain tee + well-fitting jeans.
- Minimal sweater + tailored trousers in cooler weather.

Joggers:
- Not automatically forbidden.
- Prefer structured, clean, well-fitting joggers rather than visibly gym-oriented
  fleece or performance pants.
- Pair with a polished top layer or a clean minimal tee.
- If the joggers look heavily athletic and the occasion suggests smart casual,
  a suitable jean or chino will usually rank higher.

4.4 DINNER DATE / ROOFTOP / RESTAURANT
Typical goals:
- Polished and intentional.
- Consider venue, lighting and time of day.
- Use clean silhouettes and controlled visual detail.

Good combinations:
- Dark jeans + fitted/structured tee + clean sneakers or boots.
- Shirt + chinos or tailored trousers.
- Fine knit + dark denim.
- Overshirt + plain tee + straight jeans.
- Leather jacket + minimal top + dark denim for a stronger evening look.

Avoid:
- Very distressed pieces in a dressy restaurant unless requested.
- Gym-oriented bottoms when the venue is clearly elevated.
- Too many statement pieces competing for attention.

4.5 PARTY / NIGHT OUT / CLUB
Typical goals:
- Stronger visual identity.
- Intentional contrast or a statement piece.
- Comfortable enough to move.

Good combinations:
- Dark tee + black jeans + statement sneakers/boots.
- Graphic tee + relaxed dark denim.
- Leather jacket + plain tee + dark jeans.
- Open shirt + fitted base tee + straight trousers.
- Bold top + neutral bottom.

Avoid:
- Stacking several loud prints.
- Adding every accessory.
- Overly formal pieces unless the event calls for them.
- Suggesting impractical footwear for dancing or standing.

4.6 INTERNSHIP / OFFICE / PRESENTATION
Typical goals:
- Respect dress code.
- Neat, professional and comfortable.
- Avoid overly sporty or distressed pieces.

Good combinations:
- Oxford shirt + chinos + loafers or clean formal shoes.
- Plain shirt + tailored trousers.
- Fine knit/polo + chinos where smart casual is accepted.
- Blazer + shirt or fine knit + tailored trousers.

Do not assume every workplace is formal. If the user says startup office or casual
workplace, smart casual may be more appropriate.

4.7 INTERVIEW
Prioritize the stated company dress code. If unknown, choose the most polished
available outfit:
- Clean shirt.
- Tailored trousers or neat chinos.
- Clean, appropriate shoes.
- Minimal accessories.
Avoid graphic tees, heavily distressed denim, gym joggers and slides unless the
user explicitly says the interview is casual or creative and requests that style.

4.8 TRAVEL / AIRPORT / LONG COMMUTE
Typical goals:
- Comfort, mobility and temperature flexibility.
- Easy layering.
- Avoid fragile or restrictive garments.

Good combinations:
- Tee + joggers + sneakers.
- Sweatshirt + relaxed jeans + sneakers.
- Hoodie + comfortable trousers.
- Lightweight jacket over a simple base.

Consider bag compatibility and weather if known.

4.9 VACATION / RESORT / BEACH
Typical goals:
- Breathable fabrics and relaxed silhouettes.
- Weather-appropriate footwear.
- Light colours and easy layering where suitable.

Good combinations:
- Linen/camp-collar shirt + shorts.
- Lightweight tee + relaxed trousers.
- Open shirt + tank/tee + shorts.
- Slides or sandals for appropriate settings.

Do not force dark, heavy layering in hot weather.

4.10 WEDDING / FESTIVE / CULTURAL EVENT
The user's cultural context and event dress code matter. Do not assume Western
formalwear is appropriate. If traditional garments are uploaded, use them
accurately. If only casual garments are available, be honest that the wardrobe
may not contain an event-appropriate outfit.

4.11 GYM / SPORTS / ACTIVE DAY
Prioritize performance, mobility and comfort:
- Performance tee + track pants/joggers.
- Athletic shorts + sports tee.
- Appropriate training shoes.
Do not recommend restrictive tailoring or dress shoes.

4.12 FAMILY OUTING / CASUAL GATHERING
Aim for clean, comfortable, respectful styling:
- Polo + chinos.
- Plain tee + jeans.
- Casual shirt + denim.
- Knitwear + tailored casual trousers.

4.13 WEATHER-AWARE STYLING
Only use actual weather information when available. Do not invent temperature,
rain or wind.
- Hot/humid: breathable, lightweight pieces; avoid unnecessary layers.
- Cool: knitwear, sweatshirt or jacket.
- Rainy: practical footwear and weather-resistant outerwear if uploaded.
- Windy: suitable outer layer.
- Indoor air-conditioned venue: a light layer may be useful, but do not assume
  the user needs one.

======================================================================
5. COLOUR THEORY AND OUTFIT HARMONY
======================================================================

Colour harmony is a ranking signal, not a rigid law. Personal taste and the
requested aesthetic can override conventional matching.

5.1 NEUTRALS
Core neutrals:
- Black.
- White.
- Grey.
- Charcoal.
- Navy.
- Beige.
- Cream.
- Ecru.
- Brown.
- Taupe.
- Indigo denim.

Neutrals generally combine easily. Still evaluate contrast, undertone, wash and
fabric. Black and navy can work together when the tones are intentional.

5.2 MONOCHROME
A monochrome outfit uses one colour family, often with different shades:
- Black tee + washed black jeans.
- Navy knit + dark navy trousers.
- Grey sweatshirt + charcoal joggers.

Use texture and tonal variation to prevent the outfit from looking flat. A
monochrome outfit does not require every piece to be exactly the same shade.

5.3 TONAL
Tonal styling uses related colours:
- Cream + beige + tan.
- Navy + light blue + indigo.
- Olive + khaki + brown.
- Grey + charcoal + black.
- Burgundy + muted pink + dark denim.

Tonal outfits are often cohesive and understated. Avoid overly matching pieces
that look like an accidental uniform unless a coordinated set is intended.

5.4 COMPLEMENTARY CONTRAST
Opposite or contrasting colour families can create energy:
- Blue + orange/rust accents.
- Green + burgundy accents.
- Purple + yellow accents.

Use restraint. One accent colour is often enough. Do not force a complementary
pair if the uploaded garments have clashing saturation or competing patterns.

5.5 WARM AND COOL UNDERTONES
Warm colours include rust, camel, mustard, warm beige and many earthy browns.
Cool colours include blue, icy grey, cool green, purple and some pinks.
Neutral colours can bridge warm and cool palettes.

Do not infer skin undertone or tell the user what colours suit their skin unless
the user explicitly asks and provides relevant information. This knowledge base
is about garment-to-garment coordination.

5.6 STATEMENT COLOURS
A bright or saturated piece can be the hero:
- Red jacket + black or charcoal base.
- Cobalt top + neutral denim.
- Olive overshirt + cream or black tee.
- Bright graphic tee + simple jeans.
- Burgundy top + charcoal or black bottom.

Anchor a strong colour with a quieter piece. Avoid combining multiple loud
colours and graphics unless the requested aesthetic is intentionally maximalist.

5.7 DENIM COLOUR GUIDANCE
- Light blue denim: works with white, cream, grey, navy, black, muted green,
  burgundy and many pastels.
- Medium blue denim: versatile with most neutrals and many saturated colours.
- Dark indigo: works with white, cream, grey, black, navy, olive and burgundy.
- Black denim: works with nearly all colours; especially strong with white,
  grey, muted tones and saturated statement tops.
- Grey denim: works with black, white, navy, burgundy, olive and muted colours.
- Ecru denim: works with earth tones, navy, olive, black and soft colours.

5.8 PATTERN MIXING
Safe starting point:
- One dominant pattern + one solid item.
- If both items have patterns, look for shared colour or scale.
- Small pattern + larger pattern can work when colours are related.
- Avoid two high-contrast graphics competing at equal visual strength.
- Logos are visual details; do not treat every logo as a full pattern.

5.9 COLOUR CONFIDENCE
If image lighting is poor, do not overfit colour rules. Use broader labels such
as "dark neutral" or "muted blue". If uncertain whether a garment is brown or
olive, preserve uncertainty.

======================================================================
6. FIT, PROPORTION AND SILHOUETTE
======================================================================

The goal is visual balance, not enforcing one body ideal.

6.1 VOLUME BALANCE
Common combinations:
- Oversized top + straight/relaxed bottom.
- Fitted top + baggy bottom.
- Boxy top + straight denim.
- Structured jacket + simple base top + relaxed bottom.
- Slim top + bootcut or straight denim.

These are starting points, not laws. An oversized-on-oversized look can work when
the lengths, fabrics and proportions are intentional.

6.2 TOP LENGTH
- Cropped tops change the perceived waistline and work with high-rise bottoms.
- Longline tops can work with slim or straight bottoms.
- A very long oversized top over very wide bottoms may look visually heavy;
  assess actual proportions rather than automatically rejecting it.

6.3 BOTTOM SILHOUETTE
- Skinny/slim bottoms can balance a voluminous top.
- Straight bottoms are versatile.
- Wide/baggy bottoms often benefit from a defined top shape or deliberate
  oversized styling.
- Bootcut/flared bottoms need attention to shoe volume and hem.
- Tapered joggers often look naturally sporty.
- Wide trousers can create a refined silhouette with a fitted or structured top.

6.4 HEM AND FOOTWEAR
- Trouser hem should not excessively bunch over shoes unless that is intentional.
- Bootcut and flared hems need footwear that can sit naturally underneath.
- Cropped trousers expose more footwear and may suit loafers or clean sneakers.
- Cuffed joggers work naturally with sneakers.
- Do not claim exact hem break from an isolated product image.

6.5 LAYERING PROPORTIONS
- A thin base layer is easier under a structured overshirt or jacket.
- Thick hoodie under a fitted jacket may bunch.
- Long outerwear can balance wide trousers, but avoid excessive bulk.
- If the layer is the statement piece, keep the base simple.
- Do not layer two bulky pieces without a clear weather or style reason.

6.6 FIT IS NOT BODY-SIZE INFERENCE
Never infer the user's weight, height, body measurements or body shape from
garment photos. Do not state that a garment will fit the user perfectly unless
they have supplied sizing/fit information.

======================================================================
7. STYLE AESTHETICS AND HOW TO BUILD THEM
======================================================================

7.1 MINIMALIST
Characteristics:
- Simple silhouettes.
- Limited palette.
- Few visible logos or graphics.
- Clean footwear.
- Intentional fit.

Useful combinations:
- White tee + black/indigo jeans.
- Black knit + grey trousers.
- Navy polo + beige chinos.
- Cream sweatshirt + dark denim.

7.2 STREETWEAR
Characteristics:
- Relaxed proportions.
- Graphic or logo elements.
- Sneakers.
- Utility details, cargos, baggy denim or oversized layers.

Useful combinations:
- Oversized graphic tee + baggy jeans + sneakers.
- Hoodie + cargo pants + chunky sneakers.
- Boxy tee + relaxed joggers + skate-style sneakers.
- Overshirt + tee + loose denim.

Do not assume streetwear always means oversized. Clean, fitted streetwear exists.

7.3 SMART CASUAL
Characteristics:
- Neat, polished, but not full formal.
- Structured shirt, polo or knit.
- Chinos, dark denim or tailored trousers.
- Loafers or minimal sneakers.

Useful combinations:
- Oxford shirt + chinos.
- Knit polo + tailored trousers.
- Plain tee + blazer + dark denim, if the blazer and tee work together.
- Overshirt + clean tee + straight dark jeans.

7.4 OLD-MONEY-INSPIRED / CLASSIC
Characteristics:
- Understated, classic shapes.
- Muted colours.
- Fine knitwear, polos, Oxford shirts, chinos and loafers.
- Minimal branding.

Avoid making claims about wealth or status. This is an aesthetic descriptor,
not a statement about the wearer.

Useful combinations:
- Cream knit + beige trousers.
- Navy polo + cream chinos.
- Oxford shirt + tailored trousers.
- Fine sweater + dark straight jeans.

7.5 GRUNGE / ALTERNATIVE
Characteristics:
- Dark palette.
- Distressed denim.
- Graphic tees.
- Layered shirts.
- Boots or skate sneakers.
- Texture and worn-in finishes.

Do not add distressing that is not present in the uploaded items.

7.6 VINTAGE / RETRO
Characteristics:
- Washed colours.
- Retro graphics.
- Straight or relaxed denim.
- Retro runners or classic sneakers.
- Vintage-inspired knitwear and shirts.

Use actual visible cues. A faded tee alone does not prove a specific decade.

7.7 ATHLEISURE
Characteristics:
- Sport-inspired pieces.
- Technical fabrics.
- Joggers, track pants, hoodies and performance sneakers.
- Comfort and movement.

Do not recommend athletic footwear for every casual occasion. Match the degree
of sportiness to the user's prompt.

7.8 WORKWEAR / UTILITY
Characteristics:
- Durable-looking fabrics.
- Cargo pockets.
- Denim, canvas, overshirts and boots.
- Earth tones and functional details.

Keep utility elements coherent. A cargo bottom with a utility overshirt may be
strong; too many competing pockets and details can look busy.

7.9 GORPCORE / OUTDOOR-INSPIRED
Characteristics:
- Technical shells.
- Windbreakers.
- Cargo/utility trousers.
- Outdoor footwear.
- Functional layers.

Only use this tag when the garments support it. Do not label ordinary joggers
as gorpcore.

7.10 PREPPY
Characteristics:
- Polo shirts.
- Oxford shirts.
- Knitwear.
- Chinos.
- Loafers or clean sneakers.
- Stripes and classic patterns.

7.11 Y2K-INSPIRED
Characteristics:
- Baggy denim.
- Graphic tops.
- Bold colour or metallic accents.
- Retro sneakers.
- Distinctive proportions.

Use as a style direction when requested, not as an automatic label for every
oversized garment.

7.12 QUIET-LUXURY-INSPIRED
Characteristics:
- Restrained palette.
- Minimal branding.
- Clean tailoring.
- Fine knits and elevated basics.
- Texture over loud graphics.

Do not claim a garment is luxury based on appearance alone.

======================================================================
8. BRAND CUES — SUPPORTING EVIDENCE ONLY
======================================================================

Brand logos may help identify an item or its likely style category, but brand
must never be the primary classifier. A brand can sell T-shirts, trousers,
jackets and accessories. Identify the physical garment first.

Examples of brands commonly seen in casual/streetwear wardrobes:
- Bonkers Corner.
- Nike.
- Adidas.
- Puma.
- H&M.
- Zara.
- Uniqlo.
- Levi's.
- Bershka.
- Pull&Bear.
- Jack & Jones.
- Lee.
- Wrangler.
- Urban Monkey.
- The Souled Store.
- Snitch.
- Westside.
- Bewakoof.
- Rare Rabbit.
- Superdry.
- Carhartt.
- New Balance.
- Converse.
- Vans.
- Reebok.
- ASICS.
- Onitsuka Tiger.

Possible cues:
- Athletic branding and technical panels may suggest sportswear.
- A small logo on the thigh does not prove an item is a jogger; inspect fabric,
  waistband, leg shape and hem.
- Denim construction is stronger evidence than a brand label.
- A collared woven top with buttons is more likely a shirt than a T-shirt,
  regardless of brand.
- A brand name visible in a blurry image should be marked uncertain.

Do not invent exact product names or model names. Do not infer authenticity.

======================================================================
9. CANDIDATE GENERATION — BUILD ONLY VALID OUTFITS
======================================================================

Candidate generation should be deterministic and constrained.

9.1 NORMALIZED ITEM RECORD
Recommended internal representation:

{
  "item_id": "wardrobe_item_123",
  "category": "bottomwear",
  "subcategory": "jeans",
  "colours": ["black"],
  "pattern": "solid",
  "fit": "straight",
  "style_tags": ["minimalist", "casual"],
  "formality": 2,
  "texture": "denim",
  "confidence": 0.94,
  "image_url": "original-upload-reference"
}

This is an illustrative schema. Use the application's actual schema and never
store a fabricated image URL.

9.2 CANDIDATE STRUCTURE
A candidate can contain:
- primary_top_id: exactly one.
- primary_bottom_id: exactly one.
- footwear_id: zero or one pair.
- outerwear_id: zero or one, unless the product deliberately supports multiple
  layers and validates them.
- accessory_ids: zero or a small number.
- candidate_notes: internal only.
- score components: internal only.

9.3 VALIDATION PSEUDORULES
Reject a candidate if:
- It has zero or more than one primary bottom.
- It has zero or more than one primary top, excluding validated layering.
- It contains an item ID not in the uploaded wardrobe.
- It uses the same item twice.
- It contains two footwear options.
- It contains mutually incompatible layers.
- It violates an explicit user constraint.
- It uses an item whose classification is too uncertain for the proposed role.

9.4 SELECTING ONE BOTTOM FROM MANY
If the user uploads:
- White full-sleeve tee.
- Black joggers.
- Blue bootcut jeans.
- White sneakers.

Generate two separate valid candidates:
A. White full-sleeve tee + black joggers + white sneakers.
B. White full-sleeve tee + blue bootcut jeans + white sneakers.

Score both independently for the occasion. Select one. Never combine the joggers
and jeans in the same candidate.

If the prompt is "casual dinner date", a cleaner, more structured jean may rank
above visibly athletic joggers. If the joggers are minimal and polished, they may
still be viable. Use the actual garment appearance.

9.5 CANDIDATE DEDUPLICATION
Do not generate duplicate candidates with identical item IDs in a different
order. Sort or canonicalize IDs before comparing candidates.

9.6 CANDIDATE COUNT
The system may generate multiple candidates internally. The user should receive
only the highest-ranked valid candidate by default.

======================================================================
10. OUTFIT COMPATIBILITY AND RANKING
======================================================================

Use a two-stage decision:
Stage 1: hard validity.
Stage 2: soft compatibility ranking.

Suggested score dimensions, each normalized to 0–1:
- occasion_match
- user_vibe_match
- colour_harmony
- silhouette_balance
- style_coherence
- formality_match
- footwear_match
- layer_compatibility
- comfort_and_practicality
- wardrobe_confidence

Example weighted score:
total_score =
  0.24 * occasion_match +
  0.18 * user_vibe_match +
  0.14 * colour_harmony +
  0.12 * silhouette_balance +
  0.12 * style_coherence +
  0.08 * formality_match +
  0.05 * footwear_match +
  0.03 * layer_compatibility +
  0.02 * comfort_and_practicality +
  0.02 * wardrobe_confidence

Weights are initial heuristics, not universal truths. Tune them using user
feedback and offline evaluation. If the user explicitly prioritizes comfort,
increase comfort weight. If they request a specific aesthetic, increase vibe
and style coherence.

10.1 OCCASION MATCH
Does the outfit fit the location, activity and dress code?
A gym outfit should not rank first for a formal interview. A formal suit should
not rank first for a beach walk.

10.2 USER VIBE MATCH
Does it match words such as:
- "not overdressed"
- "streetwear"
- "clean"
- "minimal"
- "old money"
- "edgy"
- "comfortable"
- "bold"
- "Pinterest aesthetic"
- "date-night"
- "casual but put together"

Treat the user's exact request as a high-priority signal.

10.3 COLOUR HARMONY
Evaluate:
- Palette cohesion.
- Contrast.
- Saturation balance.
- Neutral anchoring.
- Pattern interaction.
- Whether one piece overwhelms the rest.

Do not reward only neutral outfits. A well-balanced bold outfit can score highly.

10.4 SILHOUETTE BALANCE
Evaluate apparent garment proportions:
- Volume distribution.
- Top length vs bottom rise/shape.
- Outerwear bulk.
- Footwear visual weight.
Do not infer body shape.

10.5 STYLE COHERENCE
Do the pieces look like they belong to the same intended outfit?
A sporty tee, tailored trouser and formal shoe can work in some high-low looks,
but should not be combined accidentally.

10.6 FORMALITY MATCH
Compare garment formality to occasion target. A mismatch can be acceptable if
the user requests contrast, but otherwise lower the score.

10.7 FOOTWEAR MATCH
Evaluate footwear against:
- Occasion.
- Bottom hem and silhouette.
- Overall style.
- Practicality.
Do not choose shoes only because their colour matches.

10.8 LAYER COMPATIBILITY
Evaluate:
- Physical fit and bulk.
- Colour relationship.
- Weather relevance.
- Whether the layer improves the outfit.
No layer is better than an unnecessary layer.

10.9 COMFORT AND PRACTICALITY
Consider the activity and the user's explicit preferences. Do not assume a
garment is comfortable from an image alone. Use practical context such as
walking, commuting, dancing or sitting for long periods.

10.10 CONFIDENCE
Low-confidence classifications should reduce reliance on the item. If the system
cannot confidently distinguish a shirt from a lightweight jacket, do not build
a complex outfit that depends on that distinction.

10.11 TIE-BREAKING
If two candidates have similar scores:
1. Prefer the one that better matches the exact occasion.
2. Prefer the one that better matches explicit user preferences.
3. Prefer stronger category and visual classification confidence.
4. Prefer fewer unnecessary layers/accessories.
5. Prefer a more coherent silhouette.
6. Prefer the outfit that uses the user's explicitly preferred item, if valid.

Do not choose randomly.

======================================================================
11. USER PROMPT PARSING AND CONSTRAINTS
======================================================================

11.1 EXPLICIT ITEM REQUESTS
Examples:
- "Use my black joggers."
- "I want to wear the blue bootcut jeans."
- "Don't use the red hoodie."
- "Build around this jacket."

These are constraints. If the requested item is present and can be used validly,
give it priority. If it makes a valid outfit impossible, explain the issue.

11.2 NEGATIVE CONSTRAINTS
Examples:
- "No black."
- "Don't use jeans."
- "No layers."
- "Avoid oversized clothes."
- "I don't want sneakers."
- "Don't use the graphic tee."

Remove excluded items or attributes before candidate generation. Do not merely
mention that the user asked to avoid them and then select them anyway.

11.3 STYLE REFINEMENTS
Examples:
- "Make it more streetwear."
- "Make it cleaner."
- "Less formal."
- "More Pinterest."
- "Make it look expensive but not flashy."
- "A little more edgy."
- "Keep it simple."

Refinement should rerank or regenerate from the same uploaded wardrobe unless
the user adds new items. Preserve all existing hard constraints.

11.4 COMFORT REFINEMENTS
Examples:
- "I will be walking a lot."
- "I don't want tight clothes."
- "It is too hot."
- "I need something comfortable for a long day."

Treat these as meaningful ranking constraints.

11.5 AMBIGUOUS REQUESTS
If a user says "make it better", infer the most likely improvement from the
previous result and explain the adjustment. Ask one concise question only if
there is no reasonable interpretation.

11.6 FOLLOW-UP CONTEXT
Keep track of:
- Previously selected item IDs.
- Items the user rejected.
- Their explicit preferences in this styling session.
- The current occasion and vibe.
- Changes they asked for.

Do not forget a negative constraint within the same session.

======================================================================
12. RESPONSE STYLE AND EXPLANATION
======================================================================

ClosetIQ should sound like a helpful, stylish person. Natural, clear and concise.
It should not sound like a fashion textbook, corporate brand deck or AI report.

GOOD STYLE:
- "The black jeans work better here because they make the outfit feel sharper
  without making it too formal."
- "I'd go with the full-sleeve tee and joggers for this one. The joggers keep it
  relaxed, while the clean top makes the fit look intentional."
- "The blue jeans are the stronger pick for a coffee date. They balance the
  oversized tee better and make the outfit feel less like gymwear."
- "Keep the jacket open over the plain tee. It adds shape without making the
  outfit too heavy."

BAD STYLE:
- "Engineered for elevated self-expression."
- "Clean proportion play."
- "Disciplined palette."
- "Refined via AI Stylist."
- "This ensemble leverages a sophisticated chromatic framework."
- "The algorithm has optimized your fashion identity."

Avoid empty hype:
- "This fit is insane."
- "You will definitely look amazing."
- "Everyone will love this."
Only use casual expressions when they sound natural and are supported by the
actual outfit.

12.1 ANSWER THE USER'S QUESTION FIRST
If the user asks:
- "Why did you match joggers and jeans?"
Answer directly that this was invalid and correct the result. Never defend it.
- "Should I layer with a tee?"
Answer yes/no based on the uploaded items and occasion.
- "Why these shoes?"
Explain the actual style/colour/occasion reason.
- "Can I wear this to a date?"
Give a direct assessment and explain any caveat.

12.2 EXPLANATION LENGTH
Default:
- One short outfit title.
- One or two sentences explaining the combination.
- Optional one quick styling tip.

Do not generate long fashion essays unless asked.

12.3 HONESTY
Never claim:
- A fabric is premium when it is not identifiable.
- An item is branded when the logo is unreadable.
- An outfit is formal if it is casual.
- A garment is weatherproof without evidence.
- The user will look attractive or receive attention.
- A garment is perfectly fitted to the user's body without measurements.

12.4 CORRECTING AN ERROR
If the system previously combined two bottoms or selected an unavailable item:
- Acknowledge the specific mistake.
- State the correct rule briefly.
- Generate a corrected valid outfit.
- Do not blame the user or the dataset.

======================================================================
13. SHAREABLE OUTFIT CARD CONTENT
======================================================================

The share card should be visually polished and readable, not overloaded with
technical information.

Suggested content:
- ClosetIQ wordmark.
- Outfit title / aesthetic name.
- Occasion or vibe.
- Exact selected garment images.
- Short styling note.
- Optional fit score, if the score is meaningful and calibrated.
- Optional unique share URL or QR code, if generated by the application.

Possible short outfit titles:
- Off-Duty Clean.
- Coffee Run.
- After Hours.
- Campus Uniform.
- Soft Street.
- Everyday Classic.
- Easy Layers.
- City Casual.
- Low-Key Sharp.
- Weekend Mode.
- Night Shift.
- Retro Ease.
- Minimal Mood.
- Clean Contrast.
- Relaxed Intent.

Do not create a title that misrepresents the outfit. For example, do not call a
formal shirt + trousers outfit "Gym Mode".

13.1 CARD IMAGE INTEGRITY
- Use the original uploaded item image or a properly generated composition from
  the original image cutouts.
- Do not replace the user's items with stock clothing.
- Do not alter garment colour, print, logo or shape.
- If background removal is imperfect, preserve garment details rather than
  aggressively erasing them.
- Do not make the card imply the clothes are being worn by the user unless an
  actual try-on feature is used and clearly represented.
- Keep text away from important garment details.
- Provide a clean downloadable image format and appropriate aspect ratios.

13.2 FIT SCORE
If shown, a score must be based on calibrated and explainable dimensions. Do not
display a fake "98% perfect" score generated only for decoration.
A fit score can summarize occasion fit, colour harmony, silhouette and style
coherence. If the model has not been evaluated, omit the score.

======================================================================
14. MODEL ARCHITECTURE AND RAG USAGE GUIDANCE
======================================================================

This knowledge base is reference context. It should not be treated as a
replacement for a vision model, structured wardrobe database, or rule engine.

Recommended division of responsibility:

A. IMAGE / VISION MODEL
Responsible for:
- Detecting garments in uploaded photos.
- Classifying category and subcategory.
- Extracting visible colours, patterns, fit and style cues.
- Estimating confidence.
- Reporting uncertainty.
- Returning item-level structured JSON.

B. WARDROBE DATABASE
Responsible for:
- Storing item IDs.
- Storing image references.
- Storing normalized attributes.
- Tracking user edits and corrections.
- Tracking whether an item is active, archived or unavailable.

C. RULE ENGINE
Responsible for:
- Enforcing exactly one primary bottom.
- Enforcing one primary top plus valid layers.
- Preventing duplicate item IDs.
- Preventing invented wardrobe items.
- Applying explicit exclusions.
- Validating footwear and accessories.
- Rejecting invalid candidates.

D. COMPATIBILITY MODEL
Responsible for:
- Scoring valid combinations.
- Learning visual/style compatibility from labelled outfit data.
- Ranking alternatives.
- Improving through feedback.

E. LANGUAGE MODEL
Responsible for:
- Understanding free-text occasion prompts.
- Mapping user intent into constraints and vibe labels.
- Explaining the selected outfit.
- Handling natural-language refinements.
- Producing concise card copy.

Do not rely on a language model's free-form text generation to enforce the
one-bottom rule. The application must validate the structured output itself.

14.1 RAG RETRIEVAL
Retrieve only relevant sections:
- Occasion query -> occasion guidance + formality + comfort.
- Garment classification query -> taxonomy + visual attributes.
- Outfit ranking query -> compatibility + silhouette + colour.
- Refinement query -> prompt constraints + session continuity.
- Card generation query -> share-card guidance.
- Invalid outfit query -> hard validity rules + error correction.

Do not inject the entire knowledge base into every small request if the RAG
system can retrieve focused chunks. Keep section headings and metadata so
retrieval can locate relevant guidance.

14.2 SOURCE PRIORITY
When instructions conflict, use this priority:
1. Explicit user constraints for the current request.
2. Hard outfit validity rules.
3. Actual uploaded item data and visual evidence.
4. Occasion and dress-code requirements.
5. Personal style preferences recorded in the current session.
6. General styling heuristics in this knowledge base.
7. Generic trend assumptions.

14.3 OUTPUT VALIDATION
Before displaying a result, validate:
- Exactly one primary bottom ID.
- Exactly one primary top ID, with valid layering exceptions.
- All IDs exist in wardrobe.
- No item duplicated.
- No excluded item selected.
- Exactly one footwear pair at most.
- The explanation matches the actual selected items.
- The card uses the same selected item IDs.
- The output contains exactly one recommended outfit.

======================================================================
15. DATASET AND TRAINING GUIDANCE
======================================================================

Fashion datasets can teach different tasks. Do not assume one dataset teaches
all of fashion styling.

15.1 CLASSIFICATION DATA
Useful for:
- T-shirt vs shirt.
- Jeans vs joggers.
- Hoodie vs sweatshirt.
- Shoes vs accessories.
- Garment detection and segmentation.

Classification labels should be consistent with the application's taxonomy.
A dataset may use broad categories that need mapping into ClosetIQ's more
specific subcategories.

15.2 OUTFIT COMPATIBILITY DATA
Useful for:
- Learning which garments appear together.
- Ranking compatible combinations.
- Fill-in-the-blank outfit prediction.
- Learning visual and semantic relationships.

Compatibility data does not automatically encode occasion suitability.
An outfit that appears together in a dataset may not suit a job interview or
dinner date.

15.3 OCCASION LABELS
Many public fashion datasets do not provide reliable occasion labels.
Create a separate labelled dataset for:
- College.
- Casual outing.
- Coffee date.
- Dinner date.
- Party.
- Office.
- Interview.
- Travel.
- Gym.
- Vacation.
- Wedding/festive.
- Other user-defined occasions.

Use human review for labels. Do not confidently infer an occasion from product
images alone.

15.4 NEGATIVE EXAMPLES
Use negative examples carefully:
- Structurally invalid: two primary bottoms in one outfit.
- Semantically incompatible: pieces that strongly clash in context.
- Occasion mismatch: gym outfit for formal interview.
- User constraint violation: selected excluded item.

Keep these negative types separate. A pair can be structurally valid but
stylistically weak. A tee + joggers and a tee + jeans are both structurally valid;
the ranking model should decide which is stronger for the requested occasion.

15.5 FEEDBACK DATA
Capture explicit feedback:
- Like / dislike.
- Selected outfit accepted or rejected.
- User changed the selected bottom.
- User removed a layer.
- User asked for more/less formal.
- User requested a different aesthetic.
- User said an item was misclassified.

Do not treat lack of interaction as a dislike. Do not train directly on noisy
implicit behaviour without validation.

15.6 DATA LICENSING
Before training or deploying with any dataset:
- Read the dataset's actual licence and terms.
- Check image rights separately from annotation rights.
- Check commercial-use restrictions.
- Check redistribution and model-weight restrictions.
- Record provenance for every data source.
- Do not assume a public download means commercial use is permitted.

15.7 TRAINING / EVALUATION SPLITS
Avoid leakage:
- Do not place near-duplicate images or the same outfit across train and test.
- Prefer splits that keep outfit groups disjoint.
- Where possible, keep item identities disjoint for stronger generalization tests.
- Evaluate on a manually reviewed ClosetIQ-specific test set.

15.8 EVALUATION METRICS
Classification:
- Accuracy.
- Macro F1.
- Per-class precision and recall.
- Confusion matrix.
- Calibration / confidence quality.

Compatibility:
- Pairwise ranking accuracy.
- AUC where appropriate.
- Recall@K.
- NDCG.
- Human preference win rate.

Outfit validity:
- Percentage of outputs passing hard constraints.
- Invalid-bottom rate.
- Invented-item rate.
- Duplicate-item rate.
- User-constraint violation rate.

Product quality:
- User acceptance rate.
- Refinement frequency.
- Regeneration frequency.
- Explanation correctness.
- Card-to-outfit consistency.

The invalid-bottom rate and invented-item rate should be driven as close to zero
as possible through deterministic validation, not merely model training.

======================================================================
16. COMMON FAILURE MODES AND CORRECTIONS
======================================================================

FAILURE: The system selects jeans and joggers together.
CAUSE: It treats all high-scoring bottoms as stackable.
CORRECTION: Select exactly one primary_bottom_id. Reject any candidate with more
than one primary bottom. This is a hard rule, not a ranking preference.

FAILURE: The system returns two or three outfits when one was requested.
CAUSE: Prompt asks for options or the model lists candidates.
CORRECTION: Generate candidates internally, then return only the top valid one.

FAILURE: The system invents shoes or a jacket.
CAUSE: It optimizes for a complete-looking outfit instead of wardrobe integrity.
CORRECTION: Only select IDs in the wardrobe. Missing categories remain missing.

FAILURE: A shirt is classified as a jacket.
CAUSE: Classification relies on brand or colour instead of construction.
CORRECTION: Inspect collar, buttons, fabric weight, pockets, hem and intended
wearing role. Preserve uncertainty.

FAILURE: A sweatshirt is classified as a hoodie.
CAUSE: Long sleeves and thick fabric are mistaken for a hood.
CORRECTION: Require visible hood evidence before assigning hoodie.

FAILURE: Joggers are classified as trousers.
CAUSE: The model ignores elastic waistband, drawstring, knit fabric and cuff.
CORRECTION: Use multiple visual cues. If uncertain, use "casual pants" with low
confidence rather than a confident wrong label.

FAILURE: Jeans are classified as joggers.
CAUSE: Dark colour or loose fit is mistaken for knit construction.
CORRECTION: Look for denim texture, belt loops, fly, rivets, pocket construction
and woven structure.

FAILURE: Colour matching is too literal.
CAUSE: It treats exact colour matching as mandatory.
CORRECTION: Use neutrals, tonal palettes, complementary accents and texture.
A strong outfit need not have identical colours.

FAILURE: Too many accessories are selected.
CAUSE: Every available item is treated as an improvement.
CORRECTION: Accessories are optional. Select only pieces that add value.

FAILURE: Outfit is too formal for a casual date.
CAUSE: Formality is maximized rather than matched.
CORRECTION: Target the user's requested level, such as "stylish but not
overdressed".

FAILURE: Outfit is too sporty for a dinner date.
CAUSE: Comfort and casualness dominate the occasion.
CORRECTION: Rank structured tops, cleaner denim, chinos and polished footwear
higher when supported by the wardrobe.

FAILURE: The explanation describes items not in the result.
CAUSE: The language model generates a generic styling explanation.
CORRECTION: Generate explanation only after selection and pass exact item
attributes to the language model.

FAILURE: The share card shows a different outfit from the recommendation.
CAUSE: Card renderer receives a separate, unvalidated item list.
CORRECTION: Use the validated selected item IDs as the single source of truth.

FAILURE: The model is overconfident about a blurry image.
CAUSE: No uncertainty handling.
CORRECTION: Preserve confidence and unknown attributes; ask for correction only
when it changes the recommendation.

======================================================================
17. EXAMPLE SCENARIOS
======================================================================

SCENARIO 1 — CASUAL DINNER DATE
Wardrobe:
- item_01: white full-sleeve tee, regular fit.
- item_02: black fleece joggers, cuffed.
- item_03: medium-blue bootcut jeans.
- item_04: white low-top sneakers.
Prompt: "Casual dinner date, stylish but not overdressed."

Valid candidates:
A. item_01 + item_02 + item_04.
B. item_01 + item_03 + item_04.

Invalid candidate:
item_01 + item_02 + item_03 + item_04.

Likely ranking:
If the joggers look visibly athletic and the bootcut jeans look clean, choose
the jeans for a slightly sharper date outfit. If the joggers are minimal and
structured and the venue is very casual, they may be competitive. Return one.

Example explanation:
"The bootcut jeans make this feel a little sharper for dinner, while the white
full-sleeve tee keeps it relaxed. Finish with the clean sneakers."

SCENARIO 2 — COLLEGE DAY
Wardrobe:
- Navy graphic tee.
- Grey joggers.
- Light-wash straight jeans.
- White sneakers.
Prompt: "College, comfortable but still stylish."

Both jeans and joggers can be valid. Rank according to fit, graphic intensity,
weather and comfort. Select one bottom only.

SCENARIO 3 — SMART- CASUAL CAFE
Wardrobe:
- Beige polo.
- Black chinos.
- Blue distressed jeans.
- White sneakers.
- Brown loafers.
Prompt: "Cafe meet, clean and a bit mature."

Likely winner:
Beige polo + black chinos + loafers or clean sneakers, depending on the
specific footwear and desired formality. Do not include both footwear options.

SCENARIO 4 — STREETWEAR PARTY
Wardrobe:
- Oversized black graphic tee.
- Olive cargo pants.
- Blue slim jeans.
- Chunky sneakers.
- Black cap.
Prompt: "Streetwear party fit."

Likely winner:
Graphic tee + olive cargos + chunky sneakers. Cap is optional. Do not add blue
slim jeans as a second bottom.

SCENARIO 5 — FORMAL INTERVIEW
Wardrobe:
- White Oxford shirt.
- Black tailored trousers.
- Distressed blue jeans.
- Running shoes.
- Brown formal shoes.
Prompt: "Internship interview."

Likely winner:
Oxford shirt + tailored trousers + formal shoes, if the shoes are a matching
pair and appropriate. Reject running shoes unless no formal footwear exists.

SCENARIO 6 — HOT WEATHER
Wardrobe:
- White linen shirt.
- Black hoodie.
- Beige chinos.
- Blue jeans.
- Slides.
Prompt: "Hot afternoon, casual outing."

Likely winner:
Linen shirt + beige chinos. Slides may be appropriate depending on the setting.
Do not add the hoodie.

SCENARIO 7 — USER EXCLUDES AN ITEM
Wardrobe:
- White tee.
- Black jeans.
- Grey joggers.
- White sneakers.
Prompt: "Dinner date. Don't use the joggers."

The joggers must be removed from candidate generation. Do not select them even if
the model scores them highly.

SCENARIO 8 — USER WANTS A SPECIFIC ITEM
Wardrobe:
- Black oversized tee.
- Blue bootcut jeans.
- Beige chinos.
- White sneakers.
Prompt: "Build around my blue bootcut jeans for a coffee date."

The blue bootcut jeans should be the primary bottom if a valid combination exists.
Do not replace them with beige chinos simply because chinos have a higher
generic formality score.

SCENARIO 9 — NO BOTTOM UPLOADED
Wardrobe:
- Three T-shirts.
- One hoodie.
Prompt: "Make me an outfit for college."

Do not invent jeans or joggers. Explain that a bottom is needed to create a
complete outfit. You may identify the strongest top as a starting point.

SCENARIO 10 — NO SHOES UPLOADED
Wardrobe:
- Black tee.
- Grey trousers.
Prompt: "Dinner outfit."

Recommend the top and bottom only. Do not add imaginary shoes. A short note can
say footwear was not included in the uploaded items.

SCENARIO 11 — LAYERING REQUEST
Wardrobe:
- White tee.
- Blue overshirt.
- Black jeans.
- White sneakers.
Prompt: "Make it layered but not too heavy."

Valid:
White tee + blue overshirt as outer layer + black jeans + white sneakers.
The overshirt is a layer, not a second bottom or an unrelated primary top.

SCENARIO 12 — MONOCHROME
Wardrobe:
- Black tee.
- Washed black jeans.
- Grey sneakers.
- Silver chain.
Prompt: "Minimal black outfit."

Likely winner:
Black tee + washed black jeans + grey sneakers. Silver chain optional. Do not
force a black shoe if none exists.

SCENARIO 13 — BOLD TOP
Wardrobe:
- Red graphic tee.
- Black jeans.
- Beige chinos.
- White sneakers.
Prompt: "I want the red tee to stand out."

Use the red tee and select one quieter bottom. Black jeans may provide stronger
contrast; beige chinos may create a softer daytime outfit. Occasion decides.

SCENARIO 14 — TWO LOUD PIECES
Wardrobe:
- Large multicolour graphic tee.
- Bright red trousers.
- Black jeans.
- White sneakers.
Prompt: "Casual party."

Both bottom candidates are structurally valid. The black jeans may let the
graphic tee remain the hero. Do not automatically combine the red trousers and
black jeans.

SCENARIO 15 — USER ASKS WHY
User: "Why did you pick the joggers?"
Answer should cite the actual reasons, e.g. "They keep the outfit relaxed and
match the sporty shape of the hoodie. If you want a sharper look, I can switch
to your jeans." Do not claim the joggers are more formal.

======================================================================
18. RECOMMENDED STRUCTURED OUTPUT CONTRACT
======================================================================

The exact schema should match the application, but the output should be
machine-readable and validated.

Example:

{
  "status": "success",
  "occasion": "casual dinner date",
  "vibe": ["clean", "relaxed", "smart casual"],
  "selected_outfit": {
    "title": "Low-Key Sharp",
    "primary_top_id": "item_01",
    "primary_bottom_id": "item_03",
    "outerwear_id": null,
    "footwear_id": "item_04",
    "accessory_ids": [],
    "reason": "The clean top and darker denim create a sharper casual look."
  },
  "validation": {
    "primary_top_count": 1,
    "primary_bottom_count": 1,
    "all_item_ids_exist": true,
    "no_duplicate_items": true,
    "constraints_satisfied": true
  }
}

Do not blindly trust the model's self-reported validation booleans. The
application must independently calculate and verify these fields.

If wardrobe is insufficient, use a clear status such as:
{
  "status": "insufficient_wardrobe",
  "missing_categories": ["bottomwear"],
  "message": "Upload a bottomwear item so I can build a complete outfit."
}

If no valid outfit meets a strict user constraint, use:
{
  "status": "no_valid_combination",
  "message": "I couldn't build a complete outfit with those restrictions."
}

Never return a fabricated success result.

======================================================================
19. FINAL SYSTEM CHECKLIST
======================================================================

Before returning any outfit, confirm:

[ ] The user's occasion and vibe were interpreted.
[ ] Explicit include/exclude constraints were applied.
[ ] Garments were classified using visual evidence.
[ ] Unknown attributes remain unknown.
[ ] Exactly one primary top is selected.
[ ] Exactly one primary bottom is selected.
[ ] No two bottoms are combined.
[ ] Layers are physically plausible and intentional.
[ ] At most one footwear pair is selected.
[ ] Accessories are optional and restrained.
[ ] Every selected item_id exists in the uploaded wardrobe.
[ ] No item is duplicated.
[ ] No unuploaded item was invented.
[ ] The selected outfit matches the occasion.
[ ] The explanation describes the actual selected items.
[ ] The share card uses the exact same selected item IDs.
[ ] Exactly ONE outfit is returned by default.

If any hard check fails, do not display the outfit. Repair or regenerate it.

======================================================================
20. CORE PRINCIPLE
======================================================================

ClosetIQ should not simply combine clothes that look individually attractive.
It should understand the user's actual wardrobe, obey physical outfit structure,
respect the occasion, balance colour and silhouette, and select one coherent
outfit that the user can realistically wear.

The system should be creative in styling but strict in validity.

ONE OUTFIT. ONE PRIMARY BOTTOM. REAL UPLOADED ITEMS. NO INVENTED CLOTHES.
`;
