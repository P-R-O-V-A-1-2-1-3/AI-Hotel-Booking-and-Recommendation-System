export type LanguageCode = 'EN' | 'BN';

export const getLanguage = (): LanguageCode => {
  const lang = localStorage.getItem('lumina_language');
  return (lang as LanguageCode) || 'EN';
};

export const setLanguage = (lang: LanguageCode): void => {
  localStorage.setItem('lumina_language', lang);
  window.dispatchEvent(new Event('storage'));
};

const translations: Record<LanguageCode, Record<string, string>> = {
  EN: {
    nav_home: 'Home',
    nav_hotels: 'Hotels',
    nav_destinations: 'Destinations',
    nav_ai_picks: 'AI Picks',
    nav_ai_assistant: 'AI Assistant',
    nav_my_bookings: 'My Bookings',
    nav_wishlist: 'Saved Wishlist',
    nav_wishlist_short: 'Wishlist',
    nav_bookings_short: 'Bookings',
    nav_sign_out: 'Sign Out',
    
    hero_title: 'Find your perfect stay, guided by AI.',
    hero_sub: "From Cox's Bazar to Sylhet — book smarter across Bangladesh with highly personalized recommendations.",
    hero_ai_badge: 'AI-powered trip planning',
    
    search_dest: 'DESTINATION',
    search_dates: 'DATES',
    search_guests: 'GUESTS & ROOMS',
    search_btn: 'Search',
    ask_ai_banner: 'Not sure where to go? Ask AI',
    
    footer_tagline: "Bangladesh's premier AI-powered hotel recommendation and booking ecosystem. Personalized travel intelligence tailored to your preferences, budget, and real-time destination weather.",
    footer_top_dest: 'Top Destinations',
    footer_quick_links: 'Quick Links',
    footer_support: 'Concierge Support',
    footer_gateways: 'Supported Gateways:',
    footer_rights: 'LuminaStay Bangladesh Inc. All rights reserved.',

    booking_voucher_btn: 'Download PDF Voucher',
    booking_details_btn: 'View Details',
    booking_cancel_btn: 'Cancel',
    weather_packing_tip: 'AI Packing Tip'
  },
  BN: {
    nav_home: 'হোম',
    nav_hotels: 'হোটেলসমূহ',
    nav_destinations: 'গন্তব্যসমূহ',
    nav_ai_picks: 'এআই সাজেশন',
    nav_ai_assistant: 'এআই অ্যাসিস্ট্যান্ট',
    nav_my_bookings: 'আমার বুকিং',
    nav_wishlist: 'পছন্দের তালিকা',
    nav_wishlist_short: 'পছন্দ',
    nav_bookings_short: 'বুকিং',
    nav_sign_out: 'সাইন আউট',
    
    hero_title: 'আপনার নিখুঁত হোটেল খুঁজুন, এআই-এর নির্দেশনায়।',
    hero_sub: 'কক্সবাজার থেকে সিলেট — বাংলাদেশের যেকোনো স্থানে বুক করুন সহজে ও স্মার্টভাবে।',
    hero_ai_badge: 'এআই চালিত ভ্রমণ পরিকল্পনা',
    
    search_dest: 'গন্তব্যস্থান',
    search_dates: 'তারিখসমূহ',
    search_guests: 'অতিথি ও রুম',
    search_btn: 'অনুসন্ধান',
    ask_ai_banner: 'কোথায় যাবেন বুঝতে পারছেন না? এআই-কে জিজ্ঞাসা করুন',
    
    footer_tagline: 'বাংলাদেশের এক নম্বর এআই-চালিত হোটেল বুকিং ও রেকমেন্ডেশন প্ল্যাটফর্ম। আপনার পছন্দ ও বাজেট অনুযায়ী নিখুঁত ভ্রমণ সুবিধা।',
    footer_top_dest: 'জনপ্রিয় গন্তব্যসমূহ',
    footer_quick_links: 'দ্রুত লিঙ্কসমূহ',
    footer_support: 'গ্রাহক সহায়তা (২৪/৭)',
    footer_gateways: 'সমর্থিত পেমেন্ট মাধ্যম:',
    footer_rights: 'লুমিনাস্টে বাংলাদেশ ইনক। সর্বস্বত্ব সংরক্ষিত।',

    booking_voucher_btn: 'পিডিএফ ভাউচার ডাউনলোড',
    booking_details_btn: 'বিস্তারিত দেখুন',
    booking_cancel_btn: 'বাতিল করুন',
    weather_packing_tip: 'এআই প্যাকিং টিপস'
  }
};

export const t = (key: string, lang: LanguageCode = getLanguage()): string => {
  return translations[lang]?.[key] || translations['EN']?.[key] || key;
};
