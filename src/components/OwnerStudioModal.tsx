import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bell,
  Check,
  Clock,
  Edit3,
  Film,
  Heart,
  LogOut,
  MessageCircle,
  Minus,
  Plus,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { optimizeCloudinaryImageUrl } from '../lib/cloudinary';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase';
import type {
  BookingRecord,
  DeliveryAreaRule,
  OwnerSettings,
  OwnerStoreSummary,
  Product,
  ProductCategory,
} from '../types/store';
import { RealPhotoPlaceholder } from './CategoryArtwork';

interface OwnerStudioModalProps {
  open: boolean;
  onClose: () => void;
  onDataChanged: () => void;
  onNewCountUpdate: (count: number) => void;
}

interface ColorVariantDraft {
  id: string;
  name: string;
  hex: string;
  imageUrl: string;
  stockQuantity: string;
}

const makeEmptyColorVariant = (): ColorVariantDraft => ({
  id: `cv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
  name: '',
  hex: '#134E52',
  imageUrl: '',
  stockQuantity: '1',
});

const EMPTY_PRODUCT_FORM = {
  id: null as number | null,
  title: '',
  category: 'Sarees' as ProductCategory,
  priceInr: '',
  stockQuantity: '1',
  description: '',
  mainImageUrl: '',
  closeupImageUrls: [] as string[],
  colorVariants: [] as ColorVariantDraft[],
  drapeVideoUrl: '',
  isActive: true,
};

const EMPTY_SETTINGS: OwnerSettings = {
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
  cloudinaryCloudName: '',
  cloudinaryUploadPreset: '',
};

const EMPTY_SUMMARY: OwnerStoreSummary = {
  todayOrdersCount: 0,
  confirmedRevenueInr: 0,
  pendingHoldsCount: 0,
  mostWishlisted: [],
};

function formatHoldCountdown(expiresAtIso: string, nowMs: number): {
  label: string;
  expired: boolean;
} {
  const diffMs = new Date(expiresAtIso).getTime() - nowMs;
  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return { label: 'Expired (awaiting release)', expired: true };
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return { label: `${hours}h ${minutes}m remaining`, expired: false };
  }
  return { label: `${Math.max(1, minutes)}m remaining`, expired: false };
}

function buildCustomerUpdateWhatsappHref(booking: BookingRecord): string | null {
  const digits = (booking.customerPhone || '').replace(/\D/g, '');
  if (!digits) return null;
  const waDigits = digits.length === 10 ? `91${digits}` : digits;

  const itemSummary = booking.items
    .map((item) => `• ${item.titleSnapshot} × ${item.quantity}`)
    .join('\n');

  let message = '';
  if (booking.status === 'Delivered / Received' || booking.status === 'Completed') {
    message = [
      `Namaste ${booking.customerName}!`,
      `Your Chandhamama Sarees & Dresses order (${booking.bookingRef}) is marked Delivered / Received.`,
      itemSummary,
      `We hope you love your outfit! Whenever you are ready, you can share a Verified Purchase review in Track Bookings on our website using your mobile number.`,
    ].join('\n\n');
  } else {
    message = [
      `Namaste ${booking.customerName}!`,
      `Good news — your Chandhamama Sarees & Dresses booking (${booking.bookingRef}) is CONFIRMED (${booking.deliveryMode}${
        booking.deliveryArea ? ` · ${booking.deliveryArea}` : ''
      }).`,
      itemSummary,
      `Total: ₹${booking.totalAmountInr.toLocaleString('en-IN')}`,
      `Please reply here if you would like to coordinate pickup timing or delivery.`,
    ].join('\n\n');
  }

  return `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;
}

export function OwnerStudioModal({
  open,
  onClose,
  onDataChanged,
  onNewCountUpdate,
}: OwnerStudioModalProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<'bookings' | 'products' | 'settings'>(
    'bookings',
  );
  const [bookingStatusFilter, setBookingStatusFilter] = useState<
    'All' | 'Pending' | 'Confirmed' | 'Delivered / Received'
  >('All');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [newBookingsCount, setNewBookingsCount] = useState(0);
  const [whatsappCloudConfigured, setWhatsappCloudConfigured] = useState(false);
  const [summary, setSummary] = useState<OwnerStoreSummary>(EMPTY_SUMMARY);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settingsForm, setSettingsForm] = useState<OwnerSettings>(EMPTY_SETTINGS);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [closeupInput, setCloseupInput] = useState('');
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaCharge, setNewAreaCharge] = useState('0');
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [busyStockKey, setBusyStockKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => window.clearInterval(id);
  }, [open]);

  const loadDashboard = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authFetch('/api/owner/dashboard');
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Access denied.');
        setLoading(false);
        return;
      }
      setNewBookingsCount(data.newBookingsCount ?? 0);
      onNewCountUpdate(data.newBookingsCount ?? 0);
      setWhatsappCloudConfigured(Boolean(data.whatsappCloudConfigured));
      setSummary(data.summary || EMPTY_SUMMARY);
      setBookings(data.bookings || []);
      setProducts(data.products || []);
      setSettingsForm({ ...EMPTY_SETTINGS, ...(data.settings || {}) });
    } catch {
      setErrorMsg('Unable to reach Owner Studio right now.');
    } finally {
      setLoading(false);
    }
  }, [onNewCountUpdate]);

  useEffect(() => {
    if (open && authReady && user) {
      void loadDashboard();
    }
  }, [open, authReady, user, loadDashboard]);

  if (!open) return null;

  const normalizePreviewUrl = (raw: string): string => {
    const trimmed = raw.trim();
    const driveFileMatch = trimmed.match(
      /^https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
    );
    if (driveFileMatch) {
      return `https://lh3.googleusercontent.com/d/${driveFileMatch[1]}`;
    }
    const driveOpenMatch = trimmed.match(
      /^https?:\/\/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/,
    );
    if (driveOpenMatch) {
      return `https://lh3.googleusercontent.com/d/${driveOpenMatch[1]}`;
    }
    return trimmed;
  };

  const cloudinaryReady = Boolean(
    settingsForm.cloudinaryCloudName.trim() &&
      settingsForm.cloudinaryUploadPreset.trim(),
  );

  const uploadToCloudinary = async (
    file: File,
    resourceType: 'image' | 'video',
  ): Promise<string> => {
    const cloudName = settingsForm.cloudinaryCloudName.trim();
    const uploadPreset = settingsForm.cloudinaryUploadPreset.trim();
    if (!cloudName || !uploadPreset) {
      throw new Error(
        'Please save your Cloudinary Cloud Name and Unsigned Upload Preset in Shop Info & Policies first, or paste a permanent https:// image URL.',
      );
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(cloudName)) {
      throw new Error(
        `Cloudinary Cloud Name "${cloudName}" cannot contain dots or spaces. Open Cloudinary → Programmable Media → Dashboard and copy the exact "Cloud name" (e.g. dxxxxxx).`,
      );
    }
    const res = await authFetch('/api/owner/cloudinary-upload', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-Resource-Type': resourceType,
        'X-File-Name': encodeURIComponent(file.name),
        'X-Cloud-Name': cloudName,
        'X-Upload-Preset': uploadPreset,
      },
      body: file,
    });
    const data = await res.json();
    if (!res.ok || !data.secure_url) {
      throw new Error(data.error || 'Cloud upload failed.');
    }
    return data.secure_url as string;
  };

  const handleFileUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field:
      | 'mainImageUrl'
      | 'closeup'
      | 'drapeVideoUrl'
      | 'ownerPhotoUrl'
      | 'shopfrontPhotoUrl'
      | `variant:${string}`,
    resourceType: 'image' | 'video' = 'image',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setUploadingField(field);
    try {
      const url = await uploadToCloudinary(file, resourceType);
      if (field === 'mainImageUrl') {
        setProductForm((prev) => ({ ...prev, mainImageUrl: url }));
      } else if (field === 'drapeVideoUrl') {
        setProductForm((prev) => ({ ...prev, drapeVideoUrl: url }));
      } else if (field === 'closeup') {
        setProductForm((prev) => ({
          ...prev,
          closeupImageUrls: [...prev.closeupImageUrls, url].slice(0, 6),
        }));
      } else if (field === 'ownerPhotoUrl') {
        setSettingsForm((prev) => ({ ...prev, ownerPhotoUrl: url }));
      } else if (field === 'shopfrontPhotoUrl') {
        setSettingsForm((prev) => ({ ...prev, shopfrontPhotoUrl: url }));
      } else if (field.startsWith('variant:')) {
        const variantId = field.slice('variant:'.length);
        setProductForm((prev) => ({
          ...prev,
          colorVariants: prev.colorVariants.map((v) =>
            v.id === variantId ? { ...v, imageUrl: url } : v,
          ),
        }));
      }
      setStatusNotice('Uploaded to permanent cloud storage.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingField(null);
    }
  };

  const totalVariantStock = productForm.colorVariants.reduce(
    (sum, v) => sum + Math.max(0, Math.round(Number(v.stockQuantity) || 0)),
    0,
  );

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusNotice('');
    setSaving(true);
    try {
      const hasVariants = productForm.colorVariants.length > 0;
      const payload = {
        title: productForm.title,
        category: productForm.category,
        priceInr: Number(productForm.priceInr),
        stockQuantity: hasVariants
          ? totalVariantStock
          : Number(productForm.stockQuantity),
        description: productForm.description,
        mainImageUrl: productForm.mainImageUrl || null,
        closeupImageUrls: productForm.closeupImageUrls,
        colorVariants: productForm.colorVariants.map((v) => ({
          id: v.id,
          name: v.name.trim(),
          hex: v.hex,
          imageUrl: v.imageUrl.trim(),
          stockQuantity: Math.max(0, Math.round(Number(v.stockQuantity) || 0)),
        })),
        drapeVideoUrl: productForm.drapeVideoUrl || null,
        isActive: productForm.isActive,
      };
      const isEditing = productForm.id !== null;
      const res = await authFetch(
        isEditing
          ? `/api/owner/products/${productForm.id}`
          : '/api/owner/products',
        {
          method: isEditing ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not save outfit.');
        setSaving(false);
        return;
      }
      setProductForm(EMPTY_PRODUCT_FORM);
      setStatusNotice(isEditing ? 'Outfit updated.' : 'Outfit published to storefront.');
      await loadDashboard();
      onDataChanged();
    } catch {
      setErrorMsg('Failed to save outfit.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    setErrorMsg('');
    setStatusNotice('');
    try {
      const res = await authFetch(`/api/owner/products/${productId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not remove outfit.');
        return;
      }
      setStatusNotice(
        data.archived
          ? 'Outfit has booking history, so it was hidden from the storefront.'
          : 'Outfit deleted.',
      );
      await loadDashboard();
      onDataChanged();
    } catch {
      setErrorMsg('Failed to remove outfit.');
    }
  };

  const handleBookingStatus = async (
    bookingId: number,
    status: 'Confirmed' | 'Delivered / Received' | 'Cancelled',
  ) => {
    setErrorMsg('');
    setStatusNotice('');
    try {
      const res = await authFetch(`/api/owner/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to update booking.');
        return;
      }
      setStatusNotice(`Booking marked ${status}.`);
      await loadDashboard();
      onDataChanged();
    } catch {
      setErrorMsg('Failed to update booking status.');
    }
  };

  const handleQuickStockAdjust = async (
    productId: number,
    opts: { colorVariantId?: string | null; delta?: number; markSoldOut?: boolean },
  ) => {
    const lockKey = `${productId}::${opts.colorVariantId || 'base'}`;
    setErrorMsg('');
    setStatusNotice('');
    setBusyStockKey(lockKey);
    try {
      const res = await authFetch(`/api/owner/products/${productId}/stock`, {
        method: 'PATCH',
        body: JSON.stringify(opts),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update stock.');
        return;
      }
      if (data.product) {
        setProducts((prev) =>
          prev.map((p) => (p.id === productId ? data.product : p)),
        );
      }
      setStatusNotice(
        opts.markSoldOut
          ? 'Marked sold out for new shoppers.'
          : 'Walk-in stock quantity updated.',
      );
      await loadDashboard();
      onDataChanged();
    } catch {
      setErrorMsg('Failed to update stock right now.');
    } finally {
      setBusyStockKey(null);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusNotice('');
    setSaving(true);
    try {
      const res = await authFetch('/api/owner/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not save shop settings.');
        setSaving(false);
        return;
      }
      setStatusNotice('Shop details and policies saved.');
      await loadDashboard();
      onDataChanged();
    } catch {
      setErrorMsg('Failed to save shop settings.');
    } finally {
      setSaving(false);
    }
  };

  const addDeliveryArea = () => {
    const trimmed = newAreaName.trim();
    if (!trimmed) return;
    const rule: DeliveryAreaRule = {
      name: trimmed,
      chargeInr: Math.max(0, Math.round(Number(newAreaCharge) || 0)),
    };
    setSettingsForm((prev) => ({
      ...prev,
      deliveryAreas: [
        ...prev.deliveryAreas.filter(
          (a) => a.name.toLowerCase() !== trimmed.toLowerCase(),
        ),
        rule,
      ],
    }));
    setNewAreaName('');
    setNewAreaCharge('0');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E2224]/60 dark:bg-[#071314]/80 backdrop-blur-[2px] flex items-center justify-center p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Owner Studio"
    >
      <div className="w-full md:max-w-5xl h-full md:h-[90vh] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] md:rounded-2xl border border-[#DFD3BE] dark:border-[#D4844A]/45 flex flex-col overflow-hidden shadow-2xl">
        {/* Studio Header */}
        <div className="px-5 py-4 bg-[#FFFDF9] dark:bg-[#153033] border-b border-[#DFD3BE] dark:border-[#24474B] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="font-display text-2xl font-semibold text-[#134E52] dark:text-[#D4844A] truncate">
              Owner Studio
            </h2>
            {user && !errorMsg && (
              <span className="px-2.5 py-1 rounded-lg bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs font-semibold tabular-nums whitespace-nowrap">
                New ({newBookingsCount})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => void logOut()}
                className="min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] text-xs font-medium text-[#222629] dark:text-[#F5EFE6] hover:bg-[#EFE8DA] dark:hover:bg-[#0E2224] flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center hover:bg-[#EFE8DA] dark:hover:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6]"
              aria-label="Close Owner Studio"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sticky Feedback Bar so errors/successes are never hidden off-screen */}
        {(errorMsg || statusNotice) && (
          <div className="px-5 py-2.5 border-b border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] shrink-0 space-y-1.5">
            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-[#A84A28]/10 dark:bg-[#A84A28]/25 border border-[#A84A28]/30 dark:border-[#F2A388]/35 text-xs sm:text-sm text-[#A84A28] dark:text-[#F2A388] font-medium flex items-center justify-between gap-2">
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg('')}
                  className="text-xs underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}
            {statusNotice && (
              <div className="p-2.5 rounded-xl bg-[#1A6356]/10 dark:bg-[#7ED6C5]/15 border border-[#1A6356]/30 dark:border-[#7ED6C5]/40 text-xs sm:text-sm text-[#1A6356] dark:text-[#7ED6C5] font-medium flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{statusNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusNotice('')}
                  className="text-xs underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}

        {/* Auth Gate or Studio Content */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6">
          {!authReady ? (
            <p className="text-sm text-[#555E63] dark:text-[#B5C7C4]">Checking sign-in status...</p>
          ) : !user ? (
            <div className="max-w-md mx-auto my-12 p-6 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] text-center space-y-4">
              <h3 className="font-display text-2xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
                Store Owner Google Sign-In
              </h3>
              <p className="text-sm text-[#555E63] dark:text-[#B5C7C4]">
                Sign in with the authorized Chandhamama Sarees &amp; Dresses Google
                account to manage outfits, upload real photos, view bookings, and
                edit shop policies.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full min-h-[48px] rounded-xl bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] font-semibold text-sm hover:bg-[#0E3C3F] dark:hover:bg-[#23777C] transition-colors"
              >
                Sign in with Google
              </button>
            </div>
          ) : loading ? (
            <p className="text-sm text-[#555E63] dark:text-[#B5C7C4]">Loading Owner Studio...</p>
          ) : errorMsg && bookings.length === 0 && products.length === 0 ? (
            <div className="max-w-md mx-auto my-10 p-6 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#A84A28]/40 dark:border-[#F2A388]/40 text-center space-y-4">
              <ShieldAlert className="w-8 h-8 text-[#A84A28] dark:text-[#F2A388] mx-auto" />
              <p className="text-sm font-medium text-[#A84A28] dark:text-[#F2A388]">{errorMsg}</p>
              <p className="text-xs text-[#555E63] dark:text-[#B5C7C4]">
                Signed in as: {user.email || 'Unknown account'}
              </p>
              <button
                type="button"
                onClick={() => void logOut()}
                className="min-h-[44px] px-5 rounded-xl border border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] text-sm font-semibold"
              >
                Switch Google Account
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Store Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium text-[#555E63] dark:text-[#B5C7C4]">
                    <span>Today&apos;s Orders</span>
                    <ShoppingBag className="w-4 h-4 text-[#134E52] dark:text-[#D4844A]" />
                  </div>
                  <p className="font-display text-2xl font-bold text-[#222629] dark:text-[#F5EFE6] tabular-nums">
                    {summary.todayOrdersCount}
                  </p>
                  <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4] tabular-nums">
                    {summary.pendingHoldsCount} active 24h hold{summary.pendingHoldsCount === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium text-[#555E63] dark:text-[#B5C7C4]">
                    <span>Confirmed Revenue</span>
                    <TrendingUp className="w-4 h-4 text-[#1A6356] dark:text-[#7ED6C5]" />
                  </div>
                  <p className="font-display text-2xl font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                    ₹{summary.confirmedRevenueInr.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4]">
                    Confirmed &amp; Delivered orders
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#555E63] dark:text-[#B5C7C4]">
                    <span>Most Wishlisted Outfits</span>
                    <Heart className="w-4 h-4 text-[#B86B35] dark:text-[#D4844A]" />
                  </div>
                  {summary.mostWishlisted.length === 0 ? (
                    <p className="text-xs text-[#555E63] dark:text-[#B5C7C4] pt-1">
                      Shopper wishlist saves will appear here automatically.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {summary.mostWishlisted.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate font-medium text-[#222629] dark:text-[#F5EFE6]">
                            {item.title}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#134E52] dark:text-[#D4844A] tabular-nums shrink-0">
                            <Heart className="w-3 h-3 fill-current" />
                            <span>{item.wishlistCount}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Status Banners */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] text-xs">
                <div className="flex items-center gap-2 text-[#222629] dark:text-[#F5EFE6]">
                  <Bell className="w-4 h-4 text-[#134E52] dark:text-[#D4844A] shrink-0" />
                  <span>
                    {whatsappCloudConfigured
                      ? 'WhatsApp Cloud API automatic booking alerts are active.'
                      : settingsForm.whatsappNumber
                      ? 'Customer WhatsApp booking button is active. For automatic background alerts, add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Secrets.'
                      : 'WhatsApp alerts: save your WhatsApp Number in Shop Info & Policies, and optionally add WHATSAPP_ACCESS_TOKEN & WHATSAPP_PHONE_NUMBER_ID in Secrets.'}
                  </span>
                </div>
                <span className="text-[#555E63] dark:text-[#B5C7C4]">Owner: {user.email}</span>
              </div>

              {/* Owner Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-[#DFD3BE] dark:border-[#24474B] pb-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                    activeTab === 'bookings'
                      ? 'bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9]'
                      : 'bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] text-[#222629] dark:text-[#F5EFE6]'
                  }`}
                >
                  Bookings · New ({newBookingsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                    activeTab === 'products'
                      ? 'bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9]'
                      : 'bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] text-[#222629] dark:text-[#F5EFE6]'
                  }`}
                >
                  Outfits &amp; Cloud Photos ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                    activeTab === 'settings'
                      ? 'bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9]'
                      : 'bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] text-[#222629] dark:text-[#F5EFE6]'
                  }`}
                >
                  Shop Info &amp; Policies
                </button>
              </div>

              {/* TAB 1: BOOKINGS */}
              {activeTab === 'bookings' && (() => {
                const filteredBookings = bookings.filter((b) => {
                  if (bookingStatusFilter === 'All') return true;
                  if (bookingStatusFilter === 'Delivered / Received') {
                    return (
                      b.status === 'Delivered / Received' ||
                      b.status === 'Completed'
                    );
                  }
                  return b.status === bookingStatusFilter;
                });

                const filterTabs: {
                  key: 'All' | 'Pending' | 'Confirmed' | 'Delivered / Received';
                  label: string;
                  count: number;
                }[] = [
                  { key: 'All', label: 'All', count: bookings.length },
                  {
                    key: 'Pending',
                    label: 'Pending Holds',
                    count: bookings.filter((b) => b.status === 'Pending').length,
                  },
                  {
                    key: 'Confirmed',
                    label: 'Confirmed',
                    count: bookings.filter((b) => b.status === 'Confirmed').length,
                  },
                  {
                    key: 'Delivered / Received',
                    label: 'Delivered / Received',
                    count: bookings.filter(
                      (b) =>
                        b.status === 'Delivered / Received' ||
                        b.status === 'Completed',
                    ).length,
                  },
                ];

                return (
                <div className="space-y-4">
                  {bookings.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {filterTabs.map((ft) => (
                        <button
                          key={ft.key}
                          type="button"
                          onClick={() => setBookingStatusFilter(ft.key)}
                          className={`min-h-[38px] px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                            bookingStatusFilter === ft.key
                              ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9]'
                              : 'bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] text-[#555E63] dark:text-[#B5C7C4] hover:border-[#B86B35] dark:hover:border-[#D4844A]'
                          }`}
                        >
                          {ft.label} ({ft.count})
                        </button>
                      ))}
                    </div>
                  )}

                  {bookings.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] text-center text-sm text-[#555E63] dark:text-[#B5C7C4]">
                      No bookings yet. New customer bookings will appear here and trigger
                      WhatsApp alerts.
                    </div>
                  ) : filteredBookings.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] text-center text-sm text-[#555E63] dark:text-[#B5C7C4]">
                      No bookings match the &ldquo;{bookingStatusFilter}&rdquo; filter.
                    </div>
                  ) : (
                    filteredBookings.map((booking) => {
                      const countdown =
                        booking.status === 'Pending'
                          ? formatHoldCountdown(booking.expiresAt, nowMs)
                          : null;
                      const waUpdateHref =
                        booking.status === 'Confirmed' ||
                        booking.status === 'Delivered / Received' ||
                        booking.status === 'Completed'
                          ? buildCustomerUpdateWhatsappHref(booking)
                          : null;

                      return (
                      <div
                        key={booking.bookingRef}
                        className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 text-xs text-[#555E63] dark:text-[#B5C7C4]">
                              <span className="font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                                {booking.bookingRef}
                              </span>
                              <span>·</span>
                              <span>
                                {new Date(booking.createdAt).toLocaleString('en-IN')}
                              </span>
                            </div>
                            <p className="mt-1 font-semibold text-[#222629] dark:text-[#F5EFE6]">
                              {booking.customerName} —{' '}
                              <span className="tabular-nums">
                                {booking.customerPhone}
                              </span>
                            </p>
                            <p className="text-xs text-[#555E63] dark:text-[#B5C7C4] mt-0.5">
                              {booking.deliveryMode}
                              {booking.deliveryArea ? ` (${booking.deliveryArea})` : ''}
                              {booking.deliveryAddress ? ` · ${booking.deliveryAddress}` : ''}
                            </p>
                          </div>

                          <div className="text-right">
                            <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#EFE8DA] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] border border-[#DFD3BE] dark:border-[#24474B]">
                              Status: {booking.status}
                            </span>
                            <p className="mt-1 text-lg font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                              ₹{booking.totalAmountInr.toLocaleString('en-IN')}
                            </p>
                          </div>
                        </div>

                        <div className="text-xs text-[#222629] dark:text-[#F5EFE6] bg-[#F8F4EC] dark:bg-[#0E2224] border border-transparent dark:border-[#24474B] rounded-xl p-3 space-y-1">
                          {booking.items.map((item, idx) => (
                            <div
                              key={`${item.productId}-${item.colorVariantId || idx}`}
                              className="flex justify-between gap-2 items-center"
                            >
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                {item.colorHex && (
                                  <span
                                    aria-hidden="true"
                                    style={{ backgroundColor: item.colorHex }}
                                    className="w-2.5 h-2.5 rounded-full border border-[#DFD3BE] dark:border-[#24474B] shrink-0"
                                  />
                                )}
                                <span className="truncate">
                                  {item.titleSnapshot} × {item.quantity}
                                </span>
                              </span>
                              <span className="tabular-nums shrink-0">
                                ₹{(item.unitPriceInr * item.quantity).toLocaleString('en-IN')}
                              </span>
                            </div>
                          ))}
                          {booking.notes && (
                            <p className="pt-1 text-[#555E63] dark:text-[#B5C7C4]">
                              Note: {booking.notes}
                            </p>
                          )}
                          {countdown && (
                            <div className="pt-1.5 flex flex-wrap items-center gap-1.5 font-semibold text-[#9A5B13] dark:text-[#F0B982] tabular-nums">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                24h Hold: {countdown.label}
                              </span>
                              <span className="font-normal text-[#555E63] dark:text-[#B5C7C4]">
                                ({new Date(booking.expiresAt).toLocaleString('en-IN')})
                              </span>
                            </div>
                          )}
                        </div>

                        {booking.id && (
                          <div className="flex flex-wrap gap-2">
                            {booking.status === 'Pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleBookingStatus(booking.id!, 'Confirmed')
                                  }
                                  className="min-h-[44px] px-4 rounded-xl bg-[#1A6356] text-[#FFFDF9] text-xs font-semibold whitespace-nowrap"
                                >
                                  Confirm &amp; Deduct Stock
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleBookingStatus(booking.id!, 'Cancelled')
                                  }
                                  className="min-h-[44px] px-4 rounded-xl border border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] text-xs font-semibold whitespace-nowrap"
                                >
                                  Cancel Hold
                                </button>
                              </>
                            )}
                            {booking.status === 'Confirmed' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleBookingStatus(
                                      booking.id!,
                                      'Delivered / Received',
                                    )
                                  }
                                  className="min-h-[44px] px-4 rounded-xl bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs font-semibold whitespace-nowrap"
                                >
                                  Mark Delivered / Received
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleBookingStatus(booking.id!, 'Cancelled')
                                  }
                                  className="min-h-[44px] px-4 rounded-xl border border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] text-xs font-semibold whitespace-nowrap"
                                >
                                  Cancel &amp; Restore Stock
                                </button>
                              </>
                            )}
                            {waUpdateHref && (
                              <a
                                href={waUpdateHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[44px] px-4 rounded-xl bg-[#1A6356] hover:bg-[#144E44] text-[#FFFDF9] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <MessageCircle className="w-4 h-4 shrink-0" />
                                <span>Send WhatsApp Update</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                      );
                    })
                  )}
                </div>
                );
              })()}

              {/* TAB 2: PRODUCTS & CLOUD MEDIA */}
              {activeTab === 'products' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSaveProduct}
                    className="lg:col-span-5 p-5 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
                        {productForm.id ? 'Edit Outfit' : 'Add New Outfit'}
                      </h3>
                      {productForm.id && (
                        <button
                          type="button"
                          onClick={() => setProductForm(EMPTY_PRODUCT_FORM)}
                          className="text-xs text-[#134E52] dark:text-[#D4844A] underline"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    {!cloudinaryReady ? (
                      <div className="text-xs text-[#A84A28] dark:text-[#F2A388] bg-[#A84A28]/10 dark:bg-[#A84A28]/25 border border-[#A84A28]/25 dark:border-[#F2A388]/35 p-3 rounded-xl space-y-2">
                        <p className="font-semibold">
                          Direct file upload needs free Cloudinary settings first.
                        </p>
                        <p className="text-[#222629] dark:text-[#F5EFE6]">
                          Paste your Cloudinary Cloud Name &amp; Unsigned Upload Preset in
                          Shop Info &amp; Policies, or paste any public{' '}
                          <span className="font-mono">https://</span> or Google Drive
                          photo link below.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('settings')}
                          className="min-h-[36px] px-3 rounded-lg bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] font-semibold text-xs"
                        >
                          Open Cloud Storage Settings
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4] bg-[#EFE8DA] dark:bg-[#0E2224] border border-transparent dark:border-[#24474B] p-2.5 rounded-lg">
                        Photos and drape videos upload to your Cloudinary account, then
                        click <strong>{productForm.id ? 'Save Changes' : 'Publish Outfit'}</strong> below to show them in the shop.
                      </p>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        required
                        value={productForm.title}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, title: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="col-span-1">
                        <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                          Category
                        </label>
                        <select
                          value={productForm.category}
                          onChange={(e) =>
                            setProductForm((p) => ({
                              ...p,
                              category: e.target.value as ProductCategory,
                            }))
                          }
                          className="w-full min-h-[44px] px-2 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-xs focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                        >
                          <option value="Sarees">Sarees</option>
                          <option value="Chudidar Sets">Chudidar Sets</option>
                          <option value="Tops">Tops</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={productForm.priceInr}
                          onChange={(e) =>
                            setProductForm((p) => ({ ...p, priceInr: e.target.value }))
                          }
                          className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm tabular-nums focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                          {productForm.colorVariants.length > 0 ? 'Total Qty' : 'Stock Qty'}
                        </label>
                        <input
                          type="number"
                          required
                          min={0}
                          disabled={productForm.colorVariants.length > 0}
                          value={
                            productForm.colorVariants.length > 0
                              ? String(totalVariantStock)
                              : productForm.stockQuantity
                          }
                          onChange={(e) =>
                            setProductForm((p) => ({
                              ...p,
                              stockQuantity: e.target.value,
                            }))
                          }
                          className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm tabular-nums focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A] disabled:opacity-65"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        value={productForm.description}
                        onChange={(e) =>
                          setProductForm((p) => ({ ...p, description: e.target.value }))
                        }
                        className="w-full p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>

                    {/* Main Photo */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6]">
                        Real Main Photo (URL or Cloud Upload)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="https://..."
                          value={productForm.mainImageUrl}
                          onChange={(e) =>
                            setProductForm((p) => ({
                              ...p,
                              mainImageUrl: normalizePreviewUrl(e.target.value),
                            }))
                          }
                          className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-xs focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                        />
                        <label
                          className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
                            cloudinaryReady
                              ? 'border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] cursor-pointer'
                              : 'border-[#DFD3BE] dark:border-[#24474B] text-[#555E63] dark:text-[#B5C7C4] cursor-pointer opacity-75'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingField === 'mainImageUrl' ? '...' : 'Upload'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => void handleFileUpload(e, 'mainImageUrl')}
                          />
                        </label>
                      </div>
                      {productForm.mainImageUrl && (
                        <div className="flex items-center gap-3 p-2 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224]">
                          <img
                            src={optimizeCloudinaryImageUrl(
                              normalizePreviewUrl(productForm.mainImageUrl),
                              500,
                            )}
                            alt="Main preview"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setErrorMsg(
                                'Preview could not load that URL. Make sure the image link is public.',
                              )
                            }
                            className="w-16 h-16 rounded-lg object-cover border border-[#DFD3BE] dark:border-[#24474B] shrink-0"
                          />
                          <p className="text-[11px] text-[#1A6356] dark:text-[#7ED6C5] font-medium">
                            Photo ready — click{' '}
                            <strong>
                              {productForm.id ? 'Save Changes' : 'Publish Outfit'}
                            </strong>{' '}
                            to update the shop.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Zari & Border Close-ups */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6]">
                        Zari &amp; Border Close-up Photos
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="Paste close-up https:// URL"
                          value={closeupInput}
                          onChange={(e) => setCloseupInput(e.target.value)}
                          className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-xs focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!closeupInput.trim()) return;
                            setProductForm((p) => ({
                              ...p,
                              closeupImageUrls: [
                                ...p.closeupImageUrls,
                                closeupInput.trim(),
                              ].slice(0, 6),
                            }));
                            setCloseupInput('');
                          }}
                          className="min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] text-[#222629] dark:text-[#F5EFE6] text-xs font-semibold"
                        >
                          Add URL
                        </button>
                        <label className="min-h-[44px] px-3 rounded-xl border border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingField === 'closeup' ? '...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => void handleFileUpload(e, 'closeup')}
                          />
                        </label>
                      </div>
                      {productForm.closeupImageUrls.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {productForm.closeupImageUrls.map((url, idx) => (
                            <span
                              key={`${url}-${idx}`}
                              className="inline-flex items-center gap-1.5 text-[11px] bg-[#EFE8DA] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] border border-transparent dark:border-[#24474B] px-2 py-1 rounded-md"
                            >
                              Close-up {idx + 1}
                              <button
                                type="button"
                                onClick={() =>
                                  setProductForm((p) => ({
                                    ...p,
                                    closeupImageUrls: p.closeupImageUrls.filter(
                                      (_, i) => i !== idx,
                                    ),
                                  }))
                                }
                                className="text-[#134E52] dark:text-[#D4844A]"
                                aria-label="Remove close-up"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Optional Color Variants */}
                    <div className="space-y-2.5 pt-2 border-t border-[#DFD3BE] dark:border-[#24474B]">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <label className="block text-xs font-semibold text-[#222629] dark:text-[#F5EFE6]">
                            Color Variants (Optional)
                          </label>
                          <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4]">
                            Add shades with separate photos and stock counts.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setProductForm((p) => ({
                              ...p,
                              colorVariants: [
                                ...p.colorVariants,
                                makeEmptyColorVariant(),
                              ],
                            }))
                          }
                          className="min-h-[38px] px-3 rounded-xl border border-[#134E52] dark:border-[#D4844A]/65 bg-[#F8F4EC] dark:bg-[#0E2224] text-[#134E52] dark:text-[#D4844A] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#EFE8DA] dark:hover:bg-[#1C3D41] whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Color</span>
                        </button>
                      </div>

                      {productForm.colorVariants.length > 0 && (
                        <div className="space-y-2.5">
                          {productForm.colorVariants.map((variant, vIdx) => (
                            <div
                              key={variant.id}
                              className="p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-[#134E52] dark:text-[#D4844A]">
                                  Color {vIdx + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProductForm((p) => ({
                                      ...p,
                                      colorVariants: p.colorVariants.filter(
                                        (v) => v.id !== variant.id,
                                      ),
                                    }))
                                  }
                                  className="text-[11px] font-medium text-[#A84A28] dark:text-[#F2A388] hover:underline"
                                >
                                  Remove
                                </button>
                              </div>

                              <div className="grid grid-cols-12 gap-2 items-center">
                                <div className="col-span-2 flex items-center justify-center">
                                  <input
                                    type="color"
                                    aria-label={`Color ${vIdx + 1} swatch`}
                                    value={variant.hex}
                                    onChange={(e) =>
                                      setProductForm((p) => ({
                                        ...p,
                                        colorVariants: p.colorVariants.map((v) =>
                                          v.id === variant.id
                                            ? { ...v, hex: e.target.value }
                                            : v,
                                        ),
                                      }))
                                    }
                                    className="w-9 h-9 rounded-full border border-[#DFD3BE] dark:border-[#24474B] bg-transparent cursor-pointer p-0.5"
                                  />
                                </div>
                                <div className="col-span-7">
                                  <input
                                    type="text"
                                    required
                                    maxLength={60}
                                    placeholder="e.g. Peacock Teal"
                                    value={variant.name}
                                    onChange={(e) =>
                                      setProductForm((p) => ({
                                        ...p,
                                        colorVariants: p.colorVariants.map((v) =>
                                          v.id === variant.id
                                            ? { ...v, name: e.target.value }
                                            : v,
                                        ),
                                      }))
                                    }
                                    className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-xs focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                                  />
                                </div>
                                <div className="col-span-3">
                                  <input
                                    type="number"
                                    required
                                    min={0}
                                    max={1000}
                                    aria-label={`Color ${vIdx + 1} stock`}
                                    placeholder="Qty"
                                    value={variant.stockQuantity}
                                    onChange={(e) =>
                                      setProductForm((p) => ({
                                        ...p,
                                        colorVariants: p.colorVariants.map((v) =>
                                          v.id === variant.id
                                            ? { ...v, stockQuantity: e.target.value }
                                            : v,
                                        ),
                                      }))
                                    }
                                    className="w-full min-h-[40px] px-2 rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-xs tabular-nums focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                                  />
                                </div>
                              </div>

                              <div className="flex gap-2 items-center">
                                {variant.imageUrl && (
                                  <img
                                    src={optimizeCloudinaryImageUrl(
                                      normalizePreviewUrl(variant.imageUrl),
                                      500,
                                    )}
                                    alt={variant.name || `Color ${vIdx + 1}`}
                                    referrerPolicy="no-referrer"
                                    className="w-10 h-10 rounded-lg object-cover border border-[#DFD3BE] dark:border-[#24474B] shrink-0"
                                  />
                                )}
                                <input
                                  type="url"
                                  placeholder="Color photo https:// URL"
                                  value={variant.imageUrl}
                                  onChange={(e) =>
                                    setProductForm((p) => ({
                                      ...p,
                                      colorVariants: p.colorVariants.map((v) =>
                                        v.id === variant.id
                                          ? {
                                              ...v,
                                              imageUrl: normalizePreviewUrl(
                                                e.target.value,
                                              ),
                                            }
                                          : v,
                                      ),
                                    }))
                                  }
                                  className="flex-1 min-w-0 min-h-[40px] px-2.5 rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-xs focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                                />
                                <label className="min-h-[40px] px-2.5 rounded-lg border border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0">
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>
                                    {uploadingField === `variant:${variant.id}`
                                      ? '...'
                                      : 'Upload'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) =>
                                      void handleFileUpload(
                                        e,
                                        `variant:${variant.id}`,
                                      )
                                    }
                                  />
                                </label>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Optional Drape Video */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6]">
                        Optional Short Drape Video
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="https://... (mp4/webm)"
                          value={productForm.drapeVideoUrl}
                          onChange={(e) =>
                            setProductForm((p) => ({
                              ...p,
                              drapeVideoUrl: e.target.value,
                            }))
                          }
                          className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-xs focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                        />
                        <label className="min-h-[44px] px-3 rounded-xl border border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0">
                          <Film className="w-3.5 h-3.5" />
                          <span>
                            {uploadingField === 'drapeVideoUrl' ? '...' : 'Video'}
                          </span>
                          <input
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={(e) =>
                              void handleFileUpload(e, 'drapeVideoUrl', 'video')
                            }
                          />
                        </label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full min-h-[48px] rounded-xl bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] font-semibold text-sm hover:bg-[#0E3C3F] dark:hover:bg-[#23777C] disabled:opacity-60"
                    >
                      {saving
                        ? 'Saving...'
                        : productForm.id
                        ? 'Save Changes'
                        : 'Publish Outfit'}
                    </button>
                  </form>

                  {/* Product Inventory List with Quick Walk-In Stock Controls */}
                  <div className="lg:col-span-7 space-y-3">
                    {products.map((prod) => {
                      const hasVariants = Boolean(
                        prod.colorVariants && prod.colorVariants.length > 0,
                      );
                      const baseKey = `${prod.id}::base`;
                      const baseBusy = busyStockKey === baseKey;

                      return (
                        <div
                          key={prod.id}
                          className="p-3.5 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] space-y-3"
                        >
                          <div className="flex gap-3.5 items-start">
                            <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-[#DFD3BE] dark:border-[#24474B] bg-[#EFE8DA] dark:bg-[#102629]">
                              {prod.mainImageUrl ? (
                                <img
                                  src={optimizeCloudinaryImageUrl(
                                    prod.mainImageUrl,
                                    500,
                                  )}
                                  alt={prod.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <RealPhotoPlaceholder label="No photo" compact />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-[#555E63] dark:text-[#B5C7C4] tabular-nums">
                                {prod.category} · Stock: {prod.stockQuantity} ·
                                Reserved: {prod.reservedQuantity} · Avail:{' '}
                                {prod.availableQuantity}
                                {(prod.wishlistCount ?? 0) > 0 && (
                                  <span> · ♥ {prod.wishlistCount}</span>
                                )}
                              </p>
                              <p className="font-semibold text-[#222629] dark:text-[#F5EFE6] truncate">
                                {prod.title}
                              </p>
                              <p className="text-sm font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                                ₹{prod.priceInr.toLocaleString('en-IN')}
                              </p>
                            </div>

                            <div className="flex gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setProductForm({
                                    id: prod.id,
                                    title: prod.title,
                                    category: prod.category,
                                    priceInr: String(prod.priceInr),
                                    stockQuantity: String(prod.stockQuantity),
                                    description: prod.description,
                                    mainImageUrl: prod.mainImageUrl || '',
                                    closeupImageUrls: prod.closeupImageUrls || [],
                                    colorVariants: (prod.colorVariants || []).map(
                                      (v) => ({
                                        id: v.id,
                                        name: v.name,
                                        hex: v.hex,
                                        imageUrl: v.imageUrl || '',
                                        stockQuantity: String(v.stockQuantity),
                                      }),
                                    ),
                                    drapeVideoUrl: prod.drapeVideoUrl || '',
                                    isActive: prod.isActive,
                                  })
                                }
                                className="min-h-[42px] min-w-[42px] rounded-xl border border-[#DFD3BE] dark:border-[#24474B] text-[#222629] dark:text-[#F5EFE6] flex items-center justify-center hover:bg-[#EFE8DA] dark:hover:bg-[#0E2224]"
                                aria-label="Edit outfit"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(prod.id)}
                                className="min-h-[42px] min-w-[42px] rounded-xl border border-[#DFD3BE] dark:border-[#24474B] text-[#A84A28] dark:text-[#F2A388] flex items-center justify-center hover:bg-[#A84A28]/10 dark:hover:bg-[#A84A28]/25"
                                aria-label="Remove outfit"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Quick Walk-In Stock Controls */}
                          {hasVariants ? (
                            <div className="pt-2 border-t border-[#DFD3BE]/70 dark:border-[#24474B] space-y-2">
                              {prod.colorVariants!.map((cv) => {
                                const cvAvail =
                                  cv.availableQuantity ?? cv.stockQuantity;
                                const cvReserved = cv.reservedQuantity ?? 0;
                                const cvKey = `${prod.id}::${cv.id}`;
                                const cvBusy = busyStockKey === cvKey;

                                return (
                                  <div
                                    key={cv.id}
                                    className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE]/70 dark:border-[#24474B]"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        aria-hidden="true"
                                        style={{ backgroundColor: cv.hex }}
                                        className="w-3.5 h-3.5 rounded-full border border-[#DFD3BE] dark:border-[#24474B] shrink-0"
                                      />
                                      <span className="text-xs font-semibold text-[#222629] dark:text-[#F5EFE6] truncate">
                                        {cv.name}
                                      </span>
                                      <span
                                        className={`text-[11px] font-semibold tabular-nums ${
                                          cvAvail > 0
                                            ? 'text-[#1A6356] dark:text-[#7ED6C5]'
                                            : 'text-[#A84A28] dark:text-[#F2A388]'
                                        }`}
                                      >
                                        {cvAvail > 0
                                          ? `Avail ${cvAvail}`
                                          : 'Sold Out'}
                                        {cvReserved > 0
                                          ? ` · Hold ${cvReserved}`
                                          : ''}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        disabled={cvBusy || cvAvail <= 0}
                                        onClick={() =>
                                          void handleQuickStockAdjust(prod.id, {
                                            colorVariantId: cv.id,
                                            delta: -1,
                                          })
                                        }
                                        aria-label={`Decrease ${cv.name} stock`}
                                        className="min-h-[34px] min-w-[34px] rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] flex items-center justify-center hover:border-[#B86B35] dark:hover:border-[#D4844A] disabled:opacity-40"
                                      >
                                        <Minus className="w-3.5 h-3.5" />
                                      </button>
                                      <span className="w-6 text-center text-xs font-bold text-[#222629] dark:text-[#F5EFE6] tabular-nums">
                                        {cv.stockQuantity}
                                      </span>
                                      <button
                                        type="button"
                                        disabled={cvBusy || cv.stockQuantity >= 1000}
                                        onClick={() =>
                                          void handleQuickStockAdjust(prod.id, {
                                            colorVariantId: cv.id,
                                            delta: 1,
                                          })
                                        }
                                        aria-label={`Increase ${cv.name} stock`}
                                        className="min-h-[34px] min-w-[34px] rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] flex items-center justify-center hover:border-[#B86B35] dark:hover:border-[#D4844A] disabled:opacity-40"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={cvBusy || cvAvail <= 0}
                                        onClick={() =>
                                          void handleQuickStockAdjust(prod.id, {
                                            colorVariantId: cv.id,
                                            markSoldOut: true,
                                          })
                                        }
                                        className="min-h-[34px] px-2.5 rounded-lg border border-[#A84A28]/45 dark:border-[#F2A388]/45 text-[#A84A28] dark:text-[#F2A388] text-[11px] font-semibold hover:bg-[#A84A28]/10 disabled:opacity-45 whitespace-nowrap"
                                      >
                                        {cvAvail <= 0 ? 'Sold Out' : 'Mark Sold Out'}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-[#DFD3BE]/70 dark:border-[#24474B] flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`text-xs font-semibold tabular-nums ${
                                  prod.availableQuantity > 0
                                    ? 'text-[#1A6356] dark:text-[#7ED6C5]'
                                    : 'text-[#A84A28] dark:text-[#F2A388]'
                                }`}
                              >
                                {prod.availableQuantity > 0
                                  ? `Available: ${prod.availableQuantity}`
                                  : 'Sold Out'}
                              </span>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={
                                    baseBusy || prod.availableQuantity <= 0
                                  }
                                  onClick={() =>
                                    void handleQuickStockAdjust(prod.id, {
                                      delta: -1,
                                    })
                                  }
                                  aria-label={`Decrease ${prod.title} stock`}
                                  className="min-h-[36px] min-w-[36px] rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] flex items-center justify-center hover:border-[#B86B35] dark:hover:border-[#D4844A] disabled:opacity-40"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-7 text-center text-xs font-bold text-[#222629] dark:text-[#F5EFE6] tabular-nums">
                                  {prod.stockQuantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={
                                    baseBusy || prod.stockQuantity >= 1000
                                  }
                                  onClick={() =>
                                    void handleQuickStockAdjust(prod.id, {
                                      delta: 1,
                                    })
                                  }
                                  aria-label={`Increase ${prod.title} stock`}
                                  className="min-h-[36px] min-w-[36px] rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] flex items-center justify-center hover:border-[#B86B35] dark:hover:border-[#D4844A] disabled:opacity-40"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    baseBusy || prod.availableQuantity <= 0
                                  }
                                  onClick={() =>
                                    void handleQuickStockAdjust(prod.id, {
                                      markSoldOut: true,
                                    })
                                  }
                                  className="min-h-[36px] px-3 rounded-lg border border-[#A84A28]/45 dark:border-[#F2A388]/45 text-[#A84A28] dark:text-[#F2A388] text-xs font-semibold hover:bg-[#A84A28]/10 disabled:opacity-45 whitespace-nowrap"
                                >
                                  {prod.availableQuantity <= 0
                                    ? 'Sold Out'
                                    : 'Mark Sold Out'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: SHOP INFO & POLICIES */}
              {activeTab === 'settings' && (
                <form
                  onSubmit={handleSaveSettings}
                  className="p-5 rounded-2xl bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Owner Name
                      </label>
                      <input
                        type="text"
                        value={settingsForm.ownerName}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, ownerName: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Shop Timings
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 10:00 AM – 8:30 PM (Daily)"
                        value={settingsForm.timingsText}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, timingsText: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Helpline Call Number
                      </label>
                      <input
                        type="tel"
                        placeholder="+91 ..."
                        value={settingsForm.helplinePhone}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            helplinePhone: e.target.value,
                          }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        WhatsApp Number
                      </label>
                      <input
                        type="tel"
                        placeholder="+91 ..."
                        value={settingsForm.whatsappNumber}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            whatsappNumber: e.target.value,
                          }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Owner Photo URL (or Cloud Upload)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={settingsForm.ownerPhotoUrl}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              ownerPhotoUrl: e.target.value,
                            }))
                          }
                          className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-xs focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                        />
                        <label className="min-h-[44px] px-3 rounded-xl border border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] text-xs font-semibold flex items-center cursor-pointer">
                          <span>
                            {uploadingField === 'ownerPhotoUrl' ? '...' : 'Upload'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => void handleFileUpload(e, 'ownerPhotoUrl')}
                          />
                        </label>
                      </div>
                      {settingsForm.ownerPhotoUrl && (
                        <img
                          src={optimizeCloudinaryImageUrl(
                            normalizePreviewUrl(settingsForm.ownerPhotoUrl),
                            500,
                          )}
                          alt="Owner preview"
                          referrerPolicy="no-referrer"
                          className="mt-2 w-16 h-16 rounded-lg object-cover border border-[#DFD3BE] dark:border-[#24474B]"
                        />
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Shopfront Photo URL (or Cloud Upload)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={settingsForm.shopfrontPhotoUrl}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              shopfrontPhotoUrl: normalizePreviewUrl(e.target.value),
                            }))
                          }
                          className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-xs focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                        />
                        <label className="min-h-[44px] px-3 rounded-xl border border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] text-xs font-semibold flex items-center cursor-pointer">
                          <span>
                            {uploadingField === 'shopfrontPhotoUrl' ? '...' : 'Upload'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              void handleFileUpload(e, 'shopfrontPhotoUrl')
                            }
                          />
                        </label>
                      </div>
                      {settingsForm.shopfrontPhotoUrl && (
                        <img
                          src={optimizeCloudinaryImageUrl(
                            normalizePreviewUrl(settingsForm.shopfrontPhotoUrl),
                            500,
                          )}
                          alt="Shopfront preview"
                          referrerPolicy="no-referrer"
                          className="mt-2 w-16 h-16 rounded-lg object-cover border border-[#DFD3BE] dark:border-[#24474B]"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                      Shop Full Address
                    </label>
                    <textarea
                      rows={2}
                      value={settingsForm.addressText}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, addressText: e.target.value }))
                      }
                      className="w-full p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Map Latitude (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 17.3850"
                        value={settingsForm.mapLat}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, mapLat: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Map Longitude (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 78.4867"
                        value={settingsForm.mapLng}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, mapLng: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Google Maps Link (Optional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://maps.google.com/..."
                        value={settingsForm.mapUrl}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, mapUrl: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                  </div>

                  {/* Structured Delivery Areas for Server Pricing */}
                  <div className="p-4 rounded-xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] space-y-3">
                    <p className="text-xs font-semibold text-[#222629] dark:text-[#F5EFE6]">
                      Delivery Areas &amp; Server-Calculated Charges (₹)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        placeholder="Area / Town name"
                        value={newAreaName}
                        onChange={(e) => setNewAreaName(e.target.value)}
                        className="flex-1 min-w-[160px] min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-sm"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Charge ₹"
                        value={newAreaCharge}
                        onChange={(e) => setNewAreaCharge(e.target.value)}
                        className="w-28 min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-sm tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={addDeliveryArea}
                        className="min-h-[44px] px-4 rounded-xl bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs font-semibold flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Area</span>
                      </button>
                    </div>
                    {settingsForm.deliveryAreas.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {settingsForm.deliveryAreas.map((area) => (
                          <span
                            key={area.name}
                            className="inline-flex items-center gap-2 text-xs bg-[#FFFDF9] dark:bg-[#153033] border border-[#DFD3BE] dark:border-[#24474B] text-[#222629] dark:text-[#F5EFE6] px-3 py-1.5 rounded-lg"
                          >
                            {area.name}: ₹{area.chargeInr}
                            <button
                              type="button"
                              onClick={() =>
                                setSettingsForm((s) => ({
                                  ...s,
                                  deliveryAreas: s.deliveryAreas.filter(
                                    (a) => a.name !== area.name,
                                  ),
                                }))
                              }
                              className="text-[#134E52] dark:text-[#D4844A] font-bold"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Policy Texts (All Owner-Fillable) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Delivery Areas Summary
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.deliveryAreasText}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            deliveryAreasText: e.target.value,
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Delivery Charges Policy
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.deliveryChargesText}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            deliveryChargesText: e.target.value,
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Delivery Time Policy
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.deliveryTimeText}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            deliveryTimeText: e.target.value,
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                        Exchange Rules (Version 1 Required Policy)
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.exchangeRulesText}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            exchangeRulesText: e.target.value,
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                      Short Privacy Note
                    </label>
                    <textarea
                      rows={2}
                      value={settingsForm.privacyNoteText}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          privacyNoteText: e.target.value,
                        }))
                      }
                      className="w-full p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                    />
                  </div>

                  {/* Permanent Cloud Storage Credentials */}
                  <div className="p-4 rounded-xl bg-[#EFE8DA] dark:bg-[#0E2224] border border-[#B86B35]/40 dark:border-[#D4844A]/45 space-y-3">
                    <p className="text-xs font-semibold text-[#222629] dark:text-[#F5EFE6]">
                      Permanent Cloud Media Storage (Cloudinary Free Tier: 25 credits/mo free; paid plans apply only if exceeded)
                    </p>
                    <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4]">
                      Copy your exact <strong>Cloud name</strong> from Cloudinary →
                      Programmable Media → Dashboard → <em>Product Environment Credentials</em>{' '}
                      (letters/numbers/hyphens only, no dots like{' '}
                      <span className="font-mono">.0</span> or spaces).
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Exact Cloudinary Cloud Name (e.g. dabc123xy)"
                        value={settingsForm.cloudinaryCloudName}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            cloudinaryCloudName: e.target.value,
                          }))
                        }
                        className="min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Unsigned Upload Preset"
                        value={settingsForm.cloudinaryUploadPreset}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            cloudinaryUploadPreset: e.target.value,
                          }))
                        }
                        className="min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[48px] px-6 rounded-xl bg-[#134E52] dark:bg-[#2A8C92] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] font-semibold text-sm hover:bg-[#0E3C3F] dark:hover:bg-[#23777C] disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Shop Info & Policies'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
