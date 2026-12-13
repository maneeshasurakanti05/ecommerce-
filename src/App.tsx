import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Heart,
  MapPin,
  MessageCircle,
  Moon,
  PackageCheck,
  Phone,
  Ruler,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sun,
} from 'lucide-react';
import { AboutAndPoliciesSection } from './components/AboutAndPoliciesSection';
import { BoutiqueProductCard } from './components/BoutiqueProductCard';
import { CartBookingDrawer } from './components/CartBookingDrawer';
import { ChandhamamaLogo } from './components/ChandhamamaLogo';
import { CustomerReviewsSection } from './components/CustomerReviewsSection';
import {
  FabricOccasionBadges,
  type CircularBadgeKey,
  type FabricFilter,
} from './components/FabricOccasionBadges';
import { HeroBannerSlider } from './components/HeroBannerSlider';
import { OwnerStudioModal } from './components/OwnerStudioModal';
import { ProductDetailSheet } from './components/ProductDetailSheet';
import { SizeGuideModal, type SizeGuideTab } from './components/SizeGuideModal';
import { TrackBookingsModal } from './components/TrackBookingsModal';
import { WishlistDrawer } from './components/WishlistDrawer';
import { CATEGORY_LABELS, UI_COPY } from './i18n/translations';
import { auth, authFetch } from './lib/firebase';
import type {
  CartItem,
  Language,
  Product,
  ProductCategory,
  ProductReview,
  PublicSettings,
  RatingSummary,
} from './types/store';

const DEFAULT_RATING_SUMMARY: RatingSummary = {
  averageRating: 0,
  totalReviews: 0,
  distribution: [
    { stars: 5, count: 0 },
    { stars: 4, count: 0 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ],
};

const DEFAULT_SETTINGS: PublicSettings = {
  ownerName: '',
  ownerPhotoUrl: '',
  shopfrontPhotoUrl: '',
  addressText: '',
  mapLat: '',
  mapLng: '',
  mapUrl: '',
  timingsText: '',
  helplinePhone: '',
  whatsappNumber: '',
  deliveryAreas: [],
  deliveryAreasText: '',
  deliveryChargesText: '',
  deliveryTimeText: '',
  exchangeRulesText: '',
  privacyNoteText: '',
};

type PriceFilter = 'All' | 'under1500' | '1500to4000' | 'above4000';
type SortOption = 'newest' | 'price_asc' | 'price_desc';
const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Sarees',
  'Chudidar Sets',
  'Tops',
];

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem('csd_lang') === 'te' ? 'te' : 'en';
    } catch {
      return 'en';
    }
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('csd_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [ratingSummary, setRatingSummary] = useState<RatingSummary>(
    DEFAULT_RATING_SUMMARY,
  );
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState<
    'All' | ProductCategory
  >('All');
  const [fabricFilter, setFabricFilter] = useState<FabricFilter>('All');
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [marqueePaused, setMarqueePaused] = useState(false);

  const tabTrackRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const newArrivalsRowRef = useRef<HTMLDivElement | null>(null);
  const bestSellersRowRef = useRef<HTMLDivElement | null>(null);
  const [tabIndicator, setTabIndicator] = useState<{
    left: number;
    width: number;
  }>({ left: 0, width: 0 });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedColorVariantId, setSelectedColorVariantId] = useState<
    string | null
  >(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [ownerNewCount, setOwnerNewCount] = useState<number | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [sizeGuideTab, setSizeGuideTab] = useState<SizeGuideTab>('sarees');
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackPrefillPhone, setTrackPrefillPhone] = useState('');
  const [trackPrefillRef, setTrackPrefillRef] = useState('');

  const openTrackBookings = (bookingRef = '', phone = '') => {
    if (bookingRef) setTrackPrefillRef(bookingRef);
    if (phone) setTrackPrefillPhone(phone);
    setTrackOpen(true);
  };

  const openSizeGuide = (tab: SizeGuideTab = 'sarees') => {
    setSizeGuideTab(tab);
    setSizeGuideOpen(true);
  };

  const currentCatalogSizeTab: SizeGuideTab =
    selectedCategory === 'Chudidar Sets'
      ? 'chudidars'
      : selectedCategory === 'Tops'
        ? 'tops'
        : 'sarees';

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('csd_cart');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('csd_wishlist');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((id): id is number => typeof id === 'number')
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('csd_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('csd_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('csd_cart', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('csd_wishlist', JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  const fetchStorefront = useCallback(async () => {
    setLoadError('');
    try {
      const res = await fetch('/api/storefront');
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.error || 'Could not load store.');
        setLoading(false);
        return;
      }
      setProducts(data.products || []);
      setSettings({ ...DEFAULT_SETTINGS, ...(data.settings || {}) });
      setReviews(data.reviews || []);
      setRatingSummary(data.ratingSummary || DEFAULT_RATING_SUMMARY);
    } catch {
      setLoadError('Unable to connect to the store right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStorefront();
  }, [fetchStorefront]);

  // If the store owner is already signed in, show New booking count on Owner link
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setOwnerNewCount(null);
        return;
      }
      try {
        const res = await authFetch('/api/owner/dashboard');
        if (res.ok) {
          const data = await res.json();
          setOwnerNewCount(data.newBookingsCount ?? 0);
        } else {
          setOwnerNewCount(null);
        }
      } catch {
        setOwnerNewCount(null);
      }
    });
    return unsub;
  }, []);

  const copy = UI_COPY[lang];
  const categoryLabels = CATEGORY_LABELS[lang];

  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const updateTabIndicator = useCallback(() => {
    const activeBtn = tabRefs.current[selectedCategory];
    if (!activeBtn) return;
    setTabIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
    });
  }, [selectedCategory]);

  useLayoutEffect(() => {
    updateTabIndicator();
    const track = tabTrackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateTabIndicator);
      return () => window.removeEventListener('resize', updateTabIndicator);
    }
    const ro = new ResizeObserver(updateTabIndicator);
    ro.observe(track);
    return () => ro.disconnect();
  }, [updateTabIndicator, lang]);

  const newArrivalsList = useMemo(() => {
    return [...products]
      .filter((p) => p.availableQuantity > 0)
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (tb !== ta) return tb - ta;
        return b.id - a.id;
      })
      .slice(0, 6);
  }, [products]);

  const newestProductIds = useMemo(() => {
    const cutoffMs = Date.now() - 14 * 24 * 60 * 60 * 1000;
    const recent = newArrivalsList.filter((p) => {
      if (!p.createdAt) return true;
      const t = new Date(p.createdAt).getTime();
      return Number.isNaN(t) || t >= cutoffMs;
    });
    return new Set(
      (recent.length > 0 ? recent : newArrivalsList)
        .slice(0, 3)
        .map((p) => p.id),
    );
  }, [newArrivalsList]);

  const bestSellersList = useMemo(() => {
    const score = (p: Product) =>
      (p.reservedQuantity > 0 ? 4 : 0) +
      (p.mainImageUrl ? 3 : 0) +
      (p.closeupImageUrls?.length ? 2 : 0) +
      (p.availableQuantity <= 2 ? 1 : 0);

    return [...products]
      .filter((p) => p.availableQuantity > 0)
      .sort((a, b) => {
        const diff = score(b) - score(a);
        if (diff !== 0) return diff;
        if (a.category !== b.category) {
          return a.category.localeCompare(b.category);
        }
        return a.id - b.id;
      })
      .slice(0, 6);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) {
        return false;
      }
      const haystack = `${p.title} ${p.description} ${p.category}`.toLowerCase();
      if (fabricFilter === 'pattu') {
        if (
          !/(pattu|kanchipuram|kanchi|temple|silk|zari|gadwal|kuppadam)/i.test(
            haystack,
          )
        ) {
          return false;
        }
      } else if (fabricFilter === 'banaras') {
        if (
          !/(banaras|banarasi|brocade|organza|georgette|festive|zari)/i.test(
            haystack,
          )
        ) {
          return false;
        }
      } else if (fabricFilter === 'cotton') {
        if (
          !/(cotton|mulmul|mangalagiri|linen|daily|handloom|chanderi|rayon)/i.test(
            haystack,
          )
        ) {
          return false;
        }
      } else if (fabricFilter === 'chiffon') {
        if (
          !/(chiffon|georgette|crepe|floral|lightweight|drape)/i.test(haystack)
        ) {
          return false;
        }
      } else if (fabricFilter === 'festive') {
        if (
          !/(festive|pattu|kanchipuram|banaras|zari|silk|wedding|bridal|party|embroidered)/i.test(
            haystack,
          )
        ) {
          return false;
        }
      } else if (fabricFilter === 'office') {
        if (
          !/(office|cotton|kurti|tops|daily|linen|straight|ikat|mangalagiri)/i.test(
            haystack,
          )
        ) {
          return false;
        }
      } else if (fabricFilter === 'silk') {
        if (
          !/(silk|pattu|kanchipuram|kanchi|banarasi|gadwal|zari|festive|kuppadam|organza|pochampally)/i.test(
            haystack,
          )
        ) {
          return false;
        }
      } else if (fabricFilter === 'handloom') {
        if (
          !/(handloom|ikat|pochampally|mangalagiri|gadwal|venkatagiri|narayanpet|weave|weaving|kuppadam)/i.test(
            haystack,
          )
        ) {
          return false;
        }
      } else if (fabricFilter === 'wedding') {
        if (
          !/(wedding|bridal|party|heavy|zari|kanchipuram|banarasi|festive|silk|embroidered)/i.test(
            haystack,
          )
        ) {
          return false;
        }
      }
      if (priceFilter === 'under1500' && p.priceInr >= 1500) {
        return false;
      }
      if (
        priceFilter === '1500to4000' &&
        (p.priceInr < 1500 || p.priceInr > 4000)
      ) {
        return false;
      }
      if (priceFilter === 'above4000' && p.priceInr <= 4000) {
        return false;
      }
      if (inStockOnly && p.availableQuantity <= 0) {
        return false;
      }
      if (!q) return true;
      return haystack.includes(q);
    });
  }, [
    products,
    selectedCategory,
    fabricFilter,
    priceFilter,
    inStockOnly,
    searchQuery,
  ]);

  const sortedFilteredProducts = useMemo(() => {
    if (sortBy === 'price_asc') {
      return [...filteredProducts].sort((a, b) => a.priceInr - b.priceInr);
    }
    if (sortBy === 'price_desc') {
      return [...filteredProducts].sort((a, b) => b.priceInr - a.priceInr);
    }
    return filteredProducts;
  }, [filteredProducts, sortBy]);

  const hasSubFilters =
    fabricFilter !== 'All' ||
    priceFilter !== 'All' ||
    inStockOnly ||
    sortBy !== 'newest' ||
    searchQuery.trim() !== '';

  const scrollRow = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: 'prev' | 'next',
  ) => {
    const el = ref.current;
    if (!el) return;
    const distance = Math.round(el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === 'next' ? distance : -distance,
      behavior: 'smooth',
    });
  };

  const handleSelectProduct = (
    product: Product,
    colorVariantId?: string | null,
  ) => {
    setSelectedProduct(product);
    setSelectedColorVariantId(colorVariantId ?? null);
  };

  const addToCart = (productId: number, colorVariantId?: string | null) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    const variants = prod.colorVariants ?? [];
    if (variants.length > 0) {
      const targetVariant =
        (colorVariantId
          ? variants.find((v) => v.id === colorVariantId)
          : undefined) ??
        variants.find((v) => (v.availableQuantity ?? v.stockQuantity) > 0) ??
        variants[0];
      if (!targetVariant) return;

      const available =
        targetVariant.availableQuantity ?? targetVariant.stockQuantity;
      if (available <= 0) return;

      setCart((prev) => {
        const existing = prev.find(
          (item) =>
            item.productId === productId &&
            item.colorVariantId === targetVariant.id,
        );
        if (existing) {
          const nextQty = Math.min(available, existing.quantity + 1);
          return prev.map((item) =>
            item.productId === productId &&
            item.colorVariantId === targetVariant.id
              ? {
                  ...item,
                  quantity: nextQty,
                  colorName: targetVariant.name,
                  colorHex: targetVariant.hex,
                }
              : item,
          );
        }
        return [
          ...prev,
          {
            productId,
            quantity: 1,
            colorVariantId: targetVariant.id,
            colorName: targetVariant.name,
            colorHex: targetVariant.hex,
          },
        ];
      });
      return;
    }

    if (prod.availableQuantity <= 0) return;

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.productId === productId && !item.colorVariantId,
      );
      if (existing) {
        const nextQty = Math.min(prod.availableQuantity, existing.quantity + 1);
        return prev.map((item) =>
          item.productId === productId && !item.colorVariantId
            ? { ...item, quantity: nextQty }
            : item,
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
  };

  const updateCartQty = (
    productId: number,
    nextQty: number,
    colorVariantId?: string | null,
  ) => {
    const normalizedVariantId = colorVariantId || null;
    if (nextQty <= 0) {
      setCart((prev) =>
        prev.filter(
          (item) =>
            !(
              item.productId === productId &&
              (item.colorVariantId || null) === normalizedVariantId
            ),
        ),
      );
      return;
    }
    const prod = products.find((p) => p.id === productId);
    let maxAllowed = nextQty;
    if (prod) {
      if (normalizedVariantId && prod.colorVariants?.length) {
        const matched = prod.colorVariants.find(
          (v) => v.id === normalizedVariantId,
        );
        maxAllowed = matched
          ? (matched.availableQuantity ?? matched.stockQuantity)
          : prod.availableQuantity;
      } else {
        maxAllowed = prod.availableQuantity;
      }
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId &&
        (item.colorVariantId || null) === normalizedVariantId
          ? { ...item, quantity: Math.min(maxAllowed, nextQty) }
          : item,
      ),
    );
  };

  const removeCartItem = (
    productId: number,
    colorVariantId?: string | null,
  ) => {
    const normalizedVariantId = colorVariantId || null;
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(
            item.productId === productId &&
            (item.colorVariantId || null) === normalizedVariantId
          ),
      ),
    );
  };

  const handleBookNowFromDetail = (
    productId: number,
    colorVariantId?: string | null,
  ) => {
    addToCart(productId, colorVariantId);
    setSelectedProduct(null);
    setSelectedColorVariantId(null);
    setCartOpen(true);
  };

  const toggleWishlist = (productId: number) => {
    const wasSaved = wishlistIds.includes(productId);
    const action: 'add' | 'remove' = wasSaved ? 'remove' : 'add';

    setWishlistIds((prev) =>
      wasSaved ? prev.filter((id) => id !== productId) : [productId, ...prev],
    );
    setProducts((prev) =>
      prev.map((prod) =>
        prod.id === productId
          ? {
              ...prod,
              wishlistCount: Math.max(
                0,
                (prod.wishlistCount ?? 0) + (wasSaved ? -1 : 1),
              ),
            }
          : prod,
      ),
    );

    void fetch(`/api/products/${productId}/wishlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.wishlistCount === 'number') {
          setProducts((prev) =>
            prev.map((prod) =>
              prod.id === productId
                ? { ...prod, wishlistCount: data.wishlistCount }
                : prod,
            ),
          );
        }
      })
      .catch(() => {
        // Keep local wishlist smooth even if network temporarily drops
      });
  };

  const handleMoveWishlistToBag = (productId: number) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod || prod.availableQuantity <= 0) return;
    const firstVariant =
      prod.colorVariants?.find(
        (v) => (v.availableQuantity ?? v.stockQuantity) > 0,
      ) ?? prod.colorVariants?.[0];
    addToCart(productId, firstVariant?.id ?? null);
    setWishlistIds((prev) => prev.filter((id) => id !== productId));
    setWishlistOpen(false);
    setCartOpen(true);
  };

  const handleReviewCreated = useCallback(
    (newReview: ProductReview, newSummary: RatingSummary) => {
      setReviews((prev) => [newReview, ...prev]);
      setRatingSummary(newSummary);
      if (newReview.productId) {
        setProducts((prev) =>
          prev.map((prod) => {
            if (prod.id !== newReview.productId) return prod;
            const prevCount = prod.reviewCount ?? 0;
            const prevTotal = (prod.averageRating ?? 0) * prevCount;
            const nextCount = prevCount + 1;
            const nextAvg =
              Math.round(((prevTotal + newReview.rating) / nextCount) * 10) /
              10;
            return {
              ...prod,
              reviewCount: nextCount,
              averageRating: nextAvg,
            };
          }),
        );
      }
    },
    [],
  );

  const cleanPhone = settings.helplinePhone.replace(/[^\d+]/g, '');
  const cleanWa = settings.whatsappNumber.replace(/\D/g, '');
  const waLink = cleanWa
    ? `https://wa.me/${cleanWa.length === 10 ? `91${cleanWa}` : cleanWa}?text=${encodeURIComponent(
        'Namaste! I have a question about Chandhamama Sarees & Dresses.',
      )}`
    : '';

  const parsedLat = Number(settings.mapLat);
  const parsedLng = Number(settings.mapLng);
  const hasValidCoords =
    settings.mapLat.trim() !== '' &&
    settings.mapLng.trim() !== '' &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng);
  const footerDirectionsHref = settings.mapUrl.trim()
    ? settings.mapUrl.trim()
    : hasValidCoords
      ? `https://www.google.com/maps/dir/?api=1&destination=${parsedLat},${parsedLng}`
      : settings.addressText.trim()
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            settings.addressText.trim(),
          )}`
        : '#about-shop';
  const isExternalDirections = footerDirectionsHref.startsWith('http');

  const announcementWaLabel = settings.whatsappNumber.trim()
    ? copy.marqueeWhatsappActive(settings.whatsappNumber.trim())
    : copy.marqueeWhatsappReady;
  const announcementPickupLabel = settings.deliveryTimeText.trim()
    ? `${copy.marqueePickupDeliveryText} (${settings.deliveryTimeText.trim()})`
    : copy.marqueePickupDeliveryText;

  const isDark = theme === 'dark';

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-0 bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6]">
      {/* 1. Slim Deep Peacock Teal Top Announcement Bar (Pauses on Hover & Touch) */}
      <div
        className="csd-marquee bg-[#134E52] dark:bg-[#153033] text-[#FFFDF9] dark:text-[#F5EFE6] border-b border-[#B86B35]/50 dark:border-[#D4844A]/45 h-8 sm:h-9 flex items-center overflow-hidden select-none"
        data-paused={marqueePaused ? 'true' : 'false'}
        onMouseEnter={() => setMarqueePaused(true)}
        onMouseLeave={() => setMarqueePaused(false)}
        onTouchStart={() => setMarqueePaused(true)}
        onTouchEnd={() => setMarqueePaused(false)}
        onTouchCancel={() => setMarqueePaused(false)}
        aria-label="Store Announcements"
      >
        <div className="csd-marquee-track items-center text-[11px] sm:text-xs font-medium tracking-wide">
          {[0, 1].map((dupIndex) => (
            <div
              key={dupIndex}
              aria-hidden={dupIndex === 1}
              className="flex items-center gap-5 sm:gap-8 px-4 sm:px-6 whitespace-nowrap shrink-0"
            >
              <span>{copy.marqueeHoldText}</span>
              <span className="text-[#F1D2B4] dark:text-[#D4844A]" aria-hidden="true">
                ✦
              </span>
              <span>{announcementPickupLabel}</span>
              <span className="text-[#F1D2B4] dark:text-[#D4844A]" aria-hidden="true">
                ✦
              </span>
              <span>{announcementWaLabel}</span>
              <span className="text-[#F1D2B4] dark:text-[#D4844A]" aria-hidden="true">
                ✦
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Top Navigation Bar (non-sticky on mobile so fixed chrome stays minimal) */}
      <header className="md:sticky md:top-0 z-30 bg-[#FFFDF9]/95 dark:bg-[#0E2224]/95 backdrop-blur-md border-b border-[#DFD3BE] dark:border-[#D4844A]/35">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2 md:gap-3 lg:gap-6">
          <a
            href="#top"
            className="flex items-center gap-2 sm:gap-3 shrink-0"
          >
            <ChandhamamaLogo className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" />
            <div className="flex flex-col">
              <span className="font-display text-lg md:text-base lg:text-[22px] font-bold text-[#134E52] dark:text-[#F5EFE6] leading-none whitespace-nowrap">
                {copy.brandTitle}
              </span>
              <span className="text-[11px] md:text-[10px] lg:text-xs font-medium text-[#555E63] dark:text-[#D4844A] tracking-wide leading-tight mt-0.5 whitespace-nowrap">
                {copy.brandSubtitle}
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-2.5 lg:gap-5 text-xs lg:text-sm font-medium text-[#555E63] dark:text-[#B5C7C4]">
            <a
              href="#catalog"
              className="hover:text-[#134E52] dark:hover:text-[#D4844A] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navShop}
            </a>
            <a
              href="#customer-reviews"
              className="hover:text-[#134E52] dark:hover:text-[#D4844A] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navReviews}
            </a>
            <a
              href="#about-shop"
              className="hover:text-[#134E52] dark:hover:text-[#D4844A] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navAbout}
            </a>
            <a
              href="#shop-policies"
              className="hover:text-[#134E52] dark:hover:text-[#D4844A] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navPolicies}
            </a>
            <button
              type="button"
              onClick={() => openTrackBookings()}
              className="hover:text-[#134E52] dark:hover:text-[#D4844A] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1"
            >
              <PackageCheck className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
              <span>{copy.navTrack}</span>
            </button>
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              className="hover:text-[#134E52] dark:hover:text-[#D4844A] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1"
            >
              <Heart
                className={`w-3.5 h-3.5 lg:w-4 lg:h-4 ${
                  wishlistIds.length > 0
                    ? 'fill-[#134E52] text-[#134E52] dark:fill-[#D4844A] dark:text-[#D4844A]'
                    : ''
                }`}
              />
              <span>
                {copy.wishlist} ({wishlistIds.length})
              </span>
            </button>
          </nav>

          {/* Header Controls: Language Switch + Dark Mode Toggle (+ Desktop Bag) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div
              className="inline-flex items-center rounded-lg bg-[#EFE8DA] dark:bg-[#153033] p-0.5 border border-[#DFD3BE] dark:border-[#D4844A]/40 shrink-0"
              role="group"
              aria-label="Language Switch"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[34px] px-2 sm:px-2.5 rounded-md text-[11px] lg:text-xs font-semibold transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9]'
                    : 'text-[#555E63] dark:text-[#B5C7C4] hover:text-[#222629] dark:hover:text-[#F5EFE6]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('te')}
                className={`min-h-[34px] px-2 sm:px-2.5 rounded-md text-[11px] lg:text-xs font-semibold transition-colors whitespace-nowrap ${
                  lang === 'te'
                    ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9]'
                    : 'text-[#555E63] dark:text-[#B5C7C4] hover:text-[#222629] dark:hover:text-[#F5EFE6]'
                }`}
              >
                తెలుగు
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={
                isDark ? copy.switchToLightMode : copy.switchToDarkMode
              }
              title={isDark ? copy.switchToLightMode : copy.switchToDarkMode}
              aria-pressed={isDark}
              className="min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] rounded-lg border border-[#DFD3BE] dark:border-[#D4844A]/50 bg-[#EFE8DA] dark:bg-[#153033] text-[#134E52] dark:text-[#D4844A] hover:border-[#B86B35] dark:hover:border-[#D4844A] flex items-center justify-center transition-colors shrink-0"
            >
              {isDark ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Desktop Primary Bag Action */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="hidden md:flex min-h-[40px] lg:min-h-[44px] px-3 lg:px-4 py-2 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs lg:text-sm font-semibold items-center gap-1.5 lg:gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">
                {copy.bag} ({totalCartCount})
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Compact Single-Line Helpline Bar */}
      <div
        id="helpline-bar"
        className="bg-[#134E52] dark:bg-[#11282B] text-[#F8F4EC] dark:text-[#F5EFE6] border-b border-[#B86B35]/50 dark:border-[#D4844A]/40"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-11 md:h-auto md:py-2 flex items-center justify-between gap-2 sm:gap-3 whitespace-nowrap overflow-hidden">
          <div className="flex items-center justify-between w-full gap-2 min-w-0 text-xs sm:text-sm">
            <span className="hidden md:inline font-medium text-[#FFFDF9] dark:text-[#F5EFE6] leading-snug truncate">
              {copy.helplineBarLabel}
            </span>
            {cleanPhone || waLink ? (
              <div className="flex items-center justify-between md:justify-end w-full md:w-auto gap-2 min-w-0">
                <span className="md:hidden text-[11px] text-[#EFE8DA] font-medium truncate">
                  {copy.navHelpline}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {cleanPhone && (
                    <a
                      href={`tel:${cleanPhone}`}
                      className="h-8 sm:min-h-[38px] px-2.5 sm:px-3 rounded-lg bg-[#FFFDF9] dark:bg-[#153033] text-[#134E52] dark:text-[#F5EFE6] dark:border dark:border-[#D4844A]/50 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0 dark:text-[#D4844A]" />
                      <span className="sm:hidden">{copy.callShop}</span>
                      <span className="hidden sm:inline tabular-nums">
                        {copy.callShop}: {settings.helplinePhone}
                      </span>
                    </a>
                  )}
                  {waLink && (
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 sm:min-h-[38px] px-2.5 sm:px-3 rounded-lg bg-[#B86B35] dark:bg-[#D4844A] text-[#FFFDF9] dark:text-[#0E2224] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{copy.whatsappShop}</span>
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <span className="text-xs text-[#EFE8DA]/90 truncate">
                {copy.helplineNotSet}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main id="top" className="flex-1">
        {/* 2. Main Hero Banner with Slow 5-Second Cross-Fade Slider */}
        <HeroBannerSlider
          lang={lang}
          onShopCategory={(cat) => {
            setSelectedCategory(cat);
            document
              .getElementById('catalog')
              ?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        {/* 3. Shop by Fabric / Occasion Circular Category Badges */}
        <FabricOccasionBadges
          lang={lang}
          activeFilter={fabricFilter}
          onSelectFilter={(badge: CircularBadgeKey) => {
            setFabricFilter((prev) => (prev === badge ? 'All' : badge));
            document
              .getElementById('catalog')
              ?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        {/* 4. Horizontal Touch-Swipe Product Rows (CSS Scroll Snap, No Auto-Scroll) */}
        {!loading && !loadError && products.length > 0 && (
          <div className="bg-[#F8F4EC] dark:bg-[#0E2224] border-b border-[#DFD3BE] dark:border-[#24474B]">
            {newArrivalsList.length > 0 && (
              <section
                aria-label={copy.newArrivalsTitle}
                className="py-6 sm:py-8"
              >
                <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3 sm:space-y-4">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
                        {copy.newArrivalsTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#555E63] dark:text-[#B5C7C4]">
                        {copy.newArrivalsSubtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => scrollRow(newArrivalsRowRef, 'prev')}
                        aria-label="Scroll New Arrivals Left"
                        className="hidden md:inline-flex w-9 h-9 rounded-full border border-[#DFD3BE] dark:border-[#D4844A]/45 bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] items-center justify-center hover:border-[#134E52] dark:hover:border-[#D4844A] transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollRow(newArrivalsRowRef, 'next')}
                        aria-label="Scroll New Arrivals Right"
                        className="hidden md:inline-flex w-9 h-9 rounded-full border border-[#DFD3BE] dark:border-[#D4844A]/45 bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] items-center justify-center hover:border-[#134E52] dark:hover:border-[#D4844A] transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <a
                        href="#catalog"
                        className="text-xs font-semibold text-[#134E52] dark:text-[#D4844A] hover:underline whitespace-nowrap"
                      >
                        {copy.viewAllCatalog}
                      </a>
                    </div>
                  </div>

                  <div
                    ref={newArrivalsRowRef}
                    className="flex gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1"
                  >
                    {newArrivalsList.map((product) => (
                      <BoutiqueProductCard
                        key={`new-${product.id}`}
                        product={product}
                        lang={lang}
                        variant="row"
                        cartItems={cart}
                        isWishlisted={wishlistIds.includes(product.id)}
                        isNewArrival={true}
                        onSelect={handleSelectProduct}
                        onAddToCart={addToCart}
                        onToggleWishlist={toggleWishlist}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {bestSellersList.length > 0 && (
              <section
                aria-label={copy.bestSellersTitle}
                className="pt-2 pb-7 sm:pt-3 sm:pb-9"
              >
                <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3 sm:space-y-4">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
                        {copy.bestSellersTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#555E63] dark:text-[#B5C7C4]">
                        {copy.bestSellersSubtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => scrollRow(bestSellersRowRef, 'prev')}
                        aria-label="Scroll Best Sellers Left"
                        className="hidden md:inline-flex w-9 h-9 rounded-full border border-[#DFD3BE] dark:border-[#D4844A]/45 bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] items-center justify-center hover:border-[#134E52] dark:hover:border-[#D4844A] transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollRow(bestSellersRowRef, 'next')}
                        aria-label="Scroll Best Sellers Right"
                        className="hidden md:inline-flex w-9 h-9 rounded-full border border-[#DFD3BE] dark:border-[#D4844A]/45 bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] items-center justify-center hover:border-[#134E52] dark:hover:border-[#D4844A] transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <a
                        href="#catalog"
                        className="text-xs font-semibold text-[#134E52] dark:text-[#D4844A] hover:underline whitespace-nowrap"
                      >
                        {copy.viewAllCatalog}
                      </a>
                    </div>
                  </div>

                  <div
                    ref={bestSellersRowRef}
                    className="flex gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1"
                  >
                    {bestSellersList.map((product) => (
                      <BoutiqueProductCard
                        key={`best-${product.id}`}
                        product={product}
                        lang={lang}
                        variant="row"
                        cartItems={cart}
                        isWishlisted={wishlistIds.includes(product.id)}
                        isNewArrival={newestProductIds.has(product.id)}
                        onSelect={handleSelectProduct}
                        onAddToCart={addToCart}
                        onToggleWishlist={toggleWishlist}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {/* Scrollable Storefront Catalog */}
        <section
          id="catalog"
          className="pt-3 pb-7 sm:py-10 md:py-14 bg-[#F8F4EC] dark:bg-[#0E2224]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3 sm:space-y-6">
            {/* Sliding Category Tabs + Quick Filters (Fabric/Occasion & Price Range) */}
            <div className="contents md:block md:space-y-3">
              <div className="sticky top-0 z-20 md:static bg-[#F8F4EC]/95 dark:bg-[#0E2224]/95 backdrop-blur-md border-b border-[#DFD3BE] dark:border-[#24474B] md:border-b-0 -mx-4 px-4 py-2 md:mx-0 md:px-0 md:py-0">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="overflow-x-auto no-scrollbar pb-0.5 md:pb-0">
                    <div
                      ref={tabTrackRef}
                      className="relative inline-flex items-center p-1 rounded-full bg-[#EFE8DA] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] shrink-0"
                    >
                      {tabIndicator.width > 0 && (
                        <span
                          aria-hidden="true"
                          style={{
                            transform: `translateX(${tabIndicator.left}px)`,
                            width: `${tabIndicator.width}px`,
                          }}
                          className="absolute top-1 bottom-1 left-0 rounded-full bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/50 shadow-sm transition-[transform,width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none pointer-events-none"
                        />
                      )}
                      {CATEGORIES.map((cat) => {
                        const active = selectedCategory === cat;
                        return (
                          <button
                            key={cat}
                            ref={(el) => {
                              tabRefs.current[cat] = el;
                            }}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            className={`relative z-10 min-h-[40px] sm:min-h-[42px] px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 whitespace-nowrap shrink-0 ${
                              active
                                ? 'text-[#FFFDF9]'
                                : 'text-[#222629] dark:text-[#B5C7C4] hover:text-[#134E52] dark:hover:text-[#F5EFE6]'
                            }`}
                          >
                            {categoryLabels[cat].title}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="hidden md:block relative w-72 shrink-0">
                    <Search className="w-4 h-4 text-[#555E63] dark:text-[#B5C7C4] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={copy.searchPlaceholder}
                      className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-sm text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63] dark:placeholder:text-[#B5C7C4]/70 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                    />
                  </div>
                </div>
              </div>

              {/* Compact Quick Filters + Mobile Search */}
              <div className="space-y-2 md:space-y-0 md:flex md:flex-wrap md:items-center md:gap-2.5">
                <div className="grid grid-cols-2 md:flex md:items-center gap-2">
                  <select
                    aria-label={copy.filterFabricAll}
                    value={fabricFilter}
                    onChange={(e) =>
                      setFabricFilter(e.target.value as FabricFilter)
                    }
                    className="w-full md:w-auto min-h-[42px] sm:min-h-[40px] rounded-full border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] px-3.5 text-base sm:text-xs font-semibold text-[#222629] dark:text-[#F5EFE6] focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                  >
                    <option value="All">{copy.filterFabricAll}</option>
                    <option value="pattu">{copy.filterPattuOption}</option>
                    <option value="banaras">{copy.filterBanarasOption}</option>
                    <option value="cotton">{copy.filterCottonDaily}</option>
                    <option value="chiffon">{copy.filterChiffonOption}</option>
                    <option value="festive">{copy.fabricFestive}</option>
                    <option value="office">{copy.filterOfficeOption}</option>
                    <option value="silk">{copy.filterSilkFestive}</option>
                    <option value="handloom">{copy.filterHandloom}</option>
                    <option value="wedding">{copy.filterWeddingParty}</option>
                  </select>

                  <select
                    aria-label={copy.filterPriceAll}
                    value={priceFilter}
                    onChange={(e) =>
                      setPriceFilter(e.target.value as PriceFilter)
                    }
                    className="w-full md:w-auto min-h-[42px] sm:min-h-[40px] rounded-full border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] px-3.5 text-base sm:text-xs font-semibold text-[#222629] dark:text-[#F5EFE6] focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                  >
                    <option value="All">{copy.filterPriceAll}</option>
                    <option value="under1500">
                      {copy.filterPriceUnder1500}
                    </option>
                    <option value="1500to4000">{copy.filterPriceMid}</option>
                    <option value="above4000">
                      {copy.filterPriceAbove4000}
                    </option>
                  </select>

                  <select
                    aria-label={copy.sortNewest}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="w-full md:w-auto min-h-[42px] sm:min-h-[40px] rounded-full border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] px-3.5 text-base sm:text-xs font-semibold text-[#222629] dark:text-[#F5EFE6] focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                  >
                    <option value="newest">{copy.sortNewest}</option>
                    <option value="price_asc">{copy.sortPriceLow}</option>
                    <option value="price_desc">{copy.sortPriceHigh}</option>
                  </select>

                  <button
                    type="button"
                    aria-pressed={inStockOnly}
                    onClick={() => setInStockOnly((v) => !v)}
                    className={`w-full md:w-auto min-h-[42px] sm:min-h-[40px] px-3.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap ${
                      inStockOnly
                        ? 'bg-[#134E52] dark:bg-[#2A8C92] border-[#134E52] dark:border-[#D4844A]/55 text-[#FFFDF9]'
                        : 'bg-[#FFFDF9] dark:bg-[#153033] border-[#DFD3BE] dark:border-[#24474B] text-[#222629] dark:text-[#F5EFE6] hover:border-[#B86B35] dark:hover:border-[#D4844A]'
                    }`}
                  >
                    {copy.inStockOnlyLabel}
                  </button>
                </div>

                {hasSubFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setFabricFilter('All');
                      setPriceFilter('All');
                      setSortBy('newest');
                      setInStockOnly(false);
                      setSearchQuery('');
                    }}
                    className="min-h-[38px] px-3.5 rounded-full border border-[#B86B35] dark:border-[#D4844A] bg-[#EFE8DA] dark:bg-[#153033] text-xs font-semibold text-[#134E52] dark:text-[#D4844A] hover:bg-[#E5DAC5] dark:hover:bg-[#1C3D41] transition-colors whitespace-nowrap"
                  >
                    {copy.clearFilters}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openSizeGuide(currentCatalogSizeTab)}
                  className="min-h-[40px] px-3.5 rounded-full border border-[#B86B35]/55 dark:border-[#D4844A]/55 bg-[#FFFDF9] dark:bg-[#153033] text-xs font-semibold text-[#134E52] dark:text-[#D4844A] hover:border-[#134E52] dark:hover:border-[#D4844A] hover:bg-[#EFE8DA] dark:hover:bg-[#1C3D41] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Ruler className="w-3.5 h-3.5 text-[#B86B35] dark:text-[#D4844A] shrink-0" />
                  <span>{copy.sizeGuideBtn}</span>
                </button>

                <div className="md:hidden relative w-full">
                  <Search className="w-4 h-4 text-[#555E63] dark:text-[#B5C7C4] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63] dark:placeholder:text-[#B5C7C4]/70 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                  />
                </div>
              </div>
            </div>

            {/* Catalog Grid */}
            {loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="aspect-[4/5] sm:h-96 rounded-2xl bg-[#EFE8DA] dark:bg-[#153033] animate-pulse border border-[#DFD3BE] dark:border-[#24474B]"
                  />
                ))}
              </div>
            ) : loadError ? (
              <div className="p-8 rounded-2xl border border-[#B86B35]/40 dark:border-[#D4844A]/45 bg-[#FFFDF9] dark:bg-[#153033] text-center space-y-3">
                <p className="text-sm font-medium text-[#A84A28] dark:text-[#F2A388]">
                  {loadError}
                </p>
                <button
                  type="button"
                  onClick={() => void fetchStorefront()}
                  className="min-h-[44px] px-5 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] text-[#FFFDF9] text-sm font-semibold"
                >
                  Retry
                </button>
              </div>
            ) : sortedFilteredProducts.length === 0 ? (
              <div className="p-10 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-center space-y-3">
                <p className="font-display text-2xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
                  {copy.noOutfitsFound}
                </p>
                <p className="text-sm text-[#555E63] dark:text-[#B5C7C4]">
                  {copy.noOutfitsHint}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setFabricFilter('All');
                    setPriceFilter('All');
                    setSortBy('newest');
                    setInStockOnly(false);
                    setSearchQuery('');
                  }}
                  className="min-h-[44px] px-5 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-sm font-semibold"
                >
                  {copy.showAll}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {sortedFilteredProducts.map((product) => (
                  <BoutiqueProductCard
                    key={product.id}
                    product={product}
                    lang={lang}
                    variant="grid"
                    cartItems={cart}
                    isWishlisted={wishlistIds.includes(product.id)}
                    isNewArrival={newestProductIds.has(product.id)}
                    onSelect={handleSelectProduct}
                    onAddToCart={addToCart}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Customer Reviews & Ratings Social Proof */}
        <CustomerReviewsSection
          lang={lang}
          products={products}
          reviews={reviews}
          ratingSummary={ratingSummary}
          onSelectProductById={(productId) => {
            const matched = products.find((p) => p.id === productId);
            if (matched) handleSelectProduct(matched);
          }}
          onOpenTrackBookings={() => openTrackBookings()}
        />

        {/* About Our Shop & Policies */}
        <AboutAndPoliciesSection lang={lang} settings={settings} />
      </main>

      {/* Warm About Our Family Shop Footer */}
      <footer className="bg-[#FFFDF9] dark:bg-[#153033] border-t border-[#DFD3BE] dark:border-[#D4844A]/35 pt-10 pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-3">
                <ChandhamamaLogo className="w-12 h-12 shrink-0" />
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#134E52] dark:text-[#D4844A]">
                    {copy.familyFooterTitle}
                  </h2>
                  <p className="text-xs text-[#555E63] dark:text-[#B5C7C4]">
                    {copy.familyFooterSubtitle}
                  </p>
                </div>
              </div>
              {settings.addressText.trim() && (
                <p className="text-xs sm:text-sm text-[#222629] dark:text-[#F5EFE6] leading-relaxed whitespace-pre-line">
                  {settings.addressText}
                </p>
              )}
            </div>

            <div className="md:col-span-4 space-y-3">
              <div className="p-3.5 rounded-xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] space-y-1">
                <p className="text-xs font-semibold text-[#134E52] dark:text-[#D4844A] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#B86B35] dark:text-[#D4844A]" />
                  <span>{copy.timingsLabel}</span>
                </p>
                <p className="text-xs text-[#222629] dark:text-[#F5EFE6] leading-relaxed whitespace-pre-line">
                  {settings.timingsText.trim() || copy.notSetByOwner}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] space-y-1">
                <p className="text-xs font-semibold text-[#134E52] dark:text-[#D4844A] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#B86B35] dark:text-[#D4844A]" />
                  <span>{copy.exchangeRulesTitle}</span>
                </p>
                <p className="text-xs text-[#222629] dark:text-[#F5EFE6] leading-relaxed whitespace-pre-line">
                  {settings.exchangeRulesText.trim() || copy.notSetByOwner}
                </p>
              </div>
            </div>

            <div className="md:col-span-3 flex flex-col gap-2.5">
              <a
                href={footerDirectionsHref}
                target={isExternalDirections ? '_blank' : undefined}
                rel={isExternalDirections ? 'noopener noreferrer' : undefined}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/50 text-[#FFFDF9] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>{copy.getDirectionsMaps}</span>
                {isExternalDirections && (
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                )}
              </a>
              <a
                href="#shop-policies"
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-xs font-semibold inline-flex items-center justify-center hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors"
              >
                {copy.navPolicies}
              </a>
              <button
                type="button"
                onClick={() => openTrackBookings()}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#134E52] dark:text-[#D4844A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors"
              >
                <PackageCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.navTrack}</span>
              </button>
              <button
                type="button"
                onClick={() => openSizeGuide('sarees')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#134E52] dark:text-[#D4844A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors"
              >
                <Ruler className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.sizeGuideBtn}</span>
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[#DFD3BE] dark:border-[#24474B] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#555E63] dark:text-[#B5C7C4]">
            <p className="font-medium text-[#222629] dark:text-[#F5EFE6]">
              {copy.storeName}
            </p>
            <button
              type="button"
              onClick={() => setOwnerOpen(true)}
              className="min-h-[44px] px-4 rounded-xl border border-[#DFD3BE] dark:border-[#D4844A]/45 bg-[#F8F4EC] dark:bg-[#0E2224] text-[#134E52] dark:text-[#D4844A] font-semibold inline-flex items-center gap-2 hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors"
            >
              <Store className="w-4 h-4" />
              <span>
                {copy.ownerPortalLink}
                {ownerNewCount !== null ? ` · New (${ownerNewCount})` : ''}
              </span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Thumb-Zone Bottom Bar (<= 9% of viewport height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDF9]/95 dark:bg-[#0E2224]/95 backdrop-blur-md border-t border-[#DFD3BE] dark:border-[#D4844A]/35 grid grid-cols-5 items-center pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile Navigation"
      >
        <a
          href="#catalog"
          className="min-h-[60px] px-1 flex flex-col items-center justify-center text-[#134E52] dark:text-[#D4844A] gap-0.5 active:scale-95 transition-transform"
        >
          <Store className="w-5 h-5" />
          <span className="text-[10px] font-medium whitespace-nowrap truncate max-w-full">
            {copy.navShop}
          </span>
        </a>
        <button
          type="button"
          onClick={() => openTrackBookings()}
          className="min-h-[60px] px-1 flex flex-col items-center justify-center text-[#222629] dark:text-[#F5EFE6] gap-0.5 active:scale-95 transition-transform"
        >
          <PackageCheck className="w-5 h-5" />
          <span className="text-[10px] font-medium whitespace-nowrap truncate max-w-full">
            {copy.navTrack}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setWishlistOpen(true)}
          className="min-h-[60px] px-1 flex flex-col items-center justify-center text-[#222629] dark:text-[#F5EFE6] gap-0.5 active:scale-95 transition-transform"
        >
          <span className="relative inline-flex">
            <Heart
              className={`w-5 h-5 ${
                wishlistIds.length > 0
                  ? 'fill-[#134E52] text-[#134E52] dark:fill-[#D4844A] dark:text-[#D4844A]'
                  : ''
              }`}
            />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#134E52] dark:bg-[#D4844A] text-[#FFFDF9] dark:text-[#0E2224] text-[10px] font-bold leading-4 text-center tabular-nums">
                {wishlistIds.length}
              </span>
            )}
          </span>
          <span className="text-[10px] font-medium whitespace-nowrap truncate max-w-full">
            {copy.wishlist}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="min-h-[60px] px-1 flex flex-col items-center justify-center text-[#222629] dark:text-[#F5EFE6] gap-0.5 active:scale-95 transition-transform"
        >
          <span className="relative inline-flex">
            <ShoppingBag className="w-5 h-5" />
            {totalCartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#134E52] dark:bg-[#D4844A] text-[#FFFDF9] dark:text-[#0E2224] text-[10px] font-bold leading-4 text-center tabular-nums">
                {totalCartCount}
              </span>
            )}
          </span>
          <span className="text-[10px] font-medium whitespace-nowrap truncate max-w-full">
            {copy.bag}
          </span>
        </button>
        <a
          href="#helpline-bar"
          className="min-h-[60px] px-1 flex flex-col items-center justify-center text-[#222629] dark:text-[#F5EFE6] gap-0.5 active:scale-95 transition-transform"
        >
          <Phone className="w-5 h-5" />
          <span className="text-[10px] font-medium whitespace-nowrap truncate max-w-full">
            {copy.navHelpline}
          </span>
        </a>
      </nav>

      {/* Detail Sheet, Wishlist Drawer, Cart & Booking Drawer, Track Bookings, Owner Studio */}
      <ProductDetailSheet
        product={selectedProduct}
        initialColorVariantId={selectedColorVariantId}
        lang={lang}
        whatsappNumber={settings.whatsappNumber}
        cartItems={cart}
        isWishlisted={
          selectedProduct ? wishlistIds.includes(selectedProduct.id) : false
        }
        reviews={reviews}
        onClose={() => {
          setSelectedProduct(null);
          setSelectedColorVariantId(null);
        }}
        onAddToCart={addToCart}
        onBookNow={handleBookNowFromDetail}
        onToggleWishlist={toggleWishlist}
        onOpenSizeGuide={openSizeGuide}
      />

      <WishlistDrawer
        open={wishlistOpen}
        lang={lang}
        wishlistIds={wishlistIds}
        products={products}
        onClose={() => setWishlistOpen(false)}
        onRemoveWishlist={toggleWishlist}
        onMoveToBag={handleMoveWishlistToBag}
        onSelectProduct={(prod) => handleSelectProduct(prod)}
      />

      <CartBookingDrawer
        open={cartOpen}
        lang={lang}
        cart={cart}
        products={products}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onBookingSuccess={() => {
          setCart([]);
          void fetchStorefront();
        }}
        onOpenTrackBookings={(ref, phone) => openTrackBookings(ref, phone)}
      />

      <TrackBookingsModal
        open={trackOpen}
        lang={lang}
        prefillRef={trackPrefillRef}
        prefillPhone={trackPrefillPhone}
        onClose={() => setTrackOpen(false)}
        onReviewCreated={handleReviewCreated}
      />

      <OwnerStudioModal
        open={ownerOpen}
        onClose={() => setOwnerOpen(false)}
        onDataChanged={() => void fetchStorefront()}
        onNewCountUpdate={(count) => setOwnerNewCount(count)}
      />

      <SizeGuideModal
        open={sizeGuideOpen}
        initialTab={sizeGuideTab}
        lang={lang}
        whatsappNumber={settings.whatsappNumber}
        onClose={() => setSizeGuideOpen(false)}
      />
    </div>
  );
}
