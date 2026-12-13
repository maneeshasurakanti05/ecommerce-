import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Ruler,
  Sparkles,
  X,
} from 'lucide-react';
import type { Language } from '../types/store';

export type SizeGuideTab = 'sarees' | 'blouses' | 'chudidars' | 'tops';

interface SizeGuideModalProps {
  open: boolean;
  initialTab?: SizeGuideTab;
  lang: Language;
  whatsappNumber?: string;
  onClose: () => void;
}

interface BlouseRow {
  sizeCode: string;
  label: string;
  bust: number;
  underBust: number;
  shoulder: number;
  armhole: number;
  length: number;
}

const BLOUSE_ROWS: BlouseRow[] = [
  { sizeCode: '30', label: 'XS', bust: 30, underBust: 25, shoulder: 13.0, armhole: 14.5, length: 13.5 },
  { sizeCode: '32', label: 'S', bust: 32, underBust: 27, shoulder: 13.5, armhole: 15.0, length: 14.0 },
  { sizeCode: '34', label: 'S / M', bust: 34, underBust: 29, shoulder: 14.0, armhole: 15.5, length: 14.0 },
  { sizeCode: '36', label: 'M', bust: 36, underBust: 31, shoulder: 14.5, armhole: 16.5, length: 14.5 },
  { sizeCode: '38', label: 'L', bust: 38, underBust: 33, shoulder: 15.0, armhole: 17.5, length: 15.0 },
  { sizeCode: '40', label: 'XL', bust: 40, underBust: 35, shoulder: 15.5, armhole: 18.5, length: 15.5 },
  { sizeCode: '42', label: 'XXL', bust: 42, underBust: 37, shoulder: 16.0, armhole: 19.5, length: 15.5 },
  { sizeCode: '44', label: '3XL', bust: 44, underBust: 39, shoulder: 16.5, armhole: 20.5, length: 16.0 },
];

interface ApparelRow {
  size: string;
  indianNum: string;
  bust: number;
  waist: number;
  hip: number;
  shoulder: number;
  kurtiLength: number;
  shortTopLength: number;
  chudidarBottomLength: number;
}

const APPAREL_ROWS: ApparelRow[] = [
  { size: 'XS', indianNum: '34', bust: 34, waist: 28, hip: 36, shoulder: 13.5, kurtiLength: 41, shortTopLength: 26, chudidarBottomLength: 44 },
  { size: 'S', indianNum: '36', bust: 36, waist: 30, hip: 38, shoulder: 14.0, kurtiLength: 42, shortTopLength: 26.5, chudidarBottomLength: 45 },
  { size: 'M', indianNum: '38', bust: 38, waist: 32, hip: 40, shoulder: 14.5, kurtiLength: 42.5, shortTopLength: 27, chudidarBottomLength: 45 },
  { size: 'L', indianNum: '40', bust: 40, waist: 34, hip: 42, shoulder: 15.0, kurtiLength: 43, shortTopLength: 27.5, chudidarBottomLength: 46 },
  { size: 'XL', indianNum: '42', bust: 42, waist: 36, hip: 44, shoulder: 15.5, kurtiLength: 43.5, shortTopLength: 28, chudidarBottomLength: 46 },
  { size: 'XXL', indianNum: '44', bust: 44, waist: 38, hip: 46, shoulder: 16.0, kurtiLength: 44, shortTopLength: 28.5, chudidarBottomLength: 47 },
  { size: '3XL', indianNum: '46', bust: 46, waist: 40, hip: 48, shoulder: 16.5, kurtiLength: 44, shortTopLength: 29, chudidarBottomLength: 48 },
];

type HeightBand = 'petite' | 'medium' | 'tall';

export function SizeGuideModal({
  open,
  initialTab = 'sarees',
  lang,
  whatsappNumber = '',
  onClose,
}: SizeGuideModalProps) {
  const isTe = lang === 'te';
  const [activeTab, setActiveTab] = useState<SizeGuideTab>(initialTab);
  const [heightBand, setHeightBand] = useState<HeightBand>('medium');
  const [wearingHeels, setWearingHeels] = useState(false);
  const [selectedBust, setSelectedBust] = useState<number>(36);
  const [selectedFitMode, setSelectedFitMode] = useState<'regular' | 'relaxed'>('regular');
  const [measureHelpOpen, setMeasureHelpOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const matchedBlouse = useMemo(() => {
    const effective = selectedFitMode === 'relaxed' ? selectedBust + 2 : selectedBust;
    return (
      BLOUSE_ROWS.find((row) => row.bust >= effective) ||
      BLOUSE_ROWS[BLOUSE_ROWS.length - 1]
    );
  }, [selectedBust, selectedFitMode]);

  const matchedApparel = useMemo(() => {
    const effective = selectedFitMode === 'relaxed' ? selectedBust + 2 : selectedBust;
    return (
      APPAREL_ROWS.find((row) => row.bust >= effective) ||
      APPAREL_ROWS[APPAREL_ROWS.length - 1]
    );
  }, [selectedBust, selectedFitMode]);

  if (!open) return null;

  const tabs: { key: SizeGuideTab; label: string }[] = [
    { key: 'sarees', label: isTe ? 'చీరలు' : 'Sarees' },
    { key: 'blouses', label: isTe ? 'బ్లౌజులు' : 'Blouses' },
    { key: 'chudidars', label: isTe ? 'చుడీదార్లు' : 'Chudidars' },
    { key: 'tops', label: isTe ? 'టాప్స్ & కుర్తీలు' : 'Ready Tops' },
  ];

  const petticoatRange =
    heightBand === 'petite'
      ? wearingHeels
        ? '38" – 39"'
        : '36" – 37"'
      : heightBand === 'medium'
        ? wearingHeels
          ? '40" – 41"'
          : '38" – 39"'
        : wearingHeels
          ? '42" – 43"'
          : '40" – 41"';

  const drapeTuckTip =
    heightBand === 'petite'
      ? isTe
        ? 'నడుము వద్ద 4"–5" లోపలికి మడిచి కట్టండి (5–6 ప్లీట్స్).'
        : 'Tuck 4"–5" cleanly at the waist; 5–6 neat front pleats sit gracefully.'
      : heightBand === 'medium'
        ? isTe
          ? 'సరైన 45" వెడల్పు చీరతో 2"–3" మడత సరిపోతుంది (6–7 ప్లీట్స్).'
          : 'Standard 45" saree width tucks 2"–3" cleanly; 6–7 front pleats.'
        : isTe
          ? 'మీడియం లేదా టో టచ్ డ్రేప్ కోసం 1"–1.5" మాత్రమే మడిచి కట్టండి.'
          : 'Light 1"–1.5" waist tuck keeps the fall grazing floor length cleanly.';

  const cleanWa = whatsappNumber.replace(/\D/g, '');
  const waHref = cleanWa
    ? `https://wa.me/${cleanWa.length === 10 ? `91${cleanWa}` : cleanWa}?text=${encodeURIComponent(
        'Namaste! Can you confirm exact measurements in inches for an outfit at Chandhamama Sarees & Dresses?',
      )}`
    : null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-[#0E2224]/60 dark:bg-[#071314]/80 backdrop-blur-[2px] p-0 md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isTe ? 'భారతీయ సంప్రదాయ సైజు గైడ్' : 'Indian Traditional Size Guide'}
    >
      <div
        className="w-full md:max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] rounded-t-3xl md:rounded-2xl border border-[#DFD3BE] dark:border-[#D4844A]/45 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0">
          <div className="md:hidden w-10 h-1.5 bg-[#DFD3BE] dark:bg-[#24474B] rounded-full mx-auto mt-3 mb-1" />
          <div className="px-4 sm:px-6 py-3.5 border-b border-[#DFD3BE] dark:border-[#24474B] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#EFE8DA] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#D4844A]/45 text-[#134E52] dark:text-[#D4844A] flex items-center justify-center shrink-0">
                <Ruler className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#134E52] dark:text-[#D4844A] leading-tight truncate">
                  {isTe
                    ? 'భారతీయ సంప్రదాయ సైజు గైడ్'
                    : 'Indian Traditional Size Guide'}
                </h2>
                <p className="text-[11px] sm:text-xs text-[#555E63] dark:text-[#B5C7C4] truncate">
                  {isTe
                    ? 'అన్ని కొలతలు అంగుళాలలో (Inches) ఇవ్వబడ్డాయి'
                    : 'All garment & fabric measurements shown in inches (in)'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#222629] dark:text-[#F5EFE6] hover:bg-[#EFE8DA] dark:hover:bg-[#0E2224] transition-colors shrink-0"
              aria-label="Close Size Guide"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 4 Category Tabs */}
          <div className="px-4 sm:px-6 py-2.5 bg-[#F8F4EC] dark:bg-[#0E2224] border-b border-[#DFD3BE] dark:border-[#24474B] overflow-x-auto no-scrollbar">
            <div
              className="inline-flex items-center gap-1.5"
              role="tablist"
              aria-label="Outfit size categories"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.key)}
                    className={`min-h-[40px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9] border border-[#134E52] dark:border-[#D4844A]/50'
                        : 'bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#B5C7C4] border border-[#DFD3BE] dark:border-[#24474B] hover:border-[#B86B35] dark:hover:border-[#D4844A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5">
          {/* TAB 1: SAREES */}
          {activeTab === 'sarees' && (
            <div className="space-y-5">
              {/* Interactive Drape & Petticoat Calculator */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-[#134E52] dark:text-[#D4844A] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#B86B35] dark:text-[#D4844A] shrink-0" />
                    <span>
                      {isTe
                        ? 'మీ ఎత్తు ఆధారంగా పెట్టికోట్ & డ్రేప్ సూచన'
                        : 'Interactive Saree Drape & Petticoat Finder'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setWearingHeels((v) => !v)}
                    aria-pressed={wearingHeels}
                    className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      wearingHeels
                        ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9] border-[#134E52] dark:border-[#D4844A]/50'
                        : 'bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] border-[#DFD3BE] dark:border-[#24474B]'
                    }`}
                  >
                    {wearingHeels && <Check className="w-3.5 h-3.5" />}
                    <span>
                      {isTe ? 'హీల్స్ (+2 అంగుళాలు)' : 'Wearing Heels (+2")'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {
                        key: 'petite',
                        label: isTe ? '5\'1" లోపు' : 'Under 5\'1"',
                        sub: '< 61"',
                      },
                      {
                        key: 'medium',
                        label: '5\'1" – 5\'5"',
                        sub: '61" – 65"',
                      },
                      {
                        key: 'tall',
                        label: isTe ? '5\'6" పైగా' : '5\'6" & Above',
                        sub: '66"+',
                      },
                    ] as const
                  ).map((item) => {
                    const active = heightBand === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setHeightBand(item.key)}
                        className={`min-h-[48px] p-2.5 rounded-xl border text-center transition-colors ${
                          active
                            ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9] border-[#134E52] dark:border-[#D4844A]/50'
                            : 'bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] border-[#DFD3BE] dark:border-[#24474B] hover:border-[#B86B35] dark:hover:border-[#D4844A]'
                        }`}
                      >
                        <span className="block text-xs sm:text-sm font-semibold tabular-nums">
                          {item.label}
                        </span>
                        <span
                          className={`block text-[11px] tabular-nums ${
                            active
                              ? 'text-[#F1D2B4]'
                              : 'text-[#555E63] dark:text-[#B5C7C4]'
                          }`}
                        >
                          {item.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#DFD3BE] dark:border-[#24474B] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe
                        ? 'సిఫార్సు చేయబడిన పెట్టికోట్ పొడవు:'
                        : 'Recommended Petticoat Length:'}
                    </span>
                    <p className="mt-0.5 text-base font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                      {petticoatRange}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe ? 'డ్రేపింగ్ చిట్కా:' : 'Drape & Tuck Note:'}
                    </span>
                    <p className="mt-0.5 font-medium text-[#222629] dark:text-[#F5EFE6] leading-snug">
                      {drapeTuckTip}
                    </p>
                  </div>
                </div>
              </div>

              {/* Standard Saree Dimensions Table */}
              <div className="overflow-x-auto rounded-2xl border border-[#DFD3BE] dark:border-[#24474B]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#EFE8DA] dark:bg-[#0E2224] text-[#222629] dark:text-[#D4844A] border-b border-[#DFD3BE] dark:border-[#24474B]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">
                        {isTe ? 'చీర రకం' : 'Saree Cut / Component'}
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'పొడవు (అంగుళాలు)' : 'Length (Inches)'}
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'వెడల్పు (అంగుళాలు)' : 'Width / Height (in)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFD3BE] dark:divide-[#24474B] tabular-nums">
                    <tr>
                      <td className="py-3 px-4 font-medium">
                        {isTe
                          ? 'స్టాండర్డ్ చీర (బ్లౌజ్ లేకుండా)'
                          : 'Standard Saree Drape (5.5 m)'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#134E52] dark:text-[#D4844A]">
                        216" (6 yards)
                      </td>
                      <td className="py-3 px-4">44" – 46"</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-medium">
                        {isTe
                          ? 'బ్లౌజ్ పీస్‌తో పూర్తి చీర (6.3 మీ)'
                          : 'Saree with Attached Blouse (6.3 m)'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#134E52] dark:text-[#D4844A]">
                        248" (7 yards)
                      </td>
                      <td className="py-3 px-4">44" – 46"</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-medium">
                        {isTe
                          ? 'అన్‌స్టిచ్డ్ బ్లౌజ్ పీస్ (0.8–1.0 మీ)'
                          : 'Unstitched Blouse Piece Cut'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#134E52] dark:text-[#D4844A]">
                        32" – 39"
                      </td>
                      <td className="py-3 px-4">44"</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-medium">
                        {isTe ? 'పల్లు డిజైన్ భాగం' : 'Pallu Section'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#134E52] dark:text-[#D4844A]">
                        32" – 38"
                      </td>
                      <td className="py-3 px-4">44" – 46"</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-medium">
                        {isTe
                          ? 'సంప్రదాయ 9 గజాల చీర (మడిసార్)'
                          : 'Traditional 9-Yard Saree (Madisar / Nauvari)'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#134E52] dark:text-[#D4844A]">
                        354" (9 yards)
                      </td>
                      <td className="py-3 px-4">45" – 48"</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: BLOUSES */}
          {activeTab === 'blouses' && (
            <div className="space-y-5">
              {/* Interactive Bust Finder */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-[#134E52] dark:text-[#D4844A]">
                    {isTe
                      ? 'మీ ఛాతీ (Bust) కొలత ఎంచుకోండి (అంగుళాలు)'
                      : 'Tap Your Bust Measurement (Inches)'}
                  </p>
                  <div className="inline-flex rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSelectedFitMode('regular')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        selectedFitMode === 'regular'
                          ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9]'
                          : 'text-[#555E63] dark:text-[#B5C7C4]'
                      }`}
                    >
                      {isTe ? 'సరిగ్గా సరిపోయే ఫిట్' : 'Snug Boutique Fit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFitMode('relaxed')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        selectedFitMode === 'relaxed'
                          ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9]'
                          : 'text-[#555E63] dark:text-[#B5C7C4]'
                      }`}
                    >
                      {isTe ? 'కొంచెం లూజ్ (+2")' : 'Comfort Ease (+2")'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[30, 32, 34, 36, 38, 40, 42, 44].map((val) => {
                    const active = selectedBust === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSelectedBust(val)}
                        className={`min-h-[40px] min-w-[48px] px-2.5 rounded-xl border text-xs font-semibold tabular-nums transition-colors ${
                          active
                            ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9] border-[#134E52] dark:border-[#D4844A]/50'
                            : 'bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] border-[#DFD3BE] dark:border-[#24474B] hover:border-[#B86B35] dark:hover:border-[#D4844A]'
                        }`}
                      >
                        {val}"
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#DFD3BE] dark:border-[#24474B] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe ? 'సరిపోయే బ్లౌజ్ సైజు:' : 'Recommended Blouse Size:'}
                    </span>{' '}
                    <strong className="text-sm text-[#134E52] dark:text-[#D4844A] tabular-nums">
                      Size {matchedBlouse.sizeCode} ({matchedBlouse.label})
                    </strong>
                  </div>
                  <span className="text-[#555E63] dark:text-[#B5C7C4]">
                    {isTe
                      ? 'లోపల 1.5"–2" టైలరింగ్ మార్జిన్ ఉంటుంది'
                      : 'Includes 1.5"–2" side seam tailoring margin'}
                  </span>
                </div>
              </div>

              {/* Blouse Chart */}
              <div className="overflow-x-auto rounded-2xl border border-[#DFD3BE] dark:border-[#24474B]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#EFE8DA] dark:bg-[#0E2224] text-[#222629] dark:text-[#D4844A] border-b border-[#DFD3BE] dark:border-[#24474B]">
                    <tr>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'సైజు' : 'Blouse Size'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'ఛాతీ (in)' : 'Bust (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'నడుము (in)' : 'Under-Bust (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'భుజం (in)' : 'Shoulder (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'చంక (in)' : 'Armhole (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'పొడవు (in)' : 'Length (in)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFD3BE] dark:divide-[#24474B] tabular-nums">
                    {BLOUSE_ROWS.map((row) => {
                      const highlighted = row.sizeCode === matchedBlouse.sizeCode;
                      return (
                        <tr
                          key={row.sizeCode}
                          className={
                            highlighted
                              ? 'bg-[#134E52]/10 dark:bg-[#2A8C92]/25 font-semibold'
                              : ''
                          }
                        >
                          <td className="py-2.5 px-3 sm:px-4 whitespace-nowrap text-[#134E52] dark:text-[#D4844A] font-semibold">
                            {row.sizeCode} ({row.label})
                          </td>
                          <td className="py-2.5 px-3 sm:px-4">{row.bust}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.underBust}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.shoulder}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.armhole}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.length}"</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                {[
                  { name: isTe ? 'షార్ట్ స్లీవ్' : 'Short Sleeve', val: '5" – 6"' },
                  { name: isTe ? 'ఎల్బో స్లీవ్' : 'Elbow Sleeve', val: '10" – 11"' },
                  { name: isTe ? '3/4 స్లీవ్' : '3/4th Sleeve', val: '15" – 16"' },
                ].map((sl) => (
                  <div
                    key={sl.name}
                    className="p-3 rounded-xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B]"
                  >
                    <span className="block text-[#555E63] dark:text-[#B5C7C4]">
                      {sl.name}
                    </span>
                    <span className="mt-0.5 block font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                      {sl.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: CHUDIDARS */}
          {activeTab === 'chudidars' && (
            <div className="space-y-5">
              {/* Unstitched 3-Piece Cuts */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-[#134E52] dark:text-[#D4844A]">
                  {isTe
                    ? 'అన్‌స్టిచ్డ్ 3-పీస్ చుడీదార్ మెటీరియల్ కొలతలు (అంగుళాలు)'
                    : 'Unstitched 3-Piece Dress Material Fabric Cuts (Inches)'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B]">
                    <span className="text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe ? 'టాప్ / కమీజ్ వస్త్రం' : 'Top / Kameez Fabric'}
                    </span>
                    <p className="mt-0.5 font-bold text-sm text-[#222629] dark:text-[#F5EFE6] tabular-nums">
                      98" × 44" (2.5 m)
                    </p>
                    <span className="block mt-0.5 text-[11px] text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe
                        ? '52" చెస్ట్ (5XL) వరకు కుట్టించవచ్చు'
                        : 'Tailors comfortably up to 52" bust (5XL)'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B]">
                    <span className="text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe ? 'బాటమ్ / చుడీదార్ వస్త్రం' : 'Bottom / Chudidar Cut'}
                    </span>
                    <p className="mt-0.5 font-bold text-sm text-[#222629] dark:text-[#F5EFE6] tabular-nums">
                      88" – 98" (2.25–2.5 m)
                    </p>
                    <span className="block mt-0.5 text-[11px] text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe
                        ? 'చుడీదార్ లేదా పలాజో/సల్వార్ కు సరిపోతుంది'
                        : 'Fits churidar gathers, salwar, or pant style'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B]">
                    <span className="text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe ? 'దుపట్టా (చున్నీ)' : 'Dupatta / Chunni'}
                    </span>
                    <p className="mt-0.5 font-bold text-sm text-[#222629] dark:text-[#F5EFE6] tabular-nums">
                      88" – 94" × 40"
                    </p>
                    <span className="block mt-0.5 text-[11px] text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe
                        ? 'పూర్తి డ్రేప్ కోసం 2.25 మీటర్లు'
                        : 'Full-length 2.25 m woven or printed drape'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tailored Chudidar Finder */}
              <div className="p-4 rounded-2xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#134E52] dark:text-[#D4844A]">
                    {isTe
                      ? 'టైలరింగ్ కోసం మీ ఛాతీ కొలత ఎంచుకోండి:'
                      : 'Highlight Your Tailored Chudidar Size (Bust in Inches):'}
                  </span>
                  <strong className="text-[#134E52] dark:text-[#D4844A] tabular-nums">
                    {matchedApparel.size} ({matchedApparel.indianNum})
                  </strong>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[34, 36, 38, 40, 42, 44, 46].map((val) => {
                    const active = selectedBust === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSelectedBust(val)}
                        className={`min-h-[40px] min-w-[48px] px-2.5 rounded-xl border text-xs font-semibold tabular-nums transition-colors ${
                          active
                            ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9] border-[#134E52] dark:border-[#D4844A]/50'
                            : 'bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] border-[#DFD3BE] dark:border-[#24474B] hover:border-[#B86B35] dark:hover:border-[#D4844A]'
                        }`}
                      >
                        {val}"
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#DFD3BE] dark:border-[#24474B]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#EFE8DA] dark:bg-[#0E2224] text-[#222629] dark:text-[#D4844A] border-b border-[#DFD3BE] dark:border-[#24474B]">
                    <tr>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'సైజు' : 'Size'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'ఛాతీ (in)' : 'Bust (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'నడుము (in)' : 'Waist (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'హిప్ (in)' : 'Hip (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'కుర్తా (in)' : 'Kurta (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'చుడీదార్ (in)' : 'Chudidar (in)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFD3BE] dark:divide-[#24474B] tabular-nums">
                    {APPAREL_ROWS.map((row) => {
                      const highlighted = row.size === matchedApparel.size;
                      return (
                        <tr
                          key={row.size}
                          className={
                            highlighted
                              ? 'bg-[#134E52]/10 dark:bg-[#2A8C92]/25 font-semibold'
                              : ''
                          }
                        >
                          <td className="py-2.5 px-3 sm:px-4 whitespace-nowrap text-[#134E52] dark:text-[#D4844A] font-semibold">
                            {row.size} ({row.indianNum})
                          </td>
                          <td className="py-2.5 px-3 sm:px-4">{row.bust}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.waist}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.hip}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.kurtiLength}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.chudidarBottomLength}"</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: READY-TO-WEAR TOPS */}
          {activeTab === 'tops' && (
            <div className="space-y-5">
              {/* Interactive Tops Fit Finder */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-[#134E52] dark:text-[#D4844A]">
                    {isTe
                      ? 'మీ బాడీ బస్ట్ కొలత ఎంచుకోండి (అంగుళాలు)'
                      : 'Find Your Ready-to-Wear Top Size (Bust in Inches)'}
                  </p>
                  <div className="inline-flex rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSelectedFitMode('regular')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        selectedFitMode === 'regular'
                          ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9]'
                          : 'text-[#555E63] dark:text-[#B5C7C4]'
                      }`}
                    >
                      {isTe ? 'రెగ్యులర్ ఫిట్' : 'Regular Fit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFitMode('relaxed')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        selectedFitMode === 'relaxed'
                          ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9]'
                          : 'text-[#555E63] dark:text-[#B5C7C4]'
                      }`}
                    >
                      {isTe ? 'కాటన్ లూజ్ (+2")' : 'Relaxed Cotton (+2")'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[34, 36, 38, 40, 42, 44, 46].map((val) => {
                    const active = selectedBust === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSelectedBust(val)}
                        className={`min-h-[40px] min-w-[48px] px-2.5 rounded-xl border text-xs font-semibold tabular-nums transition-colors ${
                          active
                            ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9] border-[#134E52] dark:border-[#D4844A]/50'
                            : 'bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] border-[#DFD3BE] dark:border-[#24474B] hover:border-[#B86B35] dark:hover:border-[#D4844A]'
                        }`}
                      >
                        {val}"
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#DFD3BE] dark:border-[#24474B] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-[#555E63] dark:text-[#B5C7C4]">
                      {isTe ? 'మీ టాప్ / కుర్తీ సైజు:' : 'Suggested Top / Kurti Size:'}
                    </span>{' '}
                    <strong className="text-sm text-[#134E52] dark:text-[#D4844A] tabular-nums">
                      {matchedApparel.size} (Indian {matchedApparel.indianNum})
                    </strong>
                  </div>
                  <span className="text-[#555E63] dark:text-[#B5C7C4]">
                    {isTe
                      ? 'స్వచ్ఛమైన కాటన్ కోసం +2" ఈజ్ ఉంటుంది'
                      : 'Pure handloom cotton includes ~2" ease allowance'}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#DFD3BE] dark:border-[#24474B]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#EFE8DA] dark:bg-[#0E2224] text-[#222629] dark:text-[#D4844A] border-b border-[#DFD3BE] dark:border-[#24474B]">
                    <tr>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'సైజు' : 'Size (IN)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'ఛాతీ (in)' : 'Garment Bust'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'నడుము (in)' : 'Waist (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'హిప్ (in)' : 'Hip (in)'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'భుజం (in)' : 'Shoulder'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'షార్ట్ టాప్' : 'Short Top'}
                      </th>
                      <th className="py-3 px-3 sm:px-4 font-semibold whitespace-nowrap">
                        {isTe ? 'కుర్తీ పొడవు' : 'Kurti Len.'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFD3BE] dark:divide-[#24474B] tabular-nums">
                    {APPAREL_ROWS.map((row) => {
                      const highlighted = row.size === matchedApparel.size;
                      return (
                        <tr
                          key={row.size}
                          className={
                            highlighted
                              ? 'bg-[#134E52]/10 dark:bg-[#2A8C92]/25 font-semibold'
                              : ''
                          }
                        >
                          <td className="py-2.5 px-3 sm:px-4 whitespace-nowrap text-[#134E52] dark:text-[#D4844A] font-semibold">
                            {row.size} ({row.indianNum})
                          </td>
                          <td className="py-2.5 px-3 sm:px-4">{row.bust}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.waist}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.hip}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.shoulder}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.shortTopLength}"</td>
                          <td className="py-2.5 px-3 sm:px-4">{row.kurtiLength}"</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Collapsible How to Measure at Home Section */}
          <div className="rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] overflow-hidden">
            <button
              type="button"
              onClick={() => setMeasureHelpOpen((v) => !v)}
              className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-[#134E52] dark:text-[#D4844A] hover:bg-[#EFE8DA]/60 dark:hover:bg-[#153033] transition-colors"
              aria-expanded={measureHelpOpen}
            >
              <span className="inline-flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#B86B35] dark:text-[#D4844A] shrink-0" />
                <span>
                  {isTe
                    ? 'ఇంట్లో కొలతలు ఎలా తీసుకోవాలి? (అంగుళాల టేప్ గైడ్)'
                    : 'How to Measure at Home (Inches Tape Guide)'}
                </span>
              </span>
              {measureHelpOpen ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
            </button>

            {measureHelpOpen && (
              <div className="px-4 pb-4 pt-2 border-t border-[#DFD3BE] dark:border-[#24474B] grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-4 flex justify-center">
                  <svg
                    viewBox="0 0 140 180"
                    className="w-28 h-36"
                    aria-hidden="true"
                  >
                    <path
                      d="M52 24 C52 14, 88 14, 88 24 C88 33, 79 38, 70 38 C61 38, 52 33, 52 24 Z"
                      fill="none"
                      stroke="#134E52"
                      className="dark:stroke-[#D4844A]"
                      strokeWidth="2"
                    />
                    <path
                      d="M42 52 C48 44, 62 42, 70 42 C78 42, 92 44, 98 52 L106 86 L95 88 L90 66 L87 100 L96 156 L44 156 L53 100 L50 66 L45 88 L34 86 Z"
                      fill="#EFE8DA"
                      className="dark:fill-[#153033] dark:stroke-[#D4844A]"
                      stroke="#134E52"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Shoulder line */}
                    <line x1="42" y1="50" x2="98" y2="50" stroke="#B86B35" strokeWidth="2" strokeDasharray="3 2" />
                    {/* Bust line */}
                    <line x1="47" y1="68" x2="93" y2="68" stroke="#B86B35" strokeWidth="2.2" />
                    {/* Waist line */}
                    <line x1="51" y1="90" x2="89" y2="90" stroke="#B86B35" strokeWidth="2.2" />
                    {/* Hip line */}
                    <line x1="47" y1="115" x2="93" y2="115" stroke="#B86B35" strokeWidth="2.2" />
                  </svg>
                </div>
                <dl className="sm:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="font-semibold text-[#134E52] dark:text-[#D4844A]">
                      {isTe ? '1. ఛాతీ / బస్ట్ (Bust)' : '1. Bust (Fullest Part)'}
                    </dt>
                    <dd className="text-[#555E63] dark:text-[#B5C7C4] leading-relaxed">
                      {isTe
                        ? 'టేప్‌ను వీపు చుట్టూ నుండి ఛాతీ పూర్తి భాగం మీదుగా సమాంతరంగా కొలవండి.'
                        : 'Wrap the tape flat around the fullest part of your bust, keeping it level across the back.'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#134E52] dark:text-[#D4844A]">
                      {isTe ? '2. నడుము / అండర్-బస్ట్' : '2. Waist / Under-Bust'}
                    </dt>
                    <dd className="text-[#555E63] dark:text-[#B5C7C4] leading-relaxed">
                      {isTe
                        ? 'బ్లౌజ్ కోసం ఛాతీ క్రింది భాగం, కుర్తీ కోసం సహజ నడుము చుట్టూ కొలవండి.'
                        : 'Measure snugly just below the bust for saree blouses, or at the narrowest waist for kurtis.'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#134E52] dark:text-[#D4844A]">
                      {isTe ? '3. హిప్ (Hip)' : '3. Hip (Widest Part)'}
                    </dt>
                    <dd className="text-[#555E63] dark:text-[#B5C7C4] leading-relaxed">
                      {isTe
                        ? 'నడుము నుండి సుమారు 7–8 అంగుళాల క్రింద వెడల్పు భాగం కొలవండి.'
                        : 'Measure around the fullest hip area about 7"–8" below your natural waist.'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#134E52] dark:text-[#D4844A]">
                      {isTe ? '4. భుజం & పొడవు' : '4. Shoulder & Garment Length'}
                    </dt>
                    <dd className="text-[#555E63] dark:text-[#B5C7C4] leading-relaxed">
                      {isTe
                        ? 'ఒక భుజం ఎముక నుండి మరొక భుజం వరకు మరియు కావలసిన పొడవు క్రిందికి కొలవండి.'
                        : 'Measure shoulder bone to bone across the back, then straight down from shoulder tip.'}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="shrink-0 px-4 sm:px-6 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] flex flex-wrap items-center justify-between gap-2.5">
          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-xs font-semibold inline-flex items-center gap-2 hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#1A6356] dark:text-[#7ED6C5] shrink-0" />
              <span>
                {isTe
                  ? 'వాట్సాప్‌లో ఖచ్చితమైన సైజు అడగండి'
                  : 'Ask Sizing Question on WhatsApp'}
              </span>
            </a>
          ) : (
            <span className="text-xs text-[#555E63] dark:text-[#B5C7C4]">
              {isTe
                ? 'టైలరింగ్ సూచనల కోసం 24 గంటల బుకింగ్ సమయంలో మాట్లాడండి'
                : 'Reserve for 24 hours to try & confirm fit in store'}
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs sm:text-sm font-semibold transition-colors ml-auto"
          >
            {isTe ? 'మూసివేయండి' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
