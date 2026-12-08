"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ClothingCategory,
  ClothingItem,
  OutfitLook,
  SAMPLE_CLOSET,
  generateOutfitCombinations,
  guessCategory,
} from "@/lib/stylist";

const OCCASION_PRESETS = [
  "College day, smart casual",
  "Evening date at a rooftop café",
  "Late night party, bold street style",
  "Weekend coffee & gallery walk",
];

function SpikyStar({
  className = "",
  color = "#FF4D2E",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill={color}
      aria-hidden="true"
    >
      <polygon points="50,2 61,32 94,18 74,47 98,68 65,67 74,98 48,74 22,96 32,65 2,62 28,44 8,16 39,31" />
    </svg>
  );
}

export default function HomePage() {
  const [loadPct, setLoadPct] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [closet, setCloset] = useState<ClothingItem[]>([]);
  const [occasion, setOccasion] = useState<string>("College day, smart casual");
  const [outfits, setOutfits] = useState<OutfitLook[]>([]);
  const [customTitle, setCustomTitle] = useState<string>("Editorial Effortless");
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [refineText, setRefineText] = useState<string>("");
  const [activeRefine, setActiveRefine] = useState<string>("");
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [toast, setToast] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let pct = 0;
    const interval = setInterval(() => {
      pct += 12;
      if (pct >= 100) {
        setLoadPct(100);
        clearInterval(interval);
        setTimeout(() => setIsLoaded(true), 220);
      } else {
        setLoadPct(pct);
      }
    }, 80);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (closet.length >= 2) {
      const generated = generateOutfitCombinations(closet, occasion, shuffleSeed, activeRefine);
      setOutfits(generated.slice(0, 1));
    } else {
      setOutfits([]);
    }
  }, [closet, occasion, shuffleSeed, activeRefine]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result;
        if (typeof result !== "string") return;
        const newItem: ClothingItem = {
          id: `u-${Math.random().toString(36).slice(2, 9)}`,
          name: file.name.replace(/\.[^.]+$/, ""),
          category: guessCategory(file.name),
          formality: 2,
          img: result,
        };
        setCloset((prev) => [newItem, ...prev]);
      };
      reader.readAsDataURL(file);
    });
    showToast("Added items to your closet");
  };

  const updateCategory = (id: string, category: ClothingCategory) => {
    setCloset((prev) =>
      prev.map((item) => (item.id === id ? { ...item, category } : item))
    );
  };

  const removeItem = (id: string) => {
    setCloset((prev) => prev.filter((item) => item.id !== id));
  };

  const handleGenerate = () => {
    if (closet.length < 2) {
      showToast("Upload at least 2 items or click Load Sample (8)");
      return;
    }
    setShuffleSeed((s) => s + 1);
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
    showToast("Generated your best outfit");
  };

  const handleRefine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refineText.trim()) return;
    setActiveRefine(refineText.trim());
    setShuffleSeed((s) => s + 1);
    showToast(`Refined outfits: "${refineText.trim()}"`);
  };

  const loadImage = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  const downloadOutfitCard = async (outfit: OutfitLook) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#F6F3EC";
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = "#141413";
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, 996, 1266);

    ctx.fillStyle = "#141413";
    ctx.font = "900 30px sans-serif";
    ctx.fillText("CLOSETIQ // ZINE LOOKBOOK", 88, 120);

    ctx.fillStyle = "#F2C94C";
    ctx.fillRect(88, 148, 520, 46);
    ctx.fillStyle = "#141413";
    ctx.font = "italic 28px Georgia, serif";
    ctx.fillText(`for "${outfit.occasion}"`, 104, 180);

    const displayTitle = (customTitle.trim() || outfit.title).toUpperCase();
    ctx.fillStyle = "#141413";
    ctx.font = "900 58px sans-serif";
    ctx.fillText(displayTitle, 88, 265);

    outfit.pieces.forEach((p, idx) => {
      const y = 325 + idx * 170;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(88, y, 904, 140);
      ctx.strokeStyle = "#141413";
      ctx.lineWidth = 3;
      ctx.strokeRect(88, y, 904, 140);

      ctx.fillStyle = "#FF4D2E";
      ctx.font = "800 20px sans-serif";
      ctx.fillText(p.label.toUpperCase(), 120, y + 52);

      ctx.fillStyle = "#141413";
      ctx.font = "700 34px sans-serif";
      ctx.fillText(p.item.name, 120, y + 104);
    });

    ctx.fillStyle = "#141413";
    ctx.font = "500 24px sans-serif";
    ctx.fillText(outfit.explanation.slice(0, 70) + "...", 88, 1140);

    try {
      const [camImg, catImg] = await Promise.all([
        loadImage("/stickers/camera-star.jpg"),
        loadImage("/stickers/halftone-cat.jpg"),
      ]);
      ctx.save();
      ctx.translate(895, 165);
      ctx.rotate(0.12);
      ctx.drawImage(camImg, -95, -95, 190, 190);
      ctx.restore();

      ctx.save();
      ctx.translate(905, 1180);
      ctx.rotate(-0.1);
      ctx.drawImage(catImg, -85, -85, 170, 170);
      ctx.restore();
    } catch {
      // Fallback if sticker images fail to load
    }

    const link = document.createElement("a");
    link.download = `ClosetIQ-Look-0${outfit.id}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast(`Downloaded Look 0${outfit.id} card`);
  };

  const shareOutfit = (outfit: OutfitLook) => {
    const summary = `ClosetIQ Look 0${outfit.id} (${outfit.title}) for ${outfit.occasion}: ${outfit.pieces
      .map((p) => `${p.label}: ${p.item.name}`)
      .join(" • ")}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary);
      showToast("Outfit summary copied to clipboard");
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden">
      {/* Bright Pastel/Cream Zine Preloader with halftone-cat.jpg */}
      <div
        className={`fixed inset-0 z-50 bg-[#F6F3EC] text-[#141413] flex flex-col items-center justify-center transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] ${
          isLoaded ? "-translate-y-full pointer-events-none" : "translate-y-0"
        }`}
        style={{
          backgroundImage:
            "radial-gradient(circle at 25% 25%, rgba(242, 201, 76, 0.35), transparent 45%), radial-gradient(circle at 75% 75%, rgba(255, 77, 46, 0.2), transparent 45%)",
        }}
      >
        <img
          src="/stickers/halftone-cat.jpg"
          alt="Loading cat"
          className="w-32 h-32 object-contain rounded-3xl border-4 border-white sticker-shadow mb-4 animate-bounce"
        />
        <div className="flex items-center gap-3 mb-2">
          <SpikyStar className="w-7 h-7 animate-spin-slow" color="#FF4D2E" />
          <span className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl tracking-wide">
            CLOSETIQ
          </span>
        </div>
        <div className="font-[family-name:var(--font-serif)] italic text-2xl text-[#141413]">
          {loadPct}% curating your drip
        </div>
      </div>

      {/* Glassmorphism Floating Navbar */}
      <div className="fixed top-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl">
        <nav className="bg-white/55 backdrop-blur-2xl text-[#141413] border border-white/75 rounded-full px-3.5 py-2 flex items-center justify-between shadow-[0_8px_32px_rgba(20,20,19,0.08)]">
          <a href="#" className="flex items-center gap-2 pl-2">
            <span className="font-[family-name:var(--font-display)] text-lg tracking-wider">
              CLOSETIQ
            </span>
          </a>

          <div className="hidden sm:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-[#141413]/75">
            <a href="#studio" className="hover:text-[#FF4D2E] transition-colors">
              Wardrobe
            </a>
            <a href="#results" className="hover:text-[#FF4D2E] transition-colors">
              Lookbook
            </a>
          </div>

          <a
            href="#studio"
            className="bg-[#F2C94C] border border-[#141413] text-[#141413] font-bold text-xs uppercase tracking-wider px-4 py-2 rounded-full hover:bg-[#f7d872] transition-colors"
          >
            Style Now
          </a>
        </nav>
      </div>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto w-full px-6 pt-28 pb-10 md:pt-36 md:pb-16 relative">
        <img
          src="/stickers/camera-star.jpg"
          alt="Zine camera sticker"
          className="hidden lg:block w-44 rounded-2xl border-4 border-white sticker-shadow absolute top-20 right-4 rotate-6 animate-float-sticker pointer-events-none select-none"
        />
        <img
          src="/stickers/subway-cat.jpg"
          alt="Subway cat sticker"
          className="hidden lg:block w-36 rounded-2xl border-4 border-white sticker-shadow absolute bottom-4 right-52 -rotate-6 pointer-events-none select-none"
        />
        <img
          src="/stickers/nerd-cat.jpg"
          alt="Nerd cat sticker"
          className="hidden lg:block w-32 rounded-2xl border-4 border-white sticker-shadow absolute top-24 right-56 -rotate-3 pointer-events-none select-none"
        />
        <img
          src="/stickers/halftone-cat.jpg"
          alt="Halftone cat sticker"
          className="hidden lg:block w-32 rounded-2xl border-4 border-white sticker-shadow absolute top-64 right-16 rotate-3 pointer-events-none select-none"
        />
        <img
          src="/stickers/fashion-btn.png"
          alt="Fashion button sticker"
          className="hidden lg:block w-36 sticker-shadow absolute bottom-12 right-6 -rotate-3 pointer-events-none select-none"
        />

        <div className="max-w-3xl relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/75 backdrop-blur-md border border-[#141413] text-[#141413] px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6">
            <span>No Account • Instant AI Stylist</span>
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-5xl sm:text-7xl md:text-8xl leading-[0.92] tracking-tight uppercase text-[#141413]">
            WEAR WHAT YOU{" "}
            <span className="inline-block bg-[#F2C94C] px-3 py-0.5 -rotate-1 border-2 border-[#141413]">
              ALREADY OWN
            </span>{" "}
            <span className="font-[family-name:var(--font-serif)] italic lowercase font-normal text-[#FF4D2E]">
              better.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#3F3E3B] max-w-xl mt-6 leading-relaxed">
            Drop photos of your T-shirts, shirts, jeans, trousers, shoes &amp;
            accessories. Describe your occasion and get{" "}
            <span className="font-semibold underline decoration-[#FF4D2E] decoration-2 underline-offset-4">
              3 curated outfit combinations
            </span>{" "}
            with styling notes.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-8">
            <a
              href="#studio"
              className="bg-[#141413] text-[#F6F3EC] font-semibold px-6 py-3.5 rounded-full text-sm hover:bg-[#2a2a28] transition-colors"
            >
              Upload Your Clothes →
            </a>
            <button
              type="button"
              onClick={() => {
                setCloset(SAMPLE_CLOSET);
                setShuffleSeed((s) => s + 1);
                document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
                showToast("Loaded sample closet & generated 3 outfits");
              }}
              className="bg-white/80 backdrop-blur-md border-2 border-[#141413] text-[#141413] font-semibold px-6 py-3 rounded-full text-sm hover:bg-[#F2C94C] transition-colors cursor-pointer"
            >
              Try Sample Closet
            </button>
          </div>

          {/* Mobile-visible playful sticker strip */}
          <div className="flex lg:hidden items-center gap-3 mt-8 overflow-x-auto pb-2">
            <img
              src="/stickers/camera-star.jpg"
              alt="Camera sticker"
              className="w-16 h-16 object-cover rounded-xl border-2 border-white sticker-shadow -rotate-3 shrink-0"
            />
            <img
              src="/stickers/subway-cat.jpg"
              alt="Subway cat sticker"
              className="w-16 h-16 object-cover rounded-xl border-2 border-white sticker-shadow rotate-3 shrink-0"
            />
            <img
              src="/stickers/nerd-cat.jpg"
              alt="Nerd cat sticker"
              className="w-16 h-16 object-cover rounded-xl border-2 border-white sticker-shadow -rotate-2 shrink-0"
            />
            <img
              src="/stickers/halftone-cat.jpg"
              alt="Halftone cat sticker"
              className="w-16 h-16 object-cover rounded-xl border-2 border-white sticker-shadow rotate-2 shrink-0"
            />
          </div>
        </div>
      </section>

      {/* Playful Zine Marquee Strip (Seamless Loop, No Stars) */}
      <div className="w-full bg-[#F2C94C] border-y-2 border-[#141413] py-2.5 overflow-hidden">
        <div className="animate-marquee whitespace-nowrap font-[family-name:var(--font-display)] text-sm sm:text-base tracking-widest uppercase text-[#141413]">
          <div className="flex shrink-0 items-center">
            <span className="mx-6">UPLOAD YOUR CLOSET</span>
            <span>•</span>
            <span className="mx-6">PICK YOUR OCCASION</span>
            <span>•</span>
            <span className="mx-6">GET YOUR CURATED FIT</span>
            <span>•</span>
            <span className="mx-6">DOWNLOAD &amp; SHARE</span>
            <span>•</span>
          </div>
          <div className="flex shrink-0 items-center" aria-hidden="true">
            <span className="mx-6">UPLOAD YOUR CLOSET</span>
            <span>•</span>
            <span className="mx-6">PICK YOUR OCCASION</span>
            <span>•</span>
            <span className="mx-6">GET YOUR CURATED FIT</span>
            <span>•</span>
            <span className="mx-6">DOWNLOAD &amp; SHARE</span>
            <span>•</span>
          </div>
        </div>
      </div>

      {/* Studio Section */}
      <section id="studio" className="max-w-6xl mx-auto w-full px-6 py-10 relative">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#FF4D2E]">
              01 // Digital Wardrobe
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl uppercase tracking-tight mt-1">
              Build Your Closet
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setCloset(SAMPLE_CLOSET);
                showToast("Sample closet loaded (8 items)");
              }}
              className="text-xs font-bold uppercase tracking-wider bg-[#F2C94C] border-2 border-[#141413] px-4 py-2 rounded-full hover:bg-[#f7d872] transition-colors cursor-pointer"
            >
              Load Sample (8)
            </button>
            <button
              type="button"
              onClick={() => {
                setCloset([]);
                showToast("Closet cleared");
              }}
              className="text-xs font-bold uppercase tracking-wider border-2 border-[#141413] bg-white px-4 py-2 rounded-full hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Upload & Closet Grid */}
          <div className="lg:col-span-7 bg-white border-2 border-[#141413] rounded-3xl p-6 shadow-[6px_6px_0px_#141413] relative">
            <img
              src="/stickers/silly-cat.jpg"
              alt="Silly cat sticker"
              className="w-16 sm:w-20 rounded-xl border-2 border-[#141413] sticker-shadow absolute -top-5 -right-2 sm:-right-4 -rotate-6 pointer-events-none select-none z-10 bg-white"
            />
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-7 text-center cursor-pointer transition-colors ${
                isDragging
                  ? "border-[#FF4D2E] bg-[#FF4D2E]/10"
                  : "border-[#141413]/30 hover:border-[#141413] bg-[#F6F3EC]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => handleFiles(e.target.files)}
              />
              <p className="font-[family-name:var(--font-display)] text-2xl uppercase tracking-wide">
                Drop clothing photos or click to browse
              </p>
              <p className="text-xs text-[#52514E] mt-1">
                T-shirts, shirts, jeans, trousers, shoes &amp; accessories
              </p>
            </div>

            <div className="flex items-center justify-between mt-4 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#52514E]">
                {closet.length} {closet.length === 1 ? "item" : "items"} in closet
              </span>
            </div>

            {closet.length === 0 ? (
              <div className="bg-[#F6F3EC] border-2 border-dashed border-[#141413]/20 rounded-2xl p-8 text-center text-sm text-[#52514E]">
                Your closet is empty. Upload your clothes above or click{" "}
                <span className="font-bold text-[#141413]">Load Sample (8)</span> to test!
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[400px] overflow-y-auto pr-1">
                {closet.map((item) => (
                  <div
                    key={item.id}
                    className="group relative bg-[#F6F3EC] border-2 border-[#141413] rounded-2xl overflow-hidden flex flex-col"
                  >
                    <img
                      src={item.img}
                      alt={item.name}
                      className="w-full aspect-square object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#141413] text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      ✕
                    </button>
                    <div className="p-2 flex flex-col gap-1.5 bg-white border-t-2 border-[#141413]">
                      <span className="text-xs font-semibold truncate" title={item.name}>
                        {item.name}
                      </span>
                      <select
                        value={item.category}
                        onChange={(e) =>
                          updateCategory(item.id, e.target.value as ClothingCategory)
                        }
                        className="w-full bg-[#F6F3EC] border border-[#141413]/30 rounded-lg px-2 py-1 text-[11px] font-medium outline-none"
                      >
                        <option value="Top">Top</option>
                        <option value="Bottom">Bottom</option>
                        <option value="Shoes">Shoes</option>
                        <option value="Accessory">Accessory</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Occasion Input + Thinking Monkey sticker (visible on mobile & desktop) */}
          <div className="lg:col-span-5 bg-white border-2 border-[#141413] rounded-3xl p-6 shadow-[6px_6px_0px_#141413] flex flex-col justify-between gap-6 relative mt-4 lg:mt-0">
            <img
              src="/stickers/thinking-monkey.jpg"
              alt="Thinking sticker"
              className="w-16 sm:w-20 rounded-xl border-2 border-[#141413] sticker-shadow absolute -top-5 -right-2 sm:-right-4 rotate-6 pointer-events-none select-none"
            />
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#FF4D2E]">
                02 // Occasion Brief
              </span>
              <h3 className="font-[family-name:var(--font-display)] text-3xl uppercase mt-1 mb-4">
                Where Are You Heading?
              </h3>

              <input
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="e.g. College day, rooftop date, party..."
                className="w-full bg-[#F6F3EC] border-2 border-[#141413] rounded-2xl px-4 py-3.5 text-sm font-medium outline-none"
              />

              <div className="flex flex-wrap gap-2 mt-4">
                {OCCASION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setOccasion(preset)}
                    className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border-2 border-[#141413] transition-colors cursor-pointer ${
                      occasion === preset
                        ? "bg-[#F2C94C] text-[#141413]"
                        : "bg-white text-[#141413] hover:bg-[#F6F3EC]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              className="w-full bg-[#FF4D2E] text-white border-2 border-[#141413] font-[family-name:var(--font-display)] text-xl uppercase tracking-wider py-4 rounded-2xl hover:bg-[#e64022] transition-colors cursor-pointer shadow-[4px_4px_0px_#141413]"
            >
              Generate Best Outfit →
            </button>
          </div>
        </div>
      </section>

      {/* Results Section */}
      <section id="results" className="max-w-6xl mx-auto w-full px-6 py-12 pb-24 relative">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#FF4D2E]">
              03 // Curated Lookbook
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl uppercase tracking-tight mt-1">
              Your Curated Outfit
            </h2>
            <p className="text-sm text-[#52514E] mt-1">
              Styled for <span className="font-semibold text-[#141413]">&ldquo;{occasion}&rdquo;</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShuffleSeed((s) => s + 1);
              showToast("Generated alternative combinations");
            }}
            className="bg-white border-2 border-[#141413] text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-full hover:bg-[#F2C94C] transition-colors cursor-pointer"
          >
            Explore Alternatives ↻
          </button>
        </div>

        {/* AI Stylist Refine Bar */}
        <form
          onSubmit={handleRefine}
          className="flex flex-wrap items-center gap-3 bg-white border-2 border-[#141413] rounded-2xl p-3 mb-8 shadow-[4px_4px_0px_#141413]"
        >
          <input
            type="text"
            value={refineText}
            onChange={(e) => setRefineText(e.target.value)}
            placeholder="Refine with AI Stylist (e.g. 'Make it more formal', 'Swap to sneakers', 'More minimal')"
            className="flex-1 min-w-[220px] bg-transparent px-3 py-1.5 text-sm outline-none placeholder:text-zinc-500"
          />
          <button
            type="submit"
            className="bg-[#141413] text-[#F6F3EC] font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-xl hover:bg-[#2a2a28] transition-colors cursor-pointer"
          >
            Refine Outfits
          </button>
        </form>

        {/* 3 Outfit Cards */}
        {outfits.length === 0 ? (
          <div className="bg-white border-2 border-[#141413] rounded-3xl p-10 text-center shadow-[6px_6px_0px_#141413]">
            <p className="font-[family-name:var(--font-display)] text-2xl uppercase mb-2">
              No Outfits Yet
            </p>
            <p className="text-sm text-[#52514E]">
              Upload at least 2 clothing items above or click{" "}
              <span className="font-bold text-[#141413]">Try Sample Closet</span> to generate your 3 best outfits.
            </p>
          </div>
        ) : (
          <div className="max-w-lg mx-auto">
            {outfits.map((outfit) => (
              <article
                key={outfit.id}
                className="bg-white border-2 border-[#141413] rounded-3xl p-5 flex flex-col justify-between gap-5 shadow-[6px_6px_0px_#141413]"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 bg-[#F2C94C] border border-[#141413] text-[#141413] text-xs font-bold uppercase px-3 py-1 rounded-full">
                      Look 0{outfit.id}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#141413]">
                      {outfit.score}% Match
                    </span>
                  </div>

                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Write your card heading..."
                    aria-label="Outfit card heading"
                    className="w-full font-[family-name:var(--font-display)] text-2xl uppercase tracking-tight mb-4 bg-[#F6F3EC] border-2 border-[#141413] rounded-xl px-3 py-2 outline-none focus:border-[#FF4D2E]"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    {outfit.pieces.map((piece) => (
                      <div
                        key={`${outfit.id}-${piece.label}`}
                        className="bg-[#F6F3EC] border border-[#141413] rounded-2xl p-2 flex flex-col gap-1.5"
                      >
                        <img
                          src={piece.item.img}
                          alt={piece.item.name}
                          className="w-full aspect-square object-cover rounded-xl"
                        />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF4D2E]">
                          {piece.label}
                        </span>
                        <span className="text-xs font-semibold truncate">
                          {piece.item.name}
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs sm:text-sm text-[#52514E] leading-relaxed mt-4">
                    {outfit.explanation}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 pt-3 border-t-2 border-[#141413]/10">
                  <button
                    type="button"
                    onClick={() => downloadOutfitCard(outfit)}
                    className="flex-1 bg-[#141413] text-[#F6F3EC] font-bold text-xs uppercase tracking-wider py-2.5 rounded-xl hover:bg-[#2a2a28] transition-colors cursor-pointer"
                  >
                    Download Card
                  </button>
                  <button
                    type="button"
                    onClick={() => shareOutfit(outfit)}
                    className="flex-1 bg-white border-2 border-[#141413] text-[#141413] font-bold text-xs uppercase tracking-wider py-2.5 rounded-xl hover:bg-[#F2C94C] transition-colors cursor-pointer"
                  >
                    Share
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <canvas ref={canvasRef} width={1080} height={1350} className="hidden" />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-white/85 backdrop-blur-md text-[#141413] border-2 border-[#141413] font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-full shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
