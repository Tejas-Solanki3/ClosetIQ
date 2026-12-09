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
  const [occasion, setOccasion] = useState<string>("");
  const [outfits, setOutfits] = useState<OutfitLook[]>([]);
  const [customTitle, setCustomTitle] = useState<string>("");
  const [cardRatio, setCardRatio] = useState<"9:16" | "4:5">("9:16");
  const [refineText, setRefineText] = useState<string>("");
  const [activeRefine, setActiveRefine] = useState<string>("");
  const [isStyling, setIsStyling] = useState<boolean>(false);
  const [guardrailMsg, setGuardrailMsg] = useState<string>("");
  const [outfitCheckImg, setOutfitCheckImg] = useState<string>("");
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [toast, setToast] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const outfitCheckUploadRef = useRef<HTMLInputElement>(null);
  const outfitCheckCameraRef = useRef<HTMLInputElement>(null);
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
    if (closet.length < 2) {
      setOutfits([]);
    }
  }, [closet.length]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const compressImage = (dataUrl: string, maxDim = 512): Promise<string> =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = async (e) => {
        const result = e.target?.result;
        if (typeof result !== "string") return;
        const compressed = await compressImage(result, 512);
        const newItem: ClothingItem = {
          id: `u-${Math.random().toString(36).slice(2, 9)}`,
          name: file.name.replace(/\.[^.]+$/, ""),
          category: guessCategory(file.name),
          formality: 2,
          img: compressed,
        };
        setCloset((prev) => [newItem, ...prev]);
      };
      reader.readAsDataURL(file);
    });
    showToast("Added items to your closet");
  };

  const handleOutfitCheckFile = (files: FileList | null) => {
    if (!files || !files[0]) return;
    const file = files[0];
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (typeof e.target?.result === "string") {
        setOutfitCheckImg(e.target.result);
        showToast("Outfit check photo added to card");
      }
    };
    reader.readAsDataURL(file);
  };

  const removeItem = (id: string) => {
    setCloset((prev) => prev.filter((item) => item.id !== id));
  };

  const handleGenerate = async (overrideRefine?: string) => {
    if (closet.length < 2) {
      showToast("Upload at least 2 items or click Load Sample (8)");
      return;
    }
    setIsStyling(true);
    setGuardrailMsg("");
    const refineToUse = typeof overrideRefine === "string" ? overrideRefine : activeRefine;

    const previousOutfit = outfits[0]
      ? {
          title: outfits[0].title,
          items: outfits[0].pieces.map((p) => ({
            id: p.item.id,
            category: p.label,
            name: p.item.name,
          })),
        }
      : null;

    try {
      const res = await fetch("/api/stylist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          closet: closet.map(({ id, name, img }) => ({ id, name, img })),
          occasion: occasion.trim() || "Casual outing",
          refineNote: refineToUse,
          previousOutfit,
        }),
      });
      const data = await res.json();

      if (data.refused || data.insufficient || data.error) {
        setGuardrailMsg(data.message || data.error);
        showToast(data.refused ? "Fashion-only guardrail" : "Check wardrobe items");
        setIsStyling(false);
        return;
      }

      const rawItems: Array<{ id: string; label: string }> = Array.isArray(data.items)
        ? data.items
        : [];
      const selectedPieces = rawItems
        .map((entry) => {
          const found = closet.find((c) => c.id === entry.id);
          if (!found) return null;
          return {
            label: (entry.label as ClothingCategory) || found.category,
            item: found,
          };
        })
        .filter(Boolean) as Array<{ label: ClothingCategory; item: ClothingItem }>;

      if (selectedPieces.length >= 2) {
        const aiOutfit: OutfitLook = {
          id: 1,
          title: data.title || "Curated Fit",
          score: 0,
          occasion: occasion.trim() || "Casual outing",
          pieces: selectedPieces,
          explanation: data.explanation || "",
          tags: ["Curated"],
        };
        setOutfits([aiOutfit]);
        setCustomTitle("");
        document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
        showToast("Outfit generated");
        setIsStyling(false);
        return;
      }
    } catch {
      setGuardrailMsg("Could not reach the stylist service. Please try again.");
    }

    setIsStyling(false);
  };

  const handleRefine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refineText.trim()) return;
    const note = refineText.trim();
    setActiveRefine(note);
    handleGenerate(note);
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

    const cardH = cardRatio === "9:16" ? 1920 : 1350;
    canvas.width = 1080;
    canvas.height = cardH;

    // Neo-brutalist card background
    ctx.fillStyle = "#F6F3EC";
    ctx.fillRect(0, 0, 1080, cardH);

    // Hard offset shadow (rounded)
    ctx.fillStyle = "#141413";
    ctx.beginPath();
    ctx.roundRect(58, 58, 980, cardH - 100, 40);
    ctx.fill();

    // Main white neo-brutalist card (rounded)
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(42, 42, 980, cardH - 100, 40);
    ctx.fill();
    ctx.strokeStyle = "#141413";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Header
    ctx.fillStyle = "#141413";
    ctx.font = "900 30px sans-serif";
    ctx.fillText("CLOSETIQ // LOOKBOOK", 84, 112);

    // Dynamic-width mustard highlight pill
    const occasionText = `for "${outfit.occasion}"`;
    ctx.font = "italic 26px Georgia, serif";
    const textW = Math.min(ctx.measureText(occasionText).width + 36, 720);
    ctx.fillStyle = "#F2C94C";
    ctx.beginPath();
    ctx.roundRect(84, 136, textW, 46, 14);
    ctx.fill();
    ctx.strokeStyle = "#141413";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#141413";
    ctx.fillText(occasionText, 102, 168);

    const displayTitle = (customTitle.trim() || outfit.title).toUpperCase();
    ctx.fillStyle = "#141413";
    ctx.font = "900 54px sans-serif";
    ctx.fillText(displayTitle, 84, 248);

    if (outfitCheckImg) {
      // Showcase the user's Outfit Check photo
      ctx.fillStyle = "#141413";
      ctx.beginPath();
      ctx.roundRect(96, 298, 896, 860, 28);
      ctx.fill();

      ctx.fillStyle = "#F6F3EC";
      ctx.beginPath();
      ctx.roundRect(84, 286, 896, 860, 28);
      ctx.fill();
      ctx.strokeStyle = "#141413";
      ctx.lineWidth = 5;
      ctx.stroke();

      try {
        const checkImg = await loadImage(outfitCheckImg);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(104, 306, 856, 780, 20);
        ctx.clip();
        ctx.drawImage(checkImg, 104, 306, 856, 780);
        ctx.restore();
      } catch {
        // Ignore
      }

      ctx.fillStyle = "#141413";
      ctx.font = "800 22px sans-serif";
      ctx.fillText("OUTFIT CHECK", 104, 1124);
    } else {
      // Draw actual clothing item images in rounded neo-brutalist boxes
      const piecesToDraw = outfit.pieces.slice(0, 4);
      for (let idx = 0; idx < piecesToDraw.length; idx++) {
        const p = piecesToDraw[idx];
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = 84 + col * 460;
        const y = 290 + row * 340;
        const w = 436;
        const h = 310;

        // Hard shadow
        ctx.fillStyle = "#141413";
        ctx.beginPath();
        ctx.roundRect(x + 8, y + 8, w, h, 24);
        ctx.fill();

        // Card box
        ctx.fillStyle = "#F6F3EC";
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 24);
        ctx.fill();
        ctx.strokeStyle = "#141413";
        ctx.lineWidth = 4;
        ctx.stroke();

        try {
          const pieceImg = await loadImage(p.item.img);
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x + 16, y + 16, w - 32, 232, 16);
          ctx.clip();
          ctx.drawImage(pieceImg, x + 16, y + 16, w - 32, 232);
          ctx.restore();
        } catch {
          // Ignore if image fails
        }

        ctx.fillStyle = "#FF4D2E";
        ctx.font = "800 20px sans-serif";
        ctx.fillText(p.label.toUpperCase(), x + 20, y + 284);
      }
    }

    try {
      const [camImg, catImg] = await Promise.all([
        loadImage("/stickers/camera-star.png"),
        loadImage("/stickers/halftone-cat.png"),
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

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ClosetIQ-Look-0${outfit.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Downloaded Look 0${outfit.id} card`);
    }, "image/png");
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
          src="/stickers/halftone-cat.png"
          alt="Loading cat"
          className="w-32 h-32 object-contain sticker-shadow mb-4 animate-bounce"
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

      {/* Glassmorphism Navbar (scrolls upward with page) */}
      <div className="pt-5 px-4 w-full max-w-2xl mx-auto z-30">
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
      <section className="max-w-6xl mx-auto w-full px-6 pt-12 pb-10 md:pt-16 md:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 relative z-10">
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
              accessories. Describe your occasion and get a{" "}
              <span className="font-semibold underline decoration-[#FF4D2E] decoration-2 underline-offset-4">
                curated outfit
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
                  document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
                  showToast("Loaded sample closet — click Generate Best Outfit!");
                }}
                className="bg-white/80 backdrop-blur-md border-2 border-[#141413] text-[#141413] font-semibold px-6 py-3 rounded-full text-sm hover:bg-[#F2C94C] transition-colors cursor-pointer"
              >
                Try Sample Closet
              </button>
            </div>

            {/* Mobile-visible playful sticker strip */}
            <div className="flex lg:hidden items-center gap-3 mt-8 overflow-x-auto pb-2">
              <img
                src="/stickers/camera-star.png"
                alt="Camera sticker"
                className="w-16 h-16 object-contain sticker-shadow -rotate-3 shrink-0"
              />
              <img
                src="/stickers/subway-cat.png"
                alt="Subway cat sticker"
                className="w-16 h-16 object-contain sticker-shadow rotate-3 shrink-0"
              />
              <img
                src="/stickers/nerd-cat.png"
                alt="Nerd cat sticker"
                className="w-16 h-16 object-contain sticker-shadow -rotate-2 shrink-0"
              />
              <img
                src="/stickers/halftone-cat.png"
                alt="Halftone cat sticker"
                className="w-16 h-16 object-contain sticker-shadow rotate-2 shrink-0"
              />
              <img
                src="/stickers/shy-cat.png"
                alt="Shy cat sticker"
                className="w-16 h-16 object-contain sticker-shadow -rotate-3 shrink-0"
              />
              <img
                src="/stickers/blue-flower.png"
                alt="Blue flower sticker"
                className="w-16 h-16 object-contain sticker-shadow rotate-3 shrink-0"
              />
              <img
                src="/stickers/diet-coke.png"
                alt="Diet Coke sticker"
                className="w-16 h-16 object-contain sticker-shadow -rotate-2 shrink-0"
              />
            </div>
          </div>

          {/* Right: Properly aligned sticker grid */}
          <div className="hidden lg:grid lg:col-span-5 grid-cols-2 gap-6 items-center justify-items-center">
            <img
              src="/stickers/blue-flower.png"
              alt="Blue flower sticker"
              className="w-32 h-32 object-contain sticker-shadow -rotate-6 pointer-events-none select-none"
            />
            <img
              src="/stickers/camera-star.png"
              alt="Zine camera sticker"
              className="w-40 h-40 object-contain sticker-shadow rotate-6 animate-float-sticker pointer-events-none select-none"
            />
            <img
              src="/stickers/subway-cat.png"
              alt="Subway cat sticker"
              className="w-36 h-36 object-contain sticker-shadow -rotate-3 pointer-events-none select-none"
            />
            <img
              src="/stickers/diet-coke.png"
              alt="Diet Coke sticker"
              className="w-28 h-28 object-contain sticker-shadow rotate-6 pointer-events-none select-none"
            />
            <img
              src="/stickers/shy-cat.png"
              alt="Shy cat sticker"
              className="w-28 h-28 object-contain sticker-shadow -rotate-6 col-span-2 pointer-events-none select-none"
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
              src="/stickers/silly-cat.png"
              alt="Silly cat sticker"
              className="w-16 sm:w-20 sticker-shadow absolute -top-5 -right-2 sm:-right-4 -rotate-6 pointer-events-none select-none z-10"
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
                      alt="Clothing item"
                      className="w-full aspect-square object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Remove item"
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#141413] text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Occasion Input + Thinking Monkey sticker (visible on mobile & desktop) */}
          <div className="lg:col-span-5 bg-white border-2 border-[#141413] rounded-3xl p-6 shadow-[6px_6px_0px_#141413] flex flex-col justify-between gap-6 relative mt-4 lg:mt-0">
            <img
              src="/stickers/thinking-monkey.png"
              alt="Thinking sticker"
              className="w-16 sm:w-20 sticker-shadow absolute -top-5 -right-2 sm:-right-4 rotate-6 pointer-events-none select-none"
            />
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#FF4D2E]">
                02 // Occasion Brief
              </span>
              <h3 className="font-[family-name:var(--font-display)] text-3xl uppercase mt-1 mb-4">
                Where Are You Heading?
              </h3>

              <label
                htmlFor="occasion-input"
                className="block text-xs font-bold uppercase tracking-wider text-[#52514E] mb-2"
              >
                Write your own occasion or vibe (appears on downloaded card)
              </label>
              <input
                id="occasion-input"
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="Type your own occasion, e.g. First date at a jazz bar..."
                className="w-full bg-[#F6F3EC] border-2 border-[#141413] rounded-2xl px-4 py-3.5 text-sm font-medium outline-none focus:border-[#FF4D2E]"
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
              disabled={isStyling}
              onClick={() => handleGenerate()}
              className="w-full bg-[#FF4D2E] text-white border-2 border-[#141413] font-[family-name:var(--font-display)] text-xl uppercase tracking-wider py-4 rounded-2xl hover:bg-[#e64022] transition-colors cursor-pointer shadow-[4px_4px_0px_#141413] disabled:opacity-60"
            >
              {isStyling ? "Generating outfit..." : "Generate Best Outfit →"}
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
            onClick={() => handleGenerate("Give me a different outfit combination")}
            className="bg-white border-2 border-[#141413] text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-full hover:bg-[#F2C94C] transition-colors cursor-pointer"
          >
            Explore Alternatives ↻
          </button>
        </div>

        {/* AI Stylist Refine Bar */}
        <form
          onSubmit={handleRefine}
          className="flex flex-wrap items-center gap-3 bg-white border-2 border-[#141413] rounded-2xl p-3 mb-6 shadow-[4px_4px_0px_#141413]"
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
            disabled={isStyling}
            className="bg-[#141413] text-[#F6F3EC] font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-xl hover:bg-[#2a2a28] transition-colors cursor-pointer disabled:opacity-60"
          >
            {isStyling ? "Refining..." : "Refine Outfits"}
          </button>
        </form>

        {guardrailMsg && (
          <div className="bg-[#FCE7F3] border-2 border-[#141413] text-[#141413] rounded-2xl px-5 py-3.5 mb-6 text-sm font-semibold">
            {guardrailMsg}
          </div>
        )}

        {/* 3 Outfit Cards */}
        {outfits.length === 0 ? (
          <div className="bg-white border-2 border-[#141413] rounded-3xl p-10 text-center shadow-[6px_6px_0px_#141413]">
            <p className="font-[family-name:var(--font-display)] text-2xl uppercase mb-2">
              No Outfits Yet
            </p>
            <p className="text-sm text-[#52514E]">
              Upload at least 2 clothing items above or click{" "}
              <span className="font-bold text-[#141413]">Try Sample Closet</span> to generate your best outfit.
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
                    <div className="flex items-center gap-1.5">
                      {(["9:16", "4:5"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setCardRatio(r)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full border border-[#141413] cursor-pointer ${
                            cardRatio === r ? "bg-[#F2C94C]" : "bg-white"
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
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
                          alt={piece.label}
                          className="w-full aspect-square object-cover rounded-xl"
                        />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF4D2E]">
                          {piece.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {activeRefine && outfit.explanation && (
                    <p className="text-xs sm:text-sm text-[#141413] bg-[#F6F3EC] border-2 border-[#141413] rounded-xl p-3 mt-4 leading-relaxed font-medium">
                      {outfit.explanation}
                    </p>
                  )}

                  {/* Outfit Check Photo: Upload OR Take Photo */}
                  <div className="mt-4 pt-4 border-t-2 border-[#141413]/10">
                    <input
                      ref={outfitCheckUploadRef}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => handleOutfitCheckFile(e.target.files)}
                    />
                    <input
                      ref={outfitCheckCameraRef}
                      type="file"
                      accept="image/*"
                      capture="user"
                      hidden
                      onChange={(e) => handleOutfitCheckFile(e.target.files)}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => outfitCheckUploadRef.current?.click()}
                          className="text-xs font-bold uppercase tracking-wider bg-[#F2C94C] border-2 border-[#141413] px-3.5 py-2 rounded-xl hover:bg-[#f7d872] transition-colors cursor-pointer"
                        >
                          Upload Outfit Check
                        </button>
                        <button
                          type="button"
                          onClick={() => outfitCheckCameraRef.current?.click()}
                          className="text-xs font-bold uppercase tracking-wider bg-white border-2 border-[#141413] px-3.5 py-2 rounded-xl hover:bg-[#F6F3EC] transition-colors cursor-pointer"
                        >
                          Take Photo
                        </button>
                      </div>
                      {outfitCheckImg && (
                        <img
                          src={outfitCheckImg}
                          alt="Outfit check"
                          className="w-12 h-12 object-cover rounded-lg border-2 border-[#141413]"
                        />
                      )}
                    </div>
                  </div>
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

      <canvas ref={canvasRef} width={1080} height={1920} className="hidden" />

      <footer className="mt-auto border-t-2 border-[#141413] bg-white/80 backdrop-blur-md py-6 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <span className="font-semibold text-[#141413]">
            Made by <span className="font-[family-name:var(--font-display)] tracking-wide uppercase">Tejas Solanki</span>
          </span>
          <div className="flex items-center gap-4">
            <a
              href="https://www.linkedin.com/in/tejas-solanki2006/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold uppercase tracking-wider bg-[#F2C94C] border-2 border-[#141413] px-4 py-2 rounded-full hover:bg-[#f7d872] transition-colors"
            >
              LinkedIn
            </a>
            <a
              href="https://www.instagram.com/_tejas.3/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold uppercase tracking-wider bg-white border-2 border-[#141413] px-4 py-2 rounded-full hover:bg-[#FCE7F3] transition-colors"
            >
              Instagram
            </a>
          </div>
        </div>
      </footer>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-white/85 backdrop-blur-md text-[#141413] border-2 border-[#141413] font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-full shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
