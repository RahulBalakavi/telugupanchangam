import { useCallback, useEffect, useState, type ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import type { GalleryImage } from "@/lib/festival-content";

const AUTOPLAY_MS = 5000;

interface FestivalGalleryHeroProps {
  images: GalleryImage[];
  /** Title block drawn over every slide (badge, name, date). */
  overlay: ReactNode;
}

/**
 * Hero carousel for festival pages: each slide shows the whole image over a
 * blurred copy of itself, with a caption and credit, auto-advancing until the
 * visitor interacts.
 */
export function FestivalGalleryHero({ images, overlay }: FestivalGalleryHeroProps) {
  const { language, t } = useLanguage();
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);

  const onSelect = useCallback(() => {
    if (emblaApi) setSelected(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("pointerDown", () => setPaused(true));
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi || paused) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;
    const id = window.setInterval(() => emblaApi.scrollNext(), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [emblaApi, paused]);

  const go = (fn: "scrollPrev" | "scrollNext") => {
    setPaused(true);
    emblaApi?.[fn]();
  };

  const current = images[selected];

  return (
    <section
      className="relative overflow-hidden rounded-[20px] border bg-black"
      style={{ borderColor: "hsl(var(--cel-line) / 0.5)" }}
      aria-roledescription="carousel"
      aria-label={t("భైరవ చిత్రాలు", "Images of Bhairava")}
      data-testid="festival-gallery-hero"
    >
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {images.map((img, i) => (
            <div
              key={img.src}
              className="relative min-w-0 flex-[0_0_100%] h-80 md:h-[28rem]"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${images.length}`}
            >
              <img
                src={img.src}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-60"
                loading={i === 0 ? "eager" : "lazy"}
              />
              <img
                src={img.src}
                alt={language === "telugu" ? img.captionTe : img.captionEn}
                className="relative h-full w-full object-contain"
                loading={i === 0 ? "eager" : "lazy"}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

      <div className="absolute top-3 right-3 max-w-[70%] rounded-full bg-black/45 px-3 py-1 text-right text-xs text-white/90 backdrop-blur">
        {language === "telugu" ? current?.captionTe : current?.captionEn}
      </div>

      <button
        type="button"
        onClick={() => go("scrollPrev")}
        className="absolute left-3 top-[35%] -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60"
        aria-label={t("మునుపటి చిత్రం", "Previous image")}
        data-testid="button-gallery-prev"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => go("scrollNext")}
        className="absolute right-3 top-[35%] -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60"
        aria-label={t("తదుపరి చిత్రం", "Next image")}
        data-testid="button-gallery-next"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="pointer-events-none absolute bottom-0 left-0 right-0 p-6 md:p-9">
        {overlay}
        <div className="pointer-events-auto mt-4 flex items-center justify-between gap-4">
          <div className="flex gap-1.5">
            {images.map((img, i) => (
              <button
                key={img.src}
                type="button"
                onClick={() => {
                  setPaused(true);
                  emblaApi?.scrollTo(i);
                }}
                className={`h-1.5 rounded-full transition-all ${i === selected ? "w-6 bg-white" : "w-1.5 bg-white/50"}`}
                aria-label={`${t("చిత్రం", "Image")} ${i + 1}`}
                aria-current={i === selected}
              />
            ))}
          </div>
          {current && (
            <a
              href={current.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate text-[11px] text-white/60 hover:text-white/90"
            >
              {current.credit} · {current.license}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
