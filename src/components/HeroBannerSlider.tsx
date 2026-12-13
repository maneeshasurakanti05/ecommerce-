import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { UI_COPY } from '../i18n/translations';
import type { Language, ProductCategory } from '../types/store';

interface HeroSlide {
  id: string;
  category: ProductCategory;
  imageUrl: string;
  tag: string;
  title: string;
  subtitle: string;
  alt: string;
}

interface HeroBannerSliderProps {
  lang: Language;
  onShopCategory: (category: ProductCategory) => void;
}

export function HeroBannerSlider({
  lang,
  onShopCategory,
}: HeroBannerSliderProps) {
  const copy = UI_COPY[lang];
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [brokenSlides, setBrokenSlides] = useState<Record<string, boolean>>({});
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const slides: HeroSlide[] = [
    {
      id: 'festive-sarees',
      category: 'Sarees',
      imageUrl: '/src/assets/images/hero_festive_sarees_1797146114647.jpg',
      tag: copy.heroSlideTag1,
      title: copy.heroSlideTitle1,
      subtitle: copy.heroSlideSubtitle1,
      alt: 'Folded temple maroon and antique gold Kanchipuram pattu silk sarees on a teakwood table',
    },
    {
      id: 'chudidar-sets',
      category: 'Chudidar Sets',
      imageUrl: '/src/assets/images/hero_chudidar_sets_1797146113690.jpg',
      tag: copy.heroSlideTag2,
      title: copy.heroSlideTitle2,
      subtitle: copy.heroSlideSubtitle2,
      alt: 'Unstitched Indian chudidar 3-piece dress materials with embroidered yokes and woven dupattas',
    },
    {
      id: 'daily-kurtis',
      category: 'Tops',
      imageUrl: '/src/assets/images/hero_daily_kurtis_1797146115321.jpg',
      tag: copy.heroSlideTag3,
      title: copy.heroSlideTitle3,
      subtitle: copy.heroSlideSubtitle3,
      alt: 'Handloom cotton and ikat daily wear kurtis hanging on a brass rack in natural sunlight',
    },
  ];

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (paused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused, prefersReducedMotion, slides.length]);

  const currentSlide = slides[activeIndex] ?? slides[0];

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={copy.storeName}
      className="relative overflow-hidden bg-[#0E2224] dark:bg-[#0E2224] border-b border-[#B86B35]/45 dark:border-[#D4844A]/50"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="relative min-h-[280px] sm:min-h-[380px] md:min-h-[450px] flex items-end sm:items-center">
        {/* Stacked Cross-Fade Slide Backgrounds */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#0E3C3F] via-[#134E52] to-[#0E2224]"
          aria-hidden="true"
        >
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            const isBroken = Boolean(brokenSlides[slide.id]);
            if (isBroken) return null;
            return (
              <img
                key={slide.id}
                src={slide.imageUrl}
                alt={slide.alt}
                referrerPolicy="no-referrer"
                onError={() =>
                  setBrokenSlides((prev) => ({ ...prev, [slide.id]: true }))
                }
                className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            );
          })}

          {/* Measured Deep Peacock Night Scrim for AA/AAA Typography Contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E2224]/95 via-[#0E2224]/70 to-[#0E2224]/30 sm:bg-gradient-to-r sm:from-[#0E2224]/92 sm:via-[#0E2224]/65 sm:to-[#0E2224]/20" />
        </div>

        {/* Content Overlay */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-12 sm:py-14">
          <div className="max-w-xl space-y-2.5 sm:space-y-4">
            <p className="text-[11px] sm:text-xs font-semibold tracking-wider text-[#F1D2B4] dark:text-[#D4844A] uppercase">
              {currentSlide.tag}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-semibold text-[#FFFDF9] dark:text-[#F5EFE6] leading-[1.12] text-balance drop-shadow-sm">
              {currentSlide.title}
            </h1>
            <p className="text-xs sm:text-base text-[#EFE8DA] dark:text-[#DFD3BE] max-w-lg leading-relaxed line-clamp-2 sm:line-clamp-none">
              {currentSlide.subtitle}
            </p>

            <div className="pt-1 sm:pt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onShopCategory(currentSlide.category)}
                className="min-h-[44px] sm:min-h-[48px] px-5 sm:px-7 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] border border-[#B86B35]/75 dark:border-[#D4844A]/75 text-[#FFFDF9] text-xs sm:text-sm font-semibold inline-flex items-center justify-center active:scale-[0.98] transition-all shadow-md whitespace-nowrap"
              >
                {copy.heroShopNow}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Prev / Next Controls */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#0E2224]/65 border border-[#B86B35]/60 dark:border-[#D4844A]/60 text-[#FFFDF9] items-center justify-center hover:bg-[#134E52] dark:hover:bg-[#2A8C92] transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#0E2224]/65 border border-[#B86B35]/60 dark:border-[#D4844A]/60 text-[#FFFDF9] items-center justify-center hover:bg-[#134E52] dark:hover:bg-[#2A8C92] transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Manual Slide Dots */}
        <div
          className="absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1"
          role="tablist"
          aria-label="Hero Banner Slides"
        >
          {slides.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${slide.tag}`}
                onClick={() => setActiveIndex(idx)}
                className="min-h-[44px] min-w-[28px] flex items-center justify-center px-1 focus:outline-none"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-300 motion-reduce:transition-none ${
                    active
                      ? 'w-7 bg-[#F1D2B4] dark:bg-[#D4844A]'
                      : 'w-2 bg-[#FFFDF9]/55 hover:bg-[#FFFDF9]/85'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
