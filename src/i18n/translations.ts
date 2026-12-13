import type { Language, ProductCategory } from '../types/store';

export const CATEGORY_LABELS: Record<
  Language,
  Record<'All' | ProductCategory, { title: string; subtitle: string }>
> = {
  en: {
    All: {
      title: 'All Outfits',
      subtitle: 'Complete boutique rack',
    },
    Sarees: {
      title: 'Sarees',
      subtitle: 'Silk, cotton & handloom weaves',
    },
    'Chudidar Sets': {
      title: 'Chudidar Sets',
      subtitle: 'Unstitched 3-piece materials',
    },
    Tops: {
      title: 'Tops',
      subtitle: 'Daily & festive kurtis',
    },
  },
  te: {
    All: {
      title: 'అన్ని వస్త్రాలు',
      subtitle: 'షాపులోని పూర్తి కలెక్షన్',
    },
    Sarees: {
      title: 'చీరలు',
      subtitle: 'పట్టు, కాటన్ & చేనేత చీరలు',
    },
    'Chudidar Sets': {
      title: 'చుడీదార్ సెట్స్',
      subtitle: 'అన్‌స్టిచ్డ్ డ్రెస్ మెటీరియల్స్',
    },
    Tops: {
      title: 'టాప్స్ & కుర్తీలు',
      subtitle: 'రోజువారీ & పండుగ టాప్స్',
    },
  },
};

export const UI_COPY: Record<
  Language,
  {
    storeName: string;
    brandTitle: string;
    brandSubtitle: string;
    navShop: string;
    navTrack: string;
    navAbout: string;
    navPolicies: string;
    navHelpline: string;
    bag: string;
    heroTag: string;
    heroTitle: string;
    heroSubtitle: string;
    browseAction: string;
    trackAction: string;
    chooseCategory: string;
    chooseCategoryHint: string;
    searchPlaceholder: string;
    showAll: string;
    noOutfitsFound: string;
    noOutfitsHint: string;
    realPhotoMissing: string;
    realPhotoHint: string;
    inStockPieces: (n: number) => string;
    reservedOrOut: string;
    viewDetails: string;
    addToBag: string;
    addedToBag: string;
    mainPhoto: string;
    zariCloseups: string;
    drapeVideo: string;
    noVideoNote: string;
    bookNow: string;
    cartTitle: string;
    cartEmpty: string;
    cartEmptyHint: string;
    subtotal: string;
    deliveryNote: string;
    proceedBooking: string;
    bookingFormTitle: string;
    fullName: string;
    phoneLabel: string;
    deliveryMode: string;
    pickupOption: string;
    homeDeliveryOption: string;
    deliveryArea: string;
    selectArea: string;
    deliveryAddress: string;
    optionalNotes: string;
    confirmBookingBtn: string;
    bookingSubtext: string;
    bookingConfirmedTitle: string;
    bookingRefLabel: string;
    holdExpiresLabel: string;
    serverTotalLabel: string;
    deliveryChargeLabel: string;
    sendBookingWhatsapp: string;
    trackTitle: string;
    trackSubtitle: string;
    trackBtn: string;
    bookingRefPlaceholder: string;
    phonePlaceholder: string;
    statusLabel: string;
    aboutTitle: string;
    aboutSubtitle: string;
    ownerLabel: string;
    shopfrontLabel: string;
    addressLabel: string;
    timingsLabel: string;
    mapLabel: string;
    openInMaps: string;
    notSetByOwner: string;
    policiesTitle: string;
    policiesSubtitle: string;
    deliveryAreasTitle: string;
    deliveryChargesTitle: string;
    deliveryTimeTitle: string;
    exchangeRulesTitle: string;
    privacyNoteTitle: string;
    helplineBarLabel: string;
    callShop: string;
    whatsappShop: string;
    helplineNotSet: string;
    ownerPortalLink: string;
    qtyInBag: (n: number) => string;
    wishlist: string;
    wishlistTitle: string;
    saveWishlist: string;
    savedWishlist: string;
    wishlistEmpty: string;
    wishlistEmptyHint: string;
    moveToBag: string;
    optionalDeliveryToggle: string;
    specFabric: string;
    specBlouse: string;
    specCare: string;
    specSet: string;
    specFit: string;
    specBlouseIncluded: string;
    specSizeLength: string;
    specWashCare: string;
    specHeading: string;
    photoCountLabel: (current: number, total: number) => string;
    badgeNewArrival: string;
    badgeOnlyOneLeft: string;
    filterFabricAll: string;
    filterSilkFestive: string;
    filterCottonDaily: string;
    filterHandloom: string;
    filterWeddingParty: string;
    filterPriceAll: string;
    filterPriceUnder1500: string;
    filterPriceMid: string;
    filterPriceAbove4000: string;
    clearFilters: string;
    familyFooterTitle: string;
    familyFooterSubtitle: string;
    getDirectionsMaps: string;
    confirmedBadgeTag: string;
    marqueeHoldText: string;
    marqueePickupDeliveryText: string;
    marqueeWhatsappActive: (phone: string) => string;
    marqueeWhatsappReady: string;
    heroShopNow: string;
    heroSlideTag1: string;
    heroSlideTitle1: string;
    heroSlideSubtitle1: string;
    heroSlideTag2: string;
    heroSlideTitle2: string;
    heroSlideSubtitle2: string;
    heroSlideTag3: string;
    heroSlideTitle3: string;
    heroSlideSubtitle3: string;
    shopByFabricTitle: string;
    shopByFabricHint: string;
    fabricPattu: string;
    fabricBanaras: string;
    fabricCotton: string;
    fabricChiffon: string;
    fabricFestive: string;
    fabricOfficeWear: string;
    newArrivalsTitle: string;
    newArrivalsSubtitle: string;
    bestSellersTitle: string;
    bestSellersSubtitle: string;
    filterPattuOption: string;
    filterBanarasOption: string;
    filterChiffonOption: string;
    filterOfficeOption: string;
    viewAllCatalog: string;
    switchToDarkMode: string;
    switchToLightMode: string;
    navReviews: string;
    reviewsSectionTitle: string;
    reviewsSectionSubtitle: string;
    customerReviewsHeading: string;
    ratingOutOfFive: string;
    basedOnReviews: (n: number) => string;
    verifiedBuyer: string;
    shopperReview: string;
    writeReviewBtn: string;
    cancelReviewBtn: string;
    reviewRatingLabel: string;
    reviewNameLabel: string;
    reviewNamePlaceholder: string;
    reviewCityLabel: string;
    reviewCityPlaceholder: string;
    reviewOutfitLabel: string;
    reviewGeneralOption: string;
    reviewBookingRefLabel: string;
    reviewBookingRefPlaceholder: string;
    reviewTitleLabel: string;
    reviewTitlePlaceholder: string;
    reviewCommentLabel: string;
    reviewCommentPlaceholder: string;
    submitReviewBtn: string;
    submittingReview: string;
    reviewSuccessMsg: string;
    noProductReviewsTitle: string;
    noProductReviewsHint: string;
    viewReviewedOutfit: string;
    starsLabel: (n: number) => string;
    sizeGuideBtn: string;
    sizeGuideBadge: string;
    colorLabel: string;
    colorShadeCount: (n: number) => string;
    trackPhoneSubtitle: string;
    optionalBookingRefPlaceholder: string;
    alreadyReviewedBadge: string;
    trackToReviewAction: string;
    deliveredReviewUnlockedNote: string;
    askAboutOutfitWhatsapp: string;
    requestRestockWhatsapp: string;
    shareOutfit: string;
    shareCopied: string;
    sortNewest: string;
    sortPriceLow: string;
    sortPriceHigh: string;
    inStockOnlyLabel: string;
    estimatedTotalLabel: string;
    staleCartNotice: string;
    adjustToAvailableBtn: (avail: number) => string;
    soldOutRestockHint: string;
  }
> = {
  en: {
    storeName: 'Chandhamama Sarees & Dresses',
    brandTitle: 'Chandhamama',
    brandSubtitle: 'Sarees & Dresses',
    navShop: 'Shop',
    navTrack: 'Track Booking',
    navAbout: 'About Shop',
    navPolicies: 'Policies',
    navHelpline: 'Helpline',
    bag: 'Bag',
    heroTag: 'Traditional Telugu & Handloom Boutique',
    heroTitle: 'Handpicked sarees, chudidar sets & tops from our family shop',
    heroSubtitle:
      'Scroll easily, inspect real shop photos and border close-ups, reserve a piece for 24 hours without creating an account, or speak with us directly.',
    browseAction: 'Browse Collection',
    trackAction: 'Track Booking',
    chooseCategory: 'Tap a Category',
    chooseCategoryHint: 'Large touch buttons to jump straight to what you need',
    searchPlaceholder: 'Search by saree, cotton, kanchipuram...',
    showAll: 'Show All',
    noOutfitsFound: 'No matching outfits right now',
    noOutfitsHint: 'Try clearing the search or choosing another category.',
    realPhotoMissing: 'Real shop photo pending',
    realPhotoHint: 'Placeholder shown until owner uploads real photo',
    inStockPieces: (n: number) =>
      n === 1 ? 'Only 1 piece left' : `${n} pieces available`,
    reservedOrOut: 'Reserved / Out of Stock',
    viewDetails: 'View Photos & Details',
    addToBag: 'Add to Bag',
    addedToBag: 'Added',
    mainPhoto: 'Main Photo',
    zariCloseups: 'Zari & Border Close-ups',
    drapeVideo: 'Drape Video',
    noVideoNote: 'No drape video uploaded for this piece yet.',
    bookNow: 'Book This Piece',
    cartTitle: 'Your Bag & Online Booking',
    cartEmpty: 'Your bag is empty',
    cartEmptyHint: 'Tap any saree, chudidar set, or top to reserve it for 24 hours.',
    subtotal: 'Items Subtotal',
    deliveryNote: 'Final total & delivery fee are calculated safely on the server.',
    proceedBooking: 'Continue to Booking Details',
    bookingFormTitle: 'Reserve Your Outfits (24-Hour Hold)',
    fullName: 'Your Full Name',
    phoneLabel: '10-Digit Mobile Number',
    deliveryMode: 'How would you like to receive it?',
    pickupOption: 'Store Pickup & Trial (₹0)',
    homeDeliveryOption: 'Home Delivery',
    deliveryArea: 'Delivery Area',
    selectArea: 'Select your area (or choose Pickup)',
    deliveryAddress: 'Full Door Address & Landmark',
    optionalNotes: 'Optional Notes (e.g., preferred visit time)',
    confirmBookingBtn: 'Confirm 24-Hour Reservation',
    bookingSubtext:
      'Reservations stay locked for 24 hours while our store owner confirms stock.',
    bookingConfirmedTitle: 'Booking Reserved for 24 Hours',
    bookingRefLabel: 'Booking Number',
    holdExpiresLabel: '24-Hour Hold Expires',
    serverTotalLabel: 'Verified Total',
    deliveryChargeLabel: 'Delivery Charge',
    sendBookingWhatsapp: 'Send Booking Summary on WhatsApp',
    trackTitle: 'Track Your Booking',
    trackSubtitle:
      'Enter your booking number and mobile number to see only your booking status.',
    trackBtn: 'Check Status',
    bookingRefPlaceholder: 'e.g. CSD-A1B2C3',
    phonePlaceholder: '10-digit mobile number',
    statusLabel: 'Current Status',
    aboutTitle: 'About Our Shop',
    aboutSubtitle:
      'Real details updated directly by the Chandhamama Sarees & Dresses owner.',
    ownerLabel: 'Store Owner',
    shopfrontLabel: 'Our Shopfront',
    addressLabel: 'Shop Address',
    timingsLabel: 'Shop Timings',
    mapLabel: 'Shop Location Map',
    openInMaps: 'Open in Google Maps',
    notSetByOwner: 'Not yet added by store owner.',
    policiesTitle: 'Shop Policies & Delivery Info',
    policiesSubtitle:
      'Clear shop rules filled directly by the owner so there are no surprises.',
    deliveryAreasTitle: 'Delivery Areas',
    deliveryChargesTitle: 'Delivery Charges',
    deliveryTimeTitle: 'Delivery Time',
    exchangeRulesTitle: 'Exchange Rules',
    privacyNoteTitle: 'Privacy Note',
    helplineBarLabel:
      'Questions on fabric, colours, availability, or delivery? Reach our shop directly:',
    callShop: 'Call Shop',
    whatsappShop: 'WhatsApp',
    helplineNotSet: 'Helpline number will appear here once added by the owner.',
    ownerPortalLink: 'Store Owner Sign-In',
    qtyInBag: (n: number) => `${n} in bag`,
    wishlist: 'Wishlist',
    wishlistTitle: 'Saved Outfits (Wishlist)',
    saveWishlist: 'Save to Wishlist',
    savedWishlist: 'Saved in Wishlist',
    wishlistEmpty: 'Your wishlist is empty',
    wishlistEmptyHint:
      'Tap the heart icon on any saree, chudidar set, or top to save it for later.',
    moveToBag: 'Move to Bag',
    optionalDeliveryToggle: 'Need home delivery or visit note? (Optional)',
    specFabric: 'Fabric',
    specBlouse: 'Blouse',
    specCare: 'Care',
    specSet: 'Set',
    specFit: 'Style',
    specBlouseIncluded: 'Blouse Piece Included',
    specSizeLength: 'Size / Length',
    specWashCare: 'Wash Care',
    specHeading: 'Outfit Specifications',
    photoCountLabel: (current: number, total: number) =>
      `${current} / ${total}`,
    badgeNewArrival: 'New Arrival',
    badgeOnlyOneLeft: 'Only 1 Left',
    filterFabricAll: 'All Fabrics & Occasions',
    filterSilkFestive: 'Silk & Festive',
    filterCottonDaily: 'Cotton & Daily',
    filterHandloom: 'Handloom',
    filterWeddingParty: 'Wedding & Party',
    filterPriceAll: 'All Prices',
    filterPriceUnder1500: 'Under ₹1,500',
    filterPriceMid: '₹1,500 – ₹4,000',
    filterPriceAbove4000: 'Above ₹4,000',
    clearFilters: 'Clear filters',
    familyFooterTitle: 'About Our Family Shop',
    familyFooterSubtitle:
      'Authentic weaves and personal care from our family boutique to yours.',
    getDirectionsMaps: 'Google Maps Directions',
    confirmedBadgeTag: '24-Hour Hold Locked',
    marqueeHoldText: '24-Hour Free Outfit Hold — Reserve Online Without Login',
    marqueePickupDeliveryText:
      'Store Pickup & Trial (₹0) · Local Home Delivery Available',
    marqueeWhatsappActive: (phone: string) =>
      `WhatsApp Shop Helpline Active: ${phone}`,
    marqueeWhatsappReady: 'Direct Shop WhatsApp & Phone Helpline',
    heroShopNow: 'Shop Now',
    heroSlideTag1: 'Festive Sarees Collection',
    heroSlideTitle1: 'Handpicked Kanchipuram & Temple Border Sarees',
    heroSlideSubtitle1:
      'Pure traditional zari weaves chosen by our family boutique — inspect close-ups and hold for 24 hours.',
    heroSlideTag2: 'Unstitched 3-Piece Sets',
    heroSlideTitle2: 'Graceful Chudidar Sets & Woven Dupattas',
    heroSlideSubtitle2:
      'Breathable festive cotton-silk and embroidered dress materials tailored to your fit.',
    heroSlideTag3: 'Everyday Boutique Kurtis',
    heroSlideTitle3: 'Soft Handloom Cotton & Daily Wear Kurtis',
    heroSlideSubtitle3:
      'Effortless comfort for work and family mornings with authentic Andhra & Telangana weaves.',
    shopByFabricTitle: 'Shop by Fabric & Occasion',
    shopByFabricHint: 'Tap a weave or occasion to filter instantly',
    fabricPattu: 'Pattu',
    fabricBanaras: 'Banaras',
    fabricCotton: 'Cotton',
    fabricChiffon: 'Chiffon',
    fabricFestive: 'Festive',
    fabricOfficeWear: 'Office Wear',
    newArrivalsTitle: 'New Arrivals',
    newArrivalsSubtitle: 'Freshly added weaves & stitched pieces on our racks',
    bestSellersTitle: 'Best Sellers',
    bestSellersSubtitle: 'Customer-loved classics across sarees, sets & kurtis',
    filterPattuOption: 'Pattu Silk',
    filterBanarasOption: 'Banaras Weaves',
    filterChiffonOption: 'Chiffon & Georgette',
    filterOfficeOption: 'Office & Work Wear',
    viewAllCatalog: 'View all',
    switchToDarkMode: 'Switch to Dark Mode',
    switchToLightMode: 'Switch to Light Mode',
    navReviews: 'Reviews',
    reviewsSectionTitle: 'Trusted by Families Across Andhra & Telangana',
    reviewsSectionSubtitle:
      'Honest feedback from shoppers who inspected our weaves, reserved online, and picked up from our boutique.',
    customerReviewsHeading: 'Customer Reviews & Ratings',
    ratingOutOfFive: 'out of 5',
    basedOnReviews: (n: number) =>
      n === 1 ? 'Based on 1 shopper review' : `Based on ${n} shopper reviews`,
    verifiedBuyer: 'Verified Purchase',
    shopperReview: 'Boutique Shopper',
    writeReviewBtn: 'Write a Review',
    cancelReviewBtn: 'Close Form',
    reviewRatingLabel: 'Your Rating',
    reviewNameLabel: 'Your Name',
    reviewNamePlaceholder: 'e.g. Padmavathi R.',
    reviewCityLabel: 'Town / City (Optional)',
    reviewCityPlaceholder: 'e.g. Vijayawada',
    reviewOutfitLabel: 'Outfit Purchased (Optional)',
    reviewGeneralOption: 'General Chandhamama Boutique Experience',
    reviewBookingRefLabel: 'Booking Number for Verified Tag (Optional)',
    reviewBookingRefPlaceholder: 'e.g. CSD-A1B2C3',
    reviewTitleLabel: 'Review Headline (Optional)',
    reviewTitlePlaceholder: 'e.g. Beautiful zari border & soft drape',
    reviewCommentLabel: 'Your Experience',
    reviewCommentPlaceholder:
      'Share how the fabric felt, colour accuracy, or your pickup/delivery experience...',
    submitReviewBtn: 'Publish Review',
    submittingReview: 'Publishing...',
    reviewSuccessMsg: 'Thank you! Your review has been published.',
    noProductReviewsTitle: 'No reviews for this piece yet',
    noProductReviewsHint:
      'Verified customer reviews appear here once buyers receive their orders.',
    viewReviewedOutfit: 'View Outfit',
    starsLabel: (n: number) => `${n} star${n === 1 ? '' : 's'}`,
    sizeGuideBtn: 'Size Guide (Inches)',
    sizeGuideBadge: 'Indian Fit Guide',
    colorLabel: 'Color',
    colorShadeCount: (n: number) => (n === 1 ? '1 shade' : `${n} shades`),
    trackPhoneSubtitle:
      'Enter your 10-digit mobile number to view your order status and write verified reviews on delivered outfits.',
    optionalBookingRefPlaceholder: 'Booking ID (Optional, e.g. CSD-A1B2C3)',
    alreadyReviewedBadge: 'Reviewed',
    trackToReviewAction: 'Received your order? Track Bookings to Review',
    deliveredReviewUnlockedNote:
      'Order Delivered / Received — you can review each outfit below.',
    askAboutOutfitWhatsapp: 'Ask About This Outfit on WhatsApp',
    requestRestockWhatsapp: 'Request Restock on WhatsApp',
    shareOutfit: 'Share',
    shareCopied: 'Copied!',
    sortNewest: 'Sort: Newest',
    sortPriceLow: 'Price: Low to High',
    sortPriceHigh: 'Price: High to Low',
    inStockOnlyLabel: 'In Stock Only',
    estimatedTotalLabel: 'Estimated Total',
    staleCartNotice:
      'Availability changed for an item in your bag. Please adjust or remove sold-out pieces before booking.',
    adjustToAvailableBtn: (avail: number) =>
      avail <= 0 ? 'Remove sold-out item' : `Adjust to ${avail}`,
    soldOutRestockHint:
      'This shade is currently sold out or held for 24 hours. Message us on WhatsApp to request a restock.',
  },
  te: {
    storeName: 'చందమామ చీరలు & డ్రెస్సులు',
    brandTitle: 'చందమామ',
    brandSubtitle: 'చీరలు & డ్రెస్సులు',
    navShop: 'షాప్',
    navTrack: 'బుకింగ్ ట్రాక్',
    navAbout: 'మా షాప్ గురించి',
    navPolicies: 'నియమాలు',
    navHelpline: 'హెల్ప్‌లైన్',
    bag: 'బ్యాగ్',
    heroTag: 'సంప్రదాయ తెలుగు & చేనేత వస్త్రాలయం',
    heroTitle: 'మా కుటుంబ షాప్ నుండి నేరుగా ఎంచుకున్న చీరలు, చుడీదార్ సెట్స్ & టాప్స్',
    heroSubtitle:
      'లాగిన్ అవసరం లేకుండా సులభంగా చూడండి, అసలు ఫోటోలు మరియు బోర్డర్ క్లోజప్‌లు పరిశీలించండి, 24 గంటల పాటు రిజర్వ్ చేయండి లేదా నేరుగా మాట్లాడండి.',
    browseAction: 'వస్త్రాలు చూడండి',
    trackAction: 'బుకింగ్ ట్రాక్ చేయండి',
    chooseCategory: 'విభాగాన్ని ఎంచుకోండి',
    chooseCategoryHint: 'ఫోన్‌లో సులభంగా నొక్కడానికి పెద్ద బటన్లు',
    searchPlaceholder: 'చీర, కాటన్, కంచిపట్టు అని వెతకండి...',
    showAll: 'అన్నీ చూపించు',
    noOutfitsFound: 'సరిపోయే వస్త్రాలు లేవు',
    noOutfitsHint: 'మరొక విభాగాన్ని ఎంచుకోండి లేదా శోధనను క్లియర్ చేయండి.',
    realPhotoMissing: 'అసలు షాప్ ఫోటో ఇంకా అప్‌లోడ్ కాలేదు',
    realPhotoHint: 'యజమాని అసలు ఫోటో అప్‌లోడ్ చేసే వరకు ప్లేస్‌హోల్డర్ చూపబడుతుంది',
    inStockPieces: (n: number) =>
      n === 1 ? 'చివరి 1 పీస్ మాత్రమే ఉంది' : `${n} పీసులు అందుబాటులో ఉన్నాయి`,
    reservedOrOut: 'రిజర్వ్ అయింది / స్టాక్ లేదు',
    viewDetails: 'ఫోటోలు & వివరాలు చూడండి',
    addToBag: 'బ్యాగ్‌లో చేర్చండి',
    addedToBag: 'చేర్చబడింది',
    mainPhoto: 'ప్రధాన ఫోటో',
    zariCloseups: 'జరీ & బోర్డర్ క్లోజప్‌లు',
    drapeVideo: 'డ్రేప్ వీడియో',
    noVideoNote: 'ఈ వస్త్రానికి ఇంకా వీడియో అప్‌లోడ్ చేయలేదు.',
    bookNow: 'ఇప్పుడే బుక్ చేయండి',
    cartTitle: 'మీ బ్యాగ్ & ఆన్‌లైన్ బుకింగ్',
    cartEmpty: 'మీ బ్యాగ్ ఖాళీగా ఉంది',
    cartEmptyHint: '24 గంటల పాటు రిజర్వ్ చేయడానికి ఏదైనా చీర లేదా డ్రెస్ ఎంచుకోండి.',
    subtotal: 'వస్తువుల మొత్తం',
    deliveryNote: 'తుది మొత్తం మరియు డెలివరీ ఛార్జీ సర్వర్‌లో లెక్కించబడతాయి.',
    proceedBooking: 'బుకింగ్ వివరాలు నమోదు చేయండి',
    bookingFormTitle: 'మీ వస్త్రాలను రిజర్వ్ చేయండి (24 గంటల హోల్డ్)',
    fullName: 'మీ పూర్తి పేరు',
    phoneLabel: '10 అంకెల మొబైల్ నంబర్',
    deliveryMode: 'మీరు ఎలా తీసుకోవాలనుకుంటున్నారు?',
    pickupOption: 'షాపులో చూసి తీసుకోవడం (₹0)',
    homeDeliveryOption: 'హోమ్ డెలివరీ',
    deliveryArea: 'డెలివరీ ప్రాంతం',
    selectArea: 'మీ ప్రాంతాన్ని ఎంచుకోండి',
    deliveryAddress: 'పూర్తి చిరునామా & ల్యాండ్‌మార్క్',
    optionalNotes: 'అదనపు సూచనలు (ఉదా: వచ్చే సమయం)',
    confirmBookingBtn: '24 గంటల రిజర్వేషన్ నిర్ధారించండి',
    bookingSubtext:
      'షాప్ యజమాని నిర్ధారించే వరకు మీ వస్త్రాలు 24 గంటల పాటు రిజర్వ్ చేయబడతాయి.',
    bookingConfirmedTitle: '24 గంటల పాటు బుకింగ్ రిజర్వ్ అయింది',
    bookingRefLabel: 'బుకింగ్ నంబర్',
    holdExpiresLabel: '24 గంటల హోల్డ్ ముగిసే సమయం',
    serverTotalLabel: 'నిర్ధారించిన మొత్తం',
    deliveryChargeLabel: 'డెలివరీ ఛార్జీ',
    sendBookingWhatsapp: 'షాప్‌కు వాట్సాప్‌లో బుకింగ్ పంపండి',
    trackTitle: 'మీ బుకింగ్ స్థితిని తెలుసుకోండి',
    trackSubtitle:
      'మీ బుకింగ్ నంబర్ మరియు ఫోన్ నంబర్ నమోదు చేసి మీ ఆర్డర్ స్థితి మాత్రమే చూడండి.',
    trackBtn: 'స్థితి చూడండి',
    bookingRefPlaceholder: 'ఉదా: CSD-A1B2C3',
    phonePlaceholder: '10 అంకెల ఫోన్ నంబర్',
    statusLabel: 'ప్రస్తుత స్థితి',
    aboutTitle: 'మా షాప్ గురించి',
    aboutSubtitle: 'చందమామ చీరలు & డ్రెస్సులు యజమాని నేరుగా ఇచ్చిన వివరాలు.',
    ownerLabel: 'షాప్ యజమాని',
    shopfrontLabel: 'మా షాప్',
    addressLabel: 'షాప్ చిరునామా',
    timingsLabel: 'షాప్ సమయాలు',
    mapLabel: 'షాప్ లొకేషన్ మ్యాప్',
    openInMaps: 'గూగుల్ మ్యాప్స్‌లో తెరవండి',
    notSetByOwner: 'యజమాని ఇంకా వివరాలు నమోదు చేయలేదు.',
    policiesTitle: 'షాప్ నియమాలు & డెలివరీ వివరాలు',
    policiesSubtitle: 'స్పష్టమైన సమాచారం కోసం యజమాని నేరుగా నమోదు చేసిన నియమాలు.',
    deliveryAreasTitle: 'డెలివరీ ప్రాంతాలు',
    deliveryChargesTitle: 'డెలివరీ ఛార్జీలు',
    deliveryTimeTitle: 'డెలివరీ సమయం',
    exchangeRulesTitle: 'మార్పిడి (ఎక్స్ఛేంజ్) నియమాలు',
    privacyNoteTitle: 'గోప్యతా గమనిక (ప్రైవసీ)',
    helplineBarLabel:
      'వస్త్ర నాణ్యత, రంగులు, స్టాక్ లేదా డెలివరీ వివరాల కోసం మమ్మల్ని నేరుగా సంప్రదించండి:',
    callShop: 'కాల్ చేయండి',
    whatsappShop: 'వాట్సాప్',
    helplineNotSet: 'యజమాని హెల్ప్‌లైన్ నంబర్ జోడించిన తర్వాత ఇక్కడ కనిపిస్తుంది.',
    ownerPortalLink: 'షాప్ యజమాని సైన్-ఇన్',
    qtyInBag: (n: number) => `బ్యాగ్‌లో ${n}`,
    wishlist: 'విష్‌లిస్ట్',
    wishlistTitle: 'సేవ్ చేసిన వస్త్రాలు (విష్‌లిస్ట్)',
    saveWishlist: 'విష్‌లిస్ట్‌లో సేవ్ చేయండి',
    savedWishlist: 'విష్‌లిస్ట్‌లో సేవ్ అయింది',
    wishlistEmpty: 'మీ విష్‌లిస్ట్ ఖాళీగా ఉంది',
    wishlistEmptyHint:
      'తర్వాత చూడటానికి ఏదైనా చీర, చుడీదార్ సెట్ లేదా టాప్ పై హార్ట్ ఐకాన్ నొక్కండి.',
    moveToBag: 'బ్యాగ్‌లో చేర్చండి',
    optionalDeliveryToggle: 'హోమ్ డెలివరీ లేదా సూచనలు జోడించాలా? (ఐచ్ఛికం)',
    specFabric: 'వస్త్రం',
    specBlouse: 'బ్లౌజ్',
    specCare: 'సంరక్షణ',
    specSet: 'సెట్',
    specFit: 'శైలి',
    specBlouseIncluded: 'బ్లౌజ్ పీస్ వివరం',
    specSizeLength: 'సైజు / పొడవు',
    specWashCare: 'ఉతుకు & సంరక్షణ',
    specHeading: 'వస్త్ర వివరాలు',
    photoCountLabel: (current: number, total: number) =>
      `${current} / ${total}`,
    badgeNewArrival: 'కొత్త కలెక్షన్',
    badgeOnlyOneLeft: 'చివరి 1 మాత్రమే',
    filterFabricAll: 'అన్ని వస్త్రాలు & సందర్భాలు',
    filterSilkFestive: 'పట్టు & పండుగ',
    filterCottonDaily: 'కాటన్ & రోజువారీ',
    filterHandloom: 'చేనేత',
    filterWeddingParty: 'పెళ్లి & పార్టీ',
    filterPriceAll: 'అన్ని ధరలు',
    filterPriceUnder1500: '₹1,500 లోపు',
    filterPriceMid: '₹1,500 – ₹4,000',
    filterPriceAbove4000: '₹4,000 పైగా',
    clearFilters: 'ఫిల్టర్లు క్లియర్ చేయండి',
    familyFooterTitle: 'మా కుటుంబ షాప్ గురించి',
    familyFooterSubtitle:
      'మా కుటుంబ వస్త్రాలయం నుండి స్వచ్ఛమైన చేనేత & పట్టు వస్త్రాలు మరియు వ్యక్తిగత సేవ.',
    getDirectionsMaps: 'గూగుల్ మ్యాప్స్ దిశలు',
    confirmedBadgeTag: '24 గంటల హోల్డ్ నిర్ధారించబడింది',
    marqueeHoldText:
      '24 గంటల ఉచిత రిజర్వేషన్ — లాగిన్ లేకుండా ఆన్‌లైన్‌లో హోల్డ్ చేయండి',
    marqueePickupDeliveryText:
      'షాపులో చూసి తీసుకోవడం (₹0) · స్థానిక హోమ్ డెలివరీ అందుబాటులో ఉంది',
    marqueeWhatsappActive: (phone: string) =>
      `వాట్సాప్ షాప్ హెల్ప్‌లైన్: ${phone}`,
    marqueeWhatsappReady: 'నేరుగా షాప్ వాట్సాప్ & ఫోన్ హెల్ప్‌లైన్',
    heroShopNow: 'ఇప్పుడే కొనండి',
    heroSlideTag1: 'పండుగ పట్టు చీరల కలెక్షన్',
    heroSlideTitle1: 'కంచిపట్టు & టెంపుల్ బోర్డర్ పండుగ చీరలు',
    heroSlideSubtitle1:
      'మా కుటుంబ షాప్ నుండి స్వచ్ఛమైన జరీ నేత చీరలు — బోర్డర్ క్లోజప్‌లు చూసి 24 గంటలు రిజర్వ్ చేసుకోండి.',
    heroSlideTag2: 'అన్‌స్టిచ్డ్ 3-పీస్ సెట్స్',
    heroSlideTitle2: 'అందమైన చుడీదార్ సెట్స్ & చేనేత దుపట్టాలు',
    heroSlideSubtitle2:
      'మీకు నచ్చిన సైజులో కుట్టించుకునేందుకు మృదువైన కాటన్-సిల్క్ మరియు ఎంబ్రాయిడరీ డ్రెస్ మెటీరియల్స్.',
    heroSlideTag3: 'రోజువారీ కాటన్ కుర్తీలు',
    heroSlideTitle3: 'సౌకర్యవంతమైన చేనేత కాటన్ & రోజువారీ టాప్స్',
    heroSlideSubtitle3:
      'ఆఫీస్ మరియు రోజువారీ వినియోగానికి సరిపోయే ఆంధ్ర & తెలంగాణ చేనేత కుర్తీలు.',
    shopByFabricTitle: 'వస్త్రం & సందర్భం ప్రకారం చూడండి',
    shopByFabricHint: 'వెంటనే ఫిల్టర్ చేయడానికి నొక్కండి',
    fabricPattu: 'పట్టు',
    fabricBanaras: 'బనారస్',
    fabricCotton: 'కాటన్',
    fabricChiffon: 'షిఫాన్',
    fabricFestive: 'పండుగ',
    fabricOfficeWear: 'ఆఫీస్ వేర్',
    newArrivalsTitle: 'కొత్త కలెక్షన్',
    newArrivalsSubtitle: 'షాపులోకి తాజాగా వచ్చిన చీరలు & డ్రెస్సులు',
    bestSellersTitle: 'అత్యధికంగా ఇష్టపడినవి',
    bestSellersSubtitle: 'కస్టమర్లు ఎక్కువగా ఎంచుకుంటున్న క్లాసిక్ వస్త్రాలు',
    filterPattuOption: 'పట్టు చీరలు',
    filterBanarasOption: 'బనారస్ నేత',
    filterChiffonOption: 'షిఫాన్ & జార్జెట్',
    filterOfficeOption: 'ఆఫీస్ & డైలీ వేర్',
    viewAllCatalog: 'అన్నీ చూడండి',
    switchToDarkMode: 'డార్క్ మోడ్‌కు మారండి',
    switchToLightMode: 'లైట్ మోడ్‌కు మారండి',
    navReviews: 'సమీక్షలు',
    reviewsSectionTitle: 'ఆంధ్ర & తెలంగాణ కుటుంబాల నమ్మకం',
    reviewsSectionSubtitle:
      'మా వస్త్ర నాణ్యత, రంగుల స్పష్టత మరియు 24 గంటల రిజర్వేషన్ సేవపై కస్టమర్ల నిజాయితీ అనుభవాలు.',
    customerReviewsHeading: 'కస్టమర్ సమీక్షలు & రేటింగ్స్',
    ratingOutOfFive: '5 లో',
    basedOnReviews: (n: number) => `${n} కస్టమర్ సమీక్షల ఆధారంగా`,
    verifiedBuyer: 'ధృవీకరించబడిన కొనుగోలు',
    shopperReview: 'షాపు కస్టమర్',
    writeReviewBtn: 'సమీక్ష రాయండి',
    cancelReviewBtn: 'ఫారమ్ మూసివేయండి',
    reviewRatingLabel: 'మీ రేటింగ్',
    reviewNameLabel: 'మీ పేరు',
    reviewNamePlaceholder: 'ఉదా: పద్మావతి ఆర్.',
    reviewCityLabel: 'ఊరు / నగరం (ఐచ్ఛికం)',
    reviewCityPlaceholder: 'ఉదా: విజయవాడ',
    reviewOutfitLabel: 'కొనుగోలు చేసిన వస్త్రం (ఐచ్ఛికం)',
    reviewGeneralOption: 'చందమామ బొటిక్ సాధారణ అనుభవం',
    reviewBookingRefLabel: 'వెరిఫైడ్ ట్యాగ్ కోసం బుకింగ్ నంబర్ (ఐచ్ఛికం)',
    reviewBookingRefPlaceholder: 'ఉదా: CSD-A1B2C3',
    reviewTitleLabel: 'సమీక్ష శీర్షిక (ఐచ్ఛికం)',
    reviewTitlePlaceholder: 'ఉదా: జరీ బోర్డర్ & వస్త్రం చాలా బాగుంది',
    reviewCommentLabel: 'మీ అనుభవం',
    reviewCommentPlaceholder:
      'వస్త్రం నాణ్యత, రంగు స్పష్టత లేదా షాపు సేవ గురించి మీ అభిప్రాయం రాయండి...',
    submitReviewBtn: 'సమీక్ష ప్రచురించండి',
    submittingReview: 'పంపబడుతోంది...',
    reviewSuccessMsg: 'ధన్యవాదాలు! మీ సమీక్ష విజయవంతంగా ప్రచురించబడింది.',
    noProductReviewsTitle: 'ఈ వస్త్రానికి ఇంకా సమీక్షలు లేవు',
    noProductReviewsHint:
      'కొనుగోలుదారులకు ఆర్డర్ అందిన తర్వాత ధృవీకరించబడిన సమీక్షలు ఇక్కడ కనిపిస్తాయి.',
    viewReviewedOutfit: 'వస్త్రం చూడండి',
    starsLabel: (n: number) => `${n} స్టార్స్`,
    sizeGuideBtn: 'సైజు గైడ్ (అంగుళాలు)',
    sizeGuideBadge: 'భారతీయ కొలతల పట్టిక',
    colorLabel: 'రంగు',
    colorShadeCount: (n: number) => `${n} రంగులు`,
    trackPhoneSubtitle:
      'మీ ఆర్డర్ స్థితిని చూడటానికి మరియు అందిన వస్త్రాలకు సమీక్ష రాయడానికి మీ 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.',
    optionalBookingRefPlaceholder: 'బుకింగ్ నంబర్ (ఐచ్ఛికం, ఉదా: CSD-A1B2C3)',
    alreadyReviewedBadge: 'సమీక్షించబడింది',
    trackToReviewAction: 'మీ ఆర్డర్ అందిందా? సమీక్ష రాయడానికి బుకింగ్ ట్రాక్ చేయండి',
    deliveredReviewUnlockedNote:
      'ఆర్డర్ డెలివరీ అయింది — దిగువన ఉన్న ప్రతి వస్త్రానికి సమీక్ష రాయవచ్చు.',
    askAboutOutfitWhatsapp: 'ఈ వస్త్రం గురించి వాట్సాప్‌లో అడగండి',
    requestRestockWhatsapp: 'రీస్టాక్ కోసం వాట్సాప్‌లో అడగండి',
    shareOutfit: 'షేర్',
    shareCopied: 'కాపీ అయింది!',
    sortNewest: 'క్రమం: కొత్తవి',
    sortPriceLow: 'ధర: తక్కువ నుండి ఎక్కువ',
    sortPriceHigh: 'ధర: ఎక్కువ నుండి తక్కువ',
    inStockOnlyLabel: 'స్టాక్ ఉన్నవి మాత్రమే',
    estimatedTotalLabel: 'అంచనా మొత్తం',
    staleCartNotice:
      'మీ బ్యాగ్‌లోని వస్త్రం స్టాక్ మారింది. బుకింగ్ ముందు దయచేసి పరిమాణం సరిచేయండి లేదా తీసివేయండి.',
    adjustToAvailableBtn: (avail: number) =>
      avail <= 0 ? 'స్టాక్ లేనిది తీసివేయండి' : `${avail} పీసులకు మార్చండి`,
    soldOutRestockHint:
      'ఈ రంగు ప్రస్తుతం స్టాక్ లేదు లేదా 24 గంటల హోల్డ్‌లో ఉంది. రీస్టాక్ అడగడానికి వాట్సాప్‌లో మెసేజ్ చేయండి.',
  },
};
