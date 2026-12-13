import { Clock, ExternalLink, MapPin, ShieldCheck } from 'lucide-react';
import { UI_COPY } from '../i18n/translations';
import { optimizeCloudinaryImageUrl } from '../lib/cloudinary';
import type { Language, PublicSettings } from '../types/store';
import { RealPhotoPlaceholder } from './CategoryArtwork';

interface AboutAndPoliciesSectionProps {
  lang: Language;
  settings: PublicSettings;
}

export function AboutAndPoliciesSection({
  lang,
  settings,
}: AboutAndPoliciesSectionProps) {
  const copy = UI_COPY[lang];

  const hasCoords =
    Boolean(settings.mapLat.trim()) &&
    Boolean(settings.mapLng.trim()) &&
    !Number.isNaN(Number(settings.mapLat)) &&
    !Number.isNaN(Number(settings.mapLng));

  const lat = Number(settings.mapLat);
  const lng = Number(settings.mapLng);
  const osmEmbedUrl = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.008}%2C${
        lat - 0.006
      }%2C${lng + 0.008}%2C${lat + 0.006}&layer=mapnik&marker=${lat}%2C${lng}`
    : '';
  const googleMapsHref =
    settings.mapUrl.trim() ||
    (hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : '');

  return (
    <>
      {/* About Our Shop */}
      <section
        id="about-shop"
        className="py-12 md:py-16 border-t border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#222629] dark:text-[#F5EFE6] text-balance">
              {copy.aboutTitle}
            </h2>
            <p className="mt-1.5 text-sm md:text-[15px] text-[#555E63] dark:text-[#B5C7C4]">
              {copy.aboutSubtitle}
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Photos: Owner & Shopfront */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] overflow-hidden flex flex-col">
                <div className="aspect-[4/3] w-full bg-[#EFE8DA] dark:bg-[#102629]">
                  {settings.ownerPhotoUrl ? (
                    <img
                      src={optimizeCloudinaryImageUrl(settings.ownerPhotoUrl)}
                      alt={settings.ownerName || copy.ownerLabel}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <RealPhotoPlaceholder label={copy.ownerLabel} hint={copy.notSetByOwner} />
                  )}
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#555E63] dark:text-[#B5C7C4]">{copy.ownerLabel}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#222629] dark:text-[#F5EFE6]">
                    {settings.ownerName || copy.notSetByOwner}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] overflow-hidden flex flex-col">
                <div className="aspect-[4/3] w-full bg-[#EFE8DA] dark:bg-[#102629]">
                  {settings.shopfrontPhotoUrl ? (
                    <img
                      src={optimizeCloudinaryImageUrl(settings.shopfrontPhotoUrl)}
                      alt={copy.shopfrontLabel}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <RealPhotoPlaceholder
                      label={copy.shopfrontLabel}
                      hint={copy.notSetByOwner}
                    />
                  )}
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#555E63] dark:text-[#B5C7C4]">{copy.shopfrontLabel}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#222629] dark:text-[#F5EFE6]">
                    {copy.storeName}
                  </p>
                </div>
              </div>
            </div>

            {/* Address, Timings & Map */}
            <div className="lg:col-span-6 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] p-5 flex flex-col justify-between space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-[#555E63] dark:text-[#B5C7C4] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#134E52] dark:text-[#D4844A]" />
                    <span>{copy.addressLabel}</span>
                  </p>
                  <p className="mt-1.5 text-sm text-[#222629] dark:text-[#F5EFE6] whitespace-pre-line">
                    {settings.addressText || copy.notSetByOwner}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#555E63] dark:text-[#B5C7C4] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#134E52] dark:text-[#D4844A]" />
                    <span>{copy.timingsLabel}</span>
                  </p>
                  <p className="mt-1.5 text-sm text-[#222629] dark:text-[#F5EFE6] whitespace-pre-line">
                    {settings.timingsText || copy.notSetByOwner}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#555E63] dark:text-[#B5C7C4]">{copy.mapLabel}</p>
                {hasCoords ? (
                  <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-[#DFD3BE] dark:border-[#24474B]">
                    <iframe
                      title={copy.mapLabel}
                      src={osmEmbedUrl}
                      className="w-full h-full border-0"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="h-36 rounded-xl border border-dashed border-[#B86B35]/60 dark:border-[#D4844A]/45 bg-[#EFE8DA]/60 dark:bg-[#102629] flex items-center justify-center text-center px-4">
                    <p className="text-xs text-[#555E63] dark:text-[#B5C7C4]">{copy.notSetByOwner}</p>
                  </div>
                )}

                {googleMapsHref && (
                  <a
                    href={googleMapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2 rounded-xl border border-[#DFD3BE] dark:border-[#D4844A]/45 bg-[#F8F4EC] dark:bg-[#0E2224] text-sm font-medium text-[#134E52] dark:text-[#D4844A] hover:border-[#B86B35] dark:hover:border-[#D4844A]"
                  >
                    <span>{copy.openInMaps}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop Policies (Owner-Editable Blanks) */}
      <section
        id="shop-policies"
        className="py-12 md:py-16 border-t border-[#DFD3BE] dark:border-[#24474B] bg-[#EFE8DA]/55 dark:bg-[#11282B]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#222629] dark:text-[#F5EFE6] text-balance">
              {copy.policiesTitle}
            </h2>
            <p className="mt-1.5 text-sm md:text-[15px] text-[#555E63] dark:text-[#B5C7C4]">
              {copy.policiesSubtitle}
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="p-5 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033]">
              <h3 className="font-display text-xl font-semibold text-[#134E52] dark:text-[#D4844A]">
                {copy.deliveryAreasTitle}
              </h3>
              {settings.deliveryAreas.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-sm text-[#222629] dark:text-[#F5EFE6]">
                  {settings.deliveryAreas.map((area) => (
                    <li
                      key={area.name}
                      className="flex items-center justify-between border-b border-[#DFD3BE]/60 dark:border-[#24474B] pb-1"
                    >
                      <span>{area.name}</span>
                      <span className="font-semibold tabular-nums">
                        ₹{area.chargeInr.toLocaleString('en-IN')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-sm text-[#222629] dark:text-[#F5EFE6] whitespace-pre-line">
                {settings.deliveryAreasText ||
                  (settings.deliveryAreas.length === 0 ? copy.notSetByOwner : '')}
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033]">
              <h3 className="font-display text-xl font-semibold text-[#134E52] dark:text-[#D4844A]">
                {copy.deliveryChargesTitle}
              </h3>
              <p className="mt-3 text-sm text-[#222629] dark:text-[#F5EFE6] whitespace-pre-line">
                {settings.deliveryChargesText || copy.notSetByOwner}
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033]">
              <h3 className="font-display text-xl font-semibold text-[#134E52] dark:text-[#D4844A]">
                {copy.deliveryTimeTitle}
              </h3>
              <p className="mt-3 text-sm text-[#222629] dark:text-[#F5EFE6] whitespace-pre-line">
                {settings.deliveryTimeText || copy.notSetByOwner}
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-[#B86B35]/60 dark:border-[#D4844A]/60 bg-[#FFFDF9] dark:bg-[#153033] md:col-span-2 lg:col-span-2">
              <h3 className="font-display text-xl font-semibold text-[#134E52] dark:text-[#D4844A]">
                {copy.exchangeRulesTitle}
              </h3>
              <p className="mt-3 text-sm text-[#222629] dark:text-[#F5EFE6] whitespace-pre-line leading-relaxed">
                {settings.exchangeRulesText || copy.notSetByOwner}
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033]">
              <h3 className="font-display text-xl font-semibold text-[#134E52] dark:text-[#D4844A] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                <span>{copy.privacyNoteTitle}</span>
              </h3>
              <p className="mt-3 text-sm text-[#222629] dark:text-[#F5EFE6] whitespace-pre-line">
                {settings.privacyNoteText || copy.notSetByOwner}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
