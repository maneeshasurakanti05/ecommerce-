import { useState } from 'react';
import { UI_COPY } from '../i18n/translations';
import type { Language } from '../types/store';

export type FabricFilter =
  | 'All'
  | 'pattu'
  | 'banaras'
  | 'cotton'
  | 'chiffon'
  | 'festive'
  | 'office'
  | 'silk'
  | 'handloom'
  | 'wedding';

export type CircularBadgeKey =
  | 'pattu'
  | 'banaras'
  | 'cotton'
  | 'chiffon'
  | 'festive'
  | 'office';

interface FabricOccasionBadgesProps {
  lang: Language;
  activeFilter: FabricFilter;
  onSelectFilter: (filter: CircularBadgeKey) => void;
}

const FABRIC_TEXTURES: Record<
  CircularBadgeKey,
  { src: string; alt: string; fallbackBg: string }
> = {
  pattu: {
    src: '/src/assets/images/fabric_pattu_silk_1797164753428.jpg',
    alt: 'Woven Kanchipuram pattu silk with antique zari border',
    fallbackBg: 'bg-[#134E52]',
  },
  banaras: {
    src: '/src/assets/images/fabric_banaras_brocade_1797164754135.jpg',
    alt: 'Rich Banarasi brocade silk weave with floral zari jaal',
    fallbackBg: 'bg-[#B86B35]',
  },
  cotton: {
    src: '/src/assets/images/fabric_handloom_cotton_1797164754367.jpg',
    alt: 'Natural ivory handloom cotton fabric with woven zari border',
    fallbackBg: 'bg-[#EFE8DA]',
  },
  chiffon: {
    src: '/src/assets/images/fabric_chiffon_folds_1797164755338.jpg',
    alt: 'Flowing sheer chiffon saree folds with delicate edging',
    fallbackBg: 'bg-[#2A8C92]',
  },
  festive: {
    src: '/src/assets/images/fabric_festive_zari_1797164756663.jpg',
    alt: 'Festive silk with ornate antique zari embroidery',
    fallbackBg: 'bg-[#0E3C3F]',
  },
  office: {
    src: '/src/assets/images/fabric_office_weave_1797164755520.jpg',
    alt: 'Breathable handloom cotton-silk dobby pinstripe weave',
    fallbackBg: 'bg-[#1A6356]',
  },
};

export function FabricOccasionBadges({
  lang,
  activeFilter,
  onSelectFilter,
}: FabricOccasionBadgesProps) {
  const copy = UI_COPY[lang];
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const items: { key: CircularBadgeKey; label: string }[] = [
    { key: 'pattu', label: copy.fabricPattu },
    { key: 'banaras', label: copy.fabricBanaras },
    { key: 'cotton', label: copy.fabricCotton },
    { key: 'chiffon', label: copy.fabricChiffon },
    { key: 'festive', label: copy.fabricFestive },
    { key: 'office', label: copy.fabricOfficeWear },
  ];

  return (
    <section
      aria-label={copy.shopByFabricTitle}
      className="py-5 sm:py-8 bg-[#F8F4EC] dark:bg-[#0E2224] border-b border-[#DFD3BE] dark:border-[#24474B]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
            {copy.shopByFabricTitle}
          </h2>
        </div>

        <div className="flex items-start gap-4 sm:gap-6 overflow-x-auto no-scrollbar snap-x py-1 md:grid md:grid-cols-6">
          {items.map((item) => {
            const active = activeFilter === item.key;
            const texture = FABRIC_TEXTURES[item.key];
            const isBroken = Boolean(brokenImages[item.key]);

            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectFilter(item.key)}
                className="group snap-start shrink-0 flex flex-col items-center gap-2 text-center focus:outline-none min-w-[74px]"
              >
                <span
                  className={`w-[68px] h-[68px] sm:w-[82px] sm:h-[82px] rounded-full overflow-hidden p-0.5 bg-[#FFFDF9] dark:bg-[#153033] transition-all duration-300 motion-reduce:transition-none ${
                    active
                      ? 'ring-2 ring-[#134E52] dark:ring-[#2A8C92] ring-offset-2 ring-offset-[#F8F4EC] dark:ring-offset-[#0E2224] border border-[#B86B35] dark:border-[#D4844A] shadow-md'
                      : 'border border-[#B86B35]/85 dark:border-[#D4844A]/80 group-hover:border-[#B86B35] dark:group-hover:border-[#D4844A] shadow-sm'
                  }`}
                >
                  <span
                    className={`block w-full h-full rounded-full overflow-hidden ${texture.fallbackBg}`}
                  >
                    {!isBroken && (
                      <img
                        src={texture.src}
                        alt={texture.alt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [item.key]: true,
                          }))
                        }
                        className="w-full h-full object-cover object-center transition-transform duration-500 ease-out sm:group-hover:scale-110 motion-reduce:transition-none motion-reduce:transform-none"
                      />
                    )}
                  </span>
                </span>
                <span
                  className={`text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'text-[#134E52] dark:text-[#2A8C92]'
                      : 'text-[#222629] dark:text-[#F5EFE6] group-hover:text-[#134E52] dark:group-hover:text-[#D4844A]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
