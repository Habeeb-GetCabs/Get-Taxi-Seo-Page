import fs from 'fs';
import path from 'path';

// Load .env variables if present
if (!process.env.VITE_GOOGLE_MAPS_API_KEY) {
  try {
    if (fs.existsSync('.env')) {
      const envContent = fs.readFileSync('.env', 'utf8');
      const match = envContent.match(/VITE_GOOGLE_MAPS_API_KEY=(.*)/);
      if (match && match[1]) {
        process.env.VITE_GOOGLE_MAPS_API_KEY = match[1].trim().replace(/^['"]|['"]$/g, '');
      }
    }
  } catch (e) {}
}

// Load tour and blog data
import { TOUR_PACKAGES } from './src/data/tours.ts';
import { BLOG_POSTS } from './src/data/blogs.ts';
import { FIXED_ROUTE_CARDS, TARIFF_POLICIES, FAQS } from './src/data/tariffs.ts';
import { POPULAR_LOCATIONS, VEHICLES } from './src/data/locations.ts';
import {
  CALL_PHONE_DISPLAY,
  CALL_PHONE_E164,
  CALL_PHONE_TEL,
  WHATSAPP_PHONE_DISPLAY,
  WHATSAPP_PHONE_E164,
  WHATSAPP_BASE_URL,
  WHATSAPP_URL,
  PHONE_NUMBER,
  PHONE_DISPLAY,
  PHONE_HREF,
} from './src/data/contact.ts';

const SITE_URL = 'https://gettaxikovai.in';

// Shared Header Component HTML
function getHeader(activePage = '') {
  return `
  <!-- Top Notification Bar -->
  <div class="bg-slate-900 text-slate-300 text-xs py-2 px-4 border-b border-slate-800">
    <div class="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
      <div class="flex items-center gap-3">
        <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-[11px] font-semibold">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> 24/7 Live Cab Dispatch
        </span>
        <span class="hidden sm:inline text-slate-400">Trusted Call Taxi In Coimbatore • Punctual 24/7 Pickup</span>
      </div>
      <div class="flex items-center gap-4 text-xs">
        <a href="${PHONE_HREF}" data-conversion-intent="call" data-cta-location="top_bar" class="flex items-center gap-1.5 text-amber-400 font-bold hover:text-amber-300 transition">
          <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24 11.72 11.72 0 003.68.59 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1 11.72 11.72 0 00.59 3.68 1 1 0 01-.24 1.02l-2.23 2.09z"/></svg>
          +91 ${PHONE_DISPLAY}
        </a>
        <span class="text-slate-700 hidden sm:inline">|</span>
        <span class="hidden sm:inline text-slate-400">Fast 10-Min Doorstep Pickup* <span class="text-[10px] text-slate-500">(*Corp. Limits)</span></span>
      </div>
    </div>
  </div>

  <!-- Main Navigation Header -->
  <header class="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between items-center h-20">
        <!-- Logo -->
        <a href="index.html" class="flex items-center gap-3 group">
          <div class="w-11 h-11 rounded-xl bg-amber-400 flex items-center justify-center shadow-md shadow-amber-400/20 group-hover:scale-105 transition-transform text-slate-950 font-black text-xl">
            🚖
          </div>
          <div>
            <div class="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-1">
              GET TAXI <span class="text-amber-500 font-black">KOVAI</span>
            </div>
            <p class="text-[11px] text-slate-500 font-medium tracking-wide uppercase">Coimbatore Cabs • 24/7 Service</p>
          </div>
        </a>

        <!-- Desktop Navigation Links -->
        <nav class="hidden md:flex items-center gap-1 lg:gap-1.5">
          <a href="index.html" class="px-3 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'home' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:text-amber-600 hover:bg-slate-50'}">Home</a>

          <!-- Explore Tamil Nadu Dropdown -->
          <div class="relative" id="explore-dropdown-wrapper">
            <button type="button" id="explore-dropdown-btn" class="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-bold transition ${activePage === 'explore' ? 'text-amber-600 bg-amber-50' : 'text-slate-800 hover:text-amber-600 hover:bg-amber-50/60'}" aria-expanded="false">
              <span>Explore Tamil Nadu</span>
              <span class="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black uppercase">New</span>
              <svg class="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </button>
            <div id="explore-dropdown-menu" class="hidden absolute left-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50">
              <div class="pb-2.5 mb-2.5 border-b border-slate-100 flex items-center justify-between">
                <a href="explore-tamil-nadu.html" class="text-xs font-black uppercase tracking-wider text-amber-600 hover:underline">🧭 Explore Tamil Nadu Hub →</a>
                <a href="make-my-trip.html" class="px-2 py-0.5 rounded-md bg-slate-900 text-amber-400 font-bold text-[10px] hover:bg-slate-800">Get Taxi Trip Planner</a>
              </div>
              <div class="space-y-1 text-xs">
                <a href="explore-coimbatore.html" class="flex items-center justify-between p-2 rounded-xl hover:bg-amber-50 text-slate-900 font-bold transition">
                  <span>🏙️ Explore Coimbatore (Flagship)</span>
                  <span class="text-[10px] text-amber-600 font-extrabold">15 Areas</span>
                </a>
                <a href="category-places-to-visit.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">🏛️ Places to Visit & Sightseeing</a>
                <a href="category-temples-pilgrimage.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">🛕 Temples & Pilgrimage</a>
                <a href="category-restaurants-food.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">🍛 Restaurants & Food</a>
                <a href="category-hotels-accommodation.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">🏨 Hotels & Accommodation</a>
                <a href="category-shopping-entertainment.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">🛍️ Shopping, Malls & Cinemas</a>
                <a href="category-transport-hubs.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">✈️ Airport, Rail & Bus Hubs</a>
                <a href="category-hospitals-essential.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">🏥 Hospitals & Essential Services</a>
                <a href="category-public-facilities.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">🅿️ Public Toilets & Parking</a>
                <a href="category-hill-stations-nature.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">⛰️ Hill Stations, Waterfalls & Nature</a>
                <a href="scenic-routes.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">🌿 Hidden Gems & Scenic Routes</a>
                <a href="destinations-tamil-nadu.html" class="block px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700 font-semibold">🗺️ All Tamil Nadu Destinations</a>
              </div>
              <div class="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <a href="make-my-trip.html" class="flex-1 text-center py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition">🗺️ Get Taxi Trip Planner</a>
                <a href="contact.html" class="flex-1 text-center py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition">🚖 Book a Taxi</a>
              </div>
            </div>
          </div>

          <a href="oneway.html" class="px-2.5 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'oneway' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:text-amber-600 hover:bg-slate-50'}">One-Way Taxi</a>
          <a href="hourly-rental.html" class="px-2.5 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'hourly-rental' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:text-amber-600 hover:bg-slate-50'}">Hourly Rental</a>
          <a href="tariffs.html" class="px-2.5 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'tariffs' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:text-amber-600 hover:bg-slate-50'}">Tariffs & Fares</a>
          <a href="tours.html" class="px-2.5 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'tours' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:text-amber-600 hover:bg-slate-50'}">Tour Packages</a>
          <a href="make-my-trip.html" class="px-2.5 py-2 rounded-lg text-sm font-semibold transition text-slate-700 hover:text-amber-600 hover:bg-slate-50">Get Taxi Trip Planner</a>
          <a href="blog.html" class="px-2.5 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'blog' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:text-amber-600 hover:bg-slate-50'}">Travel Guide</a>
          <a href="contact.html" class="px-2.5 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'contact' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:text-amber-600 hover:bg-slate-50'}">Contact</a>
        </nav>

        <!-- CTA Buttons -->
        <div class="hidden lg:flex items-center gap-3">
          <a href="${PHONE_HREF}" data-conversion-intent="call" data-cta-location="header_desktop" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-sm hover:shadow-md transition">
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24 11.72 11.72 0 003.68.59 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1 11.72 11.72 0 00.59 3.68 1 1 0 01-.24 1.02l-2.23 2.09z"/></svg>
            Call ${CALL_PHONE_DISPLAY}
          </a>
          <a href="${WHATSAPP_URL}" target="_blank" rel="noopener" data-conversion-intent="whatsapp" data-cta-location="header_desktop" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-sm hover:shadow-md transition">
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
            WhatsApp
          </a>
        </div>

        <!-- Mobile Menu Toggle Button -->
        <button id="mobile-menu-btn" class="md:hidden p-2.5 rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none" aria-label="Toggle Menu">
          <svg id="menu-icon-open" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
          <svg id="menu-icon-close" class="w-6 h-6 hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>
    </div>

    <!-- Mobile Drawer Menu -->
    <div id="mobile-menu" class="hidden md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2 shadow-lg">
      <a href="index.html" class="block px-4 py-2.5 rounded-xl text-base font-semibold ${activePage === 'home' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:bg-slate-50'}">Home</a>
      <div class="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-1.5">
        <div class="flex items-center justify-between px-2">
          <a href="explore-tamil-nadu.html" class="text-sm font-black text-amber-600">🧭 Explore Tamil Nadu Hub</a>
          <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black uppercase">Directory</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5 pt-1 text-xs">
          <a href="explore-coimbatore.html" class="px-2.5 py-2 rounded-lg bg-white border border-slate-200 font-bold text-slate-800">🏙️ Explore Coimbatore</a>
          <a href="make-my-trip.html" class="px-2.5 py-2 rounded-lg bg-amber-400 font-extrabold text-slate-950">🗺️ Get Taxi Trip Planner</a>
          <a href="category-places-to-visit.html" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-medium text-slate-700">🏛️ Places to Visit</a>
          <a href="category-temples-pilgrimage.html" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-medium text-slate-700">🛕 Temples</a>
          <a href="category-restaurants-food.html" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-medium text-slate-700">🍛 Restaurants</a>
          <a href="category-hotels-accommodation.html" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-medium text-slate-700">🏨 Hotels</a>
          <a href="category-hospitals-essential.html" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-medium text-slate-700">🏥 Hospitals</a>
          <a href="scenic-routes.html" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-medium text-slate-700">🌿 Scenic Routes</a>
          <a href="destinations-tamil-nadu.html" class="col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-bold text-slate-800 text-center">🗺️ All Tamil Nadu Destinations →</a>
        </div>
      </div>
      <a href="oneway.html" class="block px-4 py-2.5 rounded-xl text-base font-semibold ${activePage === 'oneway' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:bg-slate-50'}">One-Way Drop Taxi</a>
      <a href="hourly-rental.html" class="block px-4 py-2.5 rounded-xl text-base font-semibold ${activePage === 'hourly-rental' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:bg-slate-50'}">Hourly Car Rental</a>
      <a href="tariffs.html" class="block px-4 py-2.5 rounded-xl text-base font-semibold ${activePage === 'tariffs' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:bg-slate-50'}">Tariffs & Rate Card</a>
      <a href="tours.html" class="block px-4 py-2.5 rounded-xl text-base font-semibold ${activePage === 'tours' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:bg-slate-50'}">Tour Packages</a>
      <a href="blog.html" class="block px-4 py-2.5 rounded-xl text-base font-semibold ${activePage === 'blog' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:bg-slate-50'}">Travel Guide & Blog</a>
      <a href="about.html" class="block px-4 py-2.5 rounded-xl text-base font-semibold ${activePage === 'about' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:bg-slate-50'}">About Us</a>
      <a href="contact.html" class="block px-4 py-2.5 rounded-xl text-base font-semibold ${activePage === 'contact' ? 'text-amber-600 bg-amber-50' : 'text-slate-700 hover:bg-slate-50'}">Contact Us</a>
      <div class="pt-3 border-t border-slate-100 flex flex-col gap-2">
        <a href="${PHONE_HREF}" data-conversion-intent="call" data-cta-location="header_mobile_menu" class="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-amber-400 text-slate-950 font-bold text-base shadow-sm">
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24 11.72 11.72 0 003.68.59 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1 11.72 11.72 0 00.59 3.68 1 1 0 01-.24 1.02l-2.23 2.09z"/></svg>
          Call ${CALL_PHONE_DISPLAY}
        </a>
        <a href="${WHATSAPP_URL}" target="_blank" rel="noopener" data-conversion-intent="whatsapp" data-cta-location="header_mobile_menu" class="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-base shadow-sm">
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
          WhatsApp Booking
        </a>
      </div>
    </div>
  </header>
  `;
}

// Shared Footer Component HTML
function getFooter() {
  return `
  <!-- Footer -->
  <footer class="bg-slate-950 text-slate-400 pt-16 pb-28 border-t border-slate-800 text-sm">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
        <!-- Brand Info -->
        <div>
          <div class="flex items-center gap-3 mb-4">
            <div class="w-10 h-10 rounded-xl bg-amber-400 flex items-center justify-center text-slate-950 font-black text-xl shadow-md">
              🚖
            </div>
            <div>
              <span class="text-xl font-extrabold text-white tracking-tight">GET TAXI <span class="text-amber-400">KOVAI</span></span>
              <p class="text-xs text-slate-400">Premier Coimbatore Call Taxi</p>
            </div>
          </div>
          <p class="text-slate-400 text-sm leading-relaxed mb-4">
            Coimbatore’s most trusted call taxi, local discovery directory, and outstation cab network. Serving local city rides, CJB Airport drops, Nilgiri hill station tours, and inter-district one-way drops with transparent fares.
          </p>
          <p class="text-[11px] text-amber-400/90 leading-relaxed font-semibold mb-6 bg-amber-400/10 p-2.5 rounded-lg border border-amber-400/20">
            Tariffs: Local Sedan ₹80 base + ₹28/km; SUV ₹100 base + ₹45/km; add ₹150 when local distance exceeds 25 km. One-way: Sedan ₹17/km + ₹500 driver bata; SUV ₹20/km + ₹500 driver bata (130 km minimum). Round trip: Sedan ₹500 base + ₹15/km; SUV ₹500 base + ₹20/km. Hourly: ₹375/hour (1–2h), ₹350/hour (3–4h), ₹300/hour (5–12h); 10 km free/hour, extra km ₹20. Multi-day tours: ₹2,000/day + ₹12/km + hill charge (Sedan ₹300 / SUV ₹500), no driver bata.
          </p>
          <div class="flex items-center gap-3 text-white font-semibold">
            <span class="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-amber-400 text-xs">⭐ 4.9 / 5.0</span>
            <span class="text-xs text-slate-300">6,000+ Satisfied Customers</span>
          </div>
        </div>

        <!-- Quick Links & Local Discovery -->
        <div>
          <h4 class="text-white font-bold text-base mb-4 tracking-wide">Quick Navigation & Discovery</h4>
          <ul class="space-y-2">
            <li><a href="index.html" class="hover:text-amber-400 transition">Home</a></li>
            <li><a href="oneway.html" class="hover:text-amber-400 transition font-semibold text-white">🚖 One-Way Drop Taxi</a></li>
            <li><a href="hourly-rental.html" class="hover:text-amber-400 transition font-semibold text-white">⏱️ Hourly Car Rental</a></li>
            <li><a href="explore-tamil-nadu.html" class="text-amber-400 font-bold hover:underline transition">🧭 Explore Tamil Nadu Directory</a></li>
            <li><a href="explore-coimbatore.html" class="hover:text-amber-400 transition">🏙️ Explore Coimbatore (15 Areas)</a></li>
            <li><a href="destinations-tamil-nadu.html" class="hover:text-amber-400 transition">🗺️ Statewide Destinations Guide</a></li>
            <li><a href="make-my-trip.html" class="hover:text-amber-400 transition">✨ Get Taxi Trip Planner (Multi-Stop)</a></li>
            <li><a href="scenic-routes.html" class="hover:text-amber-400 transition">🌿 Hidden Gems & Scenic Routes</a></li>
            <li><a href="tariffs.html" class="hover:text-amber-400 transition">Tariff Rate Card & Rules</a></li>
            <li><a href="tours.html" class="hover:text-amber-400 transition">Holiday Tour Packages</a></li>
            <li><a href="blog.html" class="hover:text-amber-400 transition">Travel Guides & Blog</a></li>
            <li><a href="about.html" class="hover:text-amber-400 transition">About Get Taxi Kovai</a></li>
            <li><a href="contact.html" class="hover:text-amber-400 transition">24/7 Cab Booking & Contact</a></li>
            <li class="pt-2 border-t border-slate-800/80"><a href="privacy.html" class="hover:text-amber-400 transition text-xs text-slate-400">Privacy Policy</a></li>
            <li><a href="terms.html" class="hover:text-amber-400 transition text-xs text-slate-400">Terms & Conditions</a></li>
            <li><a href="cancellation-refund.html" class="hover:text-amber-400 transition text-xs text-slate-400">Cancellation & Refund Policy</a></li>
          </ul>
        </div>

        <!-- Popular Cab Routes -->
        <div>
          <h4 class="text-white font-bold text-base mb-4 tracking-wide">Popular Cab Routes</h4>
          <ul class="space-y-2.5 text-xs">
            <li><a href="tour-ooty-coonoor.html" class="hover:text-amber-400 transition flex items-center justify-between"><span>Coimbatore to Ooty Taxi</span> <span class="text-amber-400 font-semibold">2-Day Tour</span></a></li>
            <li><a href="tour-isha-yoga.html" class="hover:text-amber-400 transition flex items-center justify-between"><span>Coimbatore to Isha Yoga Adiyogi</span> <span class="text-amber-400 font-semibold">₹3,000</span></a></li>
            <li><a href="tour-valparai.html" class="hover:text-amber-400 transition flex items-center justify-between"><span>Coimbatore to Valparai 40 Bends</span> <span class="text-amber-400 font-semibold">Tour Package</span></a></li>
            <li><a href="tour-kodaikanal.html" class="hover:text-amber-400 transition flex items-center justify-between"><span>Coimbatore to Kodaikanal</span> <span class="text-amber-400 font-semibold">Tour Package</span></a></li>
            <li><a href="blog-coimbatore-airport-cjb-taxi-transfer-guide.html" class="hover:text-amber-400 transition flex items-center justify-between"><span>CJB Airport Transfers</span> <span class="text-amber-400 font-semibold">24/7 Pickup</span></a></li>
            <li><a href="blog-coimbatore-to-bangalore-bengaluru-one-way-drop-taxi-fares-guide.html" class="hover:text-amber-400 transition flex items-center justify-between"><span>Coimbatore to Bangalore Drop</span> <span class="text-amber-400 font-semibold">₹17/km</span></a></li>
          </ul>
        </div>

        <!-- Contact & 24/7 Hotline -->
        <div>
          <h4 class="text-white font-bold text-base mb-4 tracking-wide">24/7 Booking Desk</h4>
          <div class="space-y-3 text-sm">
            <div class="flex items-start gap-3">
              <span class="text-amber-400 mt-1">📍</span>
              <span>Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu 641012</span>
            </div>
            <div class="flex items-center gap-3">
              <span class="text-amber-400">📞</span>
              <a href="${PHONE_HREF}" data-conversion-intent="call" data-cta-location="footer_contact" class="text-white font-bold hover:text-amber-400 transition">+91 ${PHONE_DISPLAY}</a>
            </div>
            <div class="flex items-center gap-3">
              <span class="text-amber-400">✉️</span>
              <a href="mailto:booking@gettaxikovai.in" class="text-slate-300 hover:text-amber-400 transition">booking@gettaxikovai.in</a>
            </div>
            <div class="flex items-center gap-3">
              <span class="text-emerald-400">💬</span>
              <a href="${WHATSAPP_URL}" target="_blank" rel="noopener" data-conversion-intent="whatsapp" data-cta-location="footer_whatsapp" class="text-emerald-400 font-bold hover:underline">WhatsApp 24/7</a>
            </div>
            <div class="pt-3">
              <a href="${PHONE_HREF}" data-conversion-intent="call" data-cta-location="footer_button" class="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition">
                Call For Instant Cab
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- Legal Links & Rate Card Disclosures -->
      <div class="py-6 border-t border-slate-900 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-500">
        <div>
          <p class="text-slate-400 font-medium leading-relaxed">
            * Fast 10-Min Doorstep Pickup: Within Coimbatore Municipal Corporation limits, subject to peak traffic and vehicle availability.
          </p>
          <p class="text-slate-400 font-medium leading-relaxed mt-1">
            Tariffs: Local Sedan ₹80 base + ₹28/km; SUV ₹100 base + ₹45/km; add ₹150 when local distance exceeds 25 km. One-way: Sedan ₹17/km + ₹500 driver bata; SUV ₹20/km + ₹500 driver bata (130 km minimum). Round trip: Sedan ₹500 base + ₹15/km; SUV ₹500 base + ₹20/km. Hourly: ₹375/hour (1–2h), ₹350/hour (3–4h), ₹300/hour (5–12h); 10 km free/hour, extra km ₹20. Multi-day tours: ₹2,000/day + ₹12/km + hill charge (Sedan ₹300 / SUV ₹500), no driver bata.
          </p>
        </div>
        <div class="flex flex-wrap items-center md:justify-end gap-3 text-slate-400">
          <a href="privacy.html" class="hover:text-amber-400 transition">Privacy Policy</a>
          <span>•</span>
          <a href="terms.html" class="hover:text-amber-400 transition">Terms & Conditions</a>
          <span>•</span>
          <a href="cancellation-refund.html" class="hover:text-amber-400 transition">Cancellation & Refund Policy</a>
        </div>
      </div>

      <!-- Bottom Disclaimer & Copyright -->
      <div class="pt-6 border-t border-slate-900 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
        <p>© ${new Date().getFullYear()} Get Taxi Kovai (gettaxikovai.in). All rights reserved. Registered Call Taxi In Coimbatore, TN.</p>
        <div class="flex items-center gap-2 text-slate-400">
          <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>Zero Advance Required • Pay After Ride (Cash/UPI) • Free Cancellation Anytime</span>
        </div>
      </div>
    </div>
  </footer>

  <!-- MOBILE-OPTIMIZED FULL-WIDTH FIXED BOTTOM STICKY BAR (<640px) -->
  <div class="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 p-2 flex items-center gap-2 shadow-2xl">
    <a href="${PHONE_HREF}" data-conversion-intent="call" data-cta-location="sticky_mobile_bar" class="flex-1 flex items-center justify-center gap-2 py-3 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition active:scale-95">
      <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24 11.72 11.72 0 003.68.59 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1 11.72 11.72 0 00.59 3.68 1 1 0 01-.24 1.02l-2.23 2.09z"/></svg>
      <span>Call ${CALL_PHONE_DISPLAY}</span>
    </a>
    <a href="${WHATSAPP_URL}" target="_blank" rel="noopener" data-conversion-intent="whatsapp" data-cta-location="sticky_mobile_bar" class="flex-1 flex items-center justify-center gap-2 py-3 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition active:scale-95">
      <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
      <span>WhatsApp</span>
    </a>
  </div>

  <!-- DESKTOP FLOATING ACTION BUTTONS (>=640px) -->
  <div class="hidden sm:flex fixed bottom-5 right-5 z-50 items-center gap-3">
    <a href="${PHONE_HREF}" data-conversion-intent="call" data-cta-location="floating_desktop" class="flex items-center gap-2 px-4 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-xl hover:scale-105 transition-all border border-slate-950/10">
      <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24 11.72 11.72 0 003.68.59 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1 11.72 11.72 0 00.59 3.68 1 1 0 01-.24 1.02l-2.23 2.09z"/></svg>
      <span>Call ${CALL_PHONE_DISPLAY}</span>
    </a>
    <a href="${WHATSAPP_URL}" target="_blank" rel="noopener" data-conversion-intent="whatsapp" data-cta-location="floating_desktop" class="flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm shadow-xl hover:scale-105 transition-all border border-white/20">
      <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
      <span>WhatsApp Us</span>
    </a>
  </div>

  <!-- Common Client Script for Mobile Menu, Explore Dropdown & FAQ Accordions -->
  <script>
    document.addEventListener('DOMContentLoaded', () => {
      // Explore Tamil Nadu Desktop Dropdown Toggle
      const exploreWrapper = document.getElementById('explore-dropdown-wrapper');
      const exploreBtn = document.getElementById('explore-dropdown-btn');
      const exploreMenu = document.getElementById('explore-dropdown-menu');

      if (exploreBtn && exploreMenu && exploreWrapper) {
        exploreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          exploreMenu.classList.toggle('hidden');
        });
        exploreWrapper.addEventListener('mouseenter', () => {
          exploreMenu.classList.remove('hidden');
        });
        exploreWrapper.addEventListener('mouseleave', () => {
          exploreMenu.classList.add('hidden');
        });
        document.addEventListener('click', (e) => {
          if (!exploreWrapper.contains(e.target)) {
            exploreMenu.classList.add('hidden');
          }
        });
      }

      // Mobile Drawer Toggle
      const mobileBtn = document.getElementById('mobile-menu-btn');
      const mobileMenu = document.getElementById('mobile-menu');
      const openIcon = document.getElementById('menu-icon-open');
      const closeIcon = document.getElementById('menu-icon-close');

      if (mobileBtn && mobileMenu) {
        mobileBtn.addEventListener('click', () => {
          const isHidden = mobileMenu.classList.contains('hidden');
          if (isHidden) {
            mobileMenu.classList.remove('hidden');
            openIcon.classList.add('hidden');
            closeIcon.classList.remove('hidden');
          } else {
            mobileMenu.classList.add('hidden');
            openIcon.classList.remove('hidden');
            closeIcon.classList.add('hidden');
          }
        });
      }

      // FAQ Accordion
      document.querySelectorAll('.faq-toggle').forEach(button => {
        button.addEventListener('click', () => {
          const content = button.nextElementSibling;
          const icon = button.querySelector('.faq-icon');
          const isOpen = !content.classList.contains('hidden');
          
          if (isOpen) {
            content.classList.add('hidden');
            if (icon) icon.textContent = '+';
          } else {
            content.classList.remove('hidden');
            if (icon) icon.textContent = '−';
          }
        });
      });

      // Conversion tracking is handled centrally by /js/conversion-tracking.js
    });
  </script>
  `;
}

// Global Default Unified Schema for Google Ads & Local SEO
const DEFAULT_GLOBAL_SCHEMA = {
  "@context": "https://schema.org",
  "@type": ["TaxiService", "LocalBusiness"],
  "name": "Get Taxi Kovai",
  "image": "https://gettaxikovai.in/images/brand/og-banner.webp",
  "@id": "https://gettaxikovai.in/#taxiservice",
  "url": "https://gettaxikovai.in",
  "telephone": CALL_PHONE_E164,
  "email": "booking@gettaxikovai.in",
  "priceRange": "₹80 - ₹4800",
  "paymentAccepted": "Cash, UPI, Credit Card, Net Banking",
  "currenciesAccepted": "INR",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Cross Cut Road, Gandhipuram",
    "addressLocality": "Coimbatore",
    "addressRegion": "Tamil Nadu",
    "postalCode": "641012",
    "addressCountry": "IN"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 11.0168,
    "longitude": 76.9558
  },
  "areaServed": [
    { "@type": "City", "name": "Coimbatore" },
    { "@type": "AdministrativeArea", "name": "Tamil Nadu" },
    { "@type": "Place", "name": "Ooty" },
    { "@type": "Place", "name": "Coonoor" },
    { "@type": "Place", "name": "Kodaikanal" },
    { "@type": "Place", "name": "Valparai" },
    { "@type": "Place", "name": "Munnar" },
    { "@type": "Place", "name": "Palani" }
  ],
  "openingHoursSpecification": {
    "@type": "OpeningHoursSpecification",
    "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
    "opens": "00:00",
    "closes": "23:59"
  },
  "sameAs": [
    WHATSAPP_BASE_URL
  ]
};

// Helper to generate standard HTML shell
function generateHtmlPage({
  title,
  description,
  keywords,
  canonicalUrl,
  activeNav,
  extraHead = '',
  bodyContent,
  schemaJson = null
}) {
  const pageSchemas = schemaJson
    ? (Array.isArray(schemaJson) ? schemaJson : [schemaJson])
    : [];
  // Keep one canonical business entity per page. Page-specific details are merged
  // into the shared TaxiService entity instead of emitting duplicate @id nodes.
  const schemaById = new Map([[DEFAULT_GLOBAL_SCHEMA["@id"], { ...DEFAULT_GLOBAL_SCHEMA }]]);
  const additionalSchemas = [];
  for (const item of pageSchemas) {
    if (!item || typeof item !== 'object') continue;
    const existing = item["@id"] ? schemaById.get(item["@id"]) : null;
    if (existing) {
      const mergedTypes = [...new Set([
        ...(Array.isArray(existing["@type"]) ? existing["@type"] : [existing["@type"]]),
        ...(Array.isArray(item["@type"]) ? item["@type"] : [item["@type"]])
      ].filter(Boolean))];
      const mergedAreas = [...(existing.areaServed || []), ...(item.areaServed || [])];
      schemaById.set(item["@id"], {
        ...existing,
        ...item,
        "@type": mergedTypes,
        areaServed: [...new Map(mergedAreas.map(area => [
          typeof area === 'string' ? area : (area.name || JSON.stringify(area)),
          area
        ])).values()]
      });
    } else if (item["@id"]) {
      schemaById.set(item["@id"], item);
    } else {
      additionalSchemas.push(item);
    }
  }
  const finalSchema = [...schemaById.values(), ...additionalSchemas];
  const safeTitle = String(title || '').replace(/"/g, '&quot;');
  const safeDesc = String(description || '').replace(/"/g, '&quot;');
  const safeKeywords = String(keywords || '').replace(/"/g, '&quot;');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-387L71HHYR"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());

      gtag('config', 'G-387L71HHYR');
      gtag('config', 'AW-17918498714');
      gtag('config', 'GT-5NR4LTD2');
    </script>
    <!-- Centralized PII-Safe Conversion Tracking & Attribution -->
    <script src="/js/conversion-tracking.js" defer></script>
    <!-- Google Ads Click Fraud & IP Telemetry Radar -->
    <script src="/js/fraud-radar.js" defer></script>
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta name="robots" content="index,follow,max-image-preview:large" />
    <link rel="canonical" href="${canonicalUrl}" />
    
    <!-- Google Search Favicon Optimization (Exact match tag requirement) -->
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
    <link rel="icon" type="image/png" sizes="144x144" href="/favicon-144x144.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png" />
    <link rel="icon" type="image/png" sizes="512x512" href="/favicon-512x512.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="shortcut icon" href="/favicon.ico" />
    <link rel="manifest" href="/site.webmanifest" />
    
    <!-- Local SEO & GEO Meta Tags -->
    <meta name="geo.region" content="IN-TN" />
    <meta name="geo.placename" content="Coimbatore, Tamil Nadu, India" />
    <meta name="geo.position" content="11.0168;76.9558" />
    <meta name="ICBM" content="11.0168, 76.9558" />
    <meta name="theme-color" content="#FACC15" />
    
    <!-- Open Graph Meta Tags -->
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Get Taxi Kovai" />
    <meta property="og:image" content="https://gettaxikovai.in/images/brand/og-banner.webp" />
    <meta property="og:image:alt" content="Get Taxi Kovai — Coimbatore taxi and outstation cab service" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="https://gettaxikovai.in/images/brand/og-banner.webp" />

    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    
    <!-- Pre-compiled Minified Tailwind CSS -->
    <link rel="stylesheet" href="/styles.css" />
    <style>
      body { font-family: 'Plus Jakarta Sans', sans-serif; }
      h1, h2, h3, h4, h5, h6 { font-family: 'Outfit', sans-serif; }
    </style>

    <!-- Schema.org JSON-LD (Unified TaxiService + LocalBusiness for Google Ads & Local SEO) -->
    <script type="application/ld+json">
${JSON.stringify(finalSchema, null, 2)}
    </script>
    <!-- Google Places Autocomplete Styling -->
    <style>
      .pac-container {
        z-index: 99999 !important;
        border-radius: 12px !important;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.2) !important;
        border: 1px solid #e2e8f0 !important;
        font-family: 'Plus Jakarta Sans', sans-serif !important;
        margin-top: 4px !important;
      }
      .pac-item {
        padding: 9px 14px !important;
        font-size: 13px !important;
        cursor: pointer !important;
      }
      .pac-item:hover {
        background-color: #fef3c7 !important;
      }
      .pac-item-query {
        font-weight: 700 !important;
        color: #0f172a !important;
      }
    </style>
    ${(process.env.VITE_GOOGLE_MAPS_API_KEY && (String(bodyContent).includes('calc-pickup') || String(bodyContent).includes('calc-drop'))) ? `<script>
      window.addEventListener('DOMContentLoaded', function() {
        function loadGmaps() {
          if (document.getElementById('gmaps-script')) return;
          var s = document.createElement('script');
          s.id = 'gmaps-script';
          s.src = 'https://maps.googleapis.com/maps/api/js?key=${process.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=places';
          s.async = true;
          s.defer = true;
          document.head.appendChild(s);
        }
        var pickup = document.getElementById('calc-pickup') || document.getElementById('calc-pickup-input');
        var drop = document.getElementById('calc-drop') || document.getElementById('calc-drop-input');
        if (pickup || drop) {
          ['focus', 'pointerdown', 'touchstart'].forEach(function(evt) {
            if (pickup) pickup.addEventListener(evt, loadGmaps, { once: true, passive: true });
            if (drop) drop.addEventListener(evt, loadGmaps, { once: true, passive: true });
          });
          // Load Places only after a visitor interacts with a location field.
          // Avoids downloading and executing the Maps SDK on page load for visitors
          // who only read the page or use the call/WhatsApp buttons.
        }
      });
    </script>` : ''}
    ${extraHead}
  </head>
  <body class="bg-slate-50 text-slate-800 antialiased min-h-screen flex flex-col selection:bg-amber-400 selection:text-slate-950">
    ${getHeader(activeNav)}
    <main class="flex-grow">
      ${bodyContent}
    </main>
    ${getFooter()}
  </body>
</html>`;
}

console.log('Static generator template ready. Proceeding to build all pages...');

export {
  SITE_URL,
  CALL_PHONE_DISPLAY,
  CALL_PHONE_E164,
  CALL_PHONE_TEL,
  WHATSAPP_PHONE_DISPLAY,
  WHATSAPP_PHONE_E164,
  WHATSAPP_BASE_URL,
  PHONE_NUMBER,
  PHONE_DISPLAY,
  PHONE_HREF,
  WHATSAPP_URL,
  DEFAULT_GLOBAL_SCHEMA,
  getHeader,
  getFooter,
  generateHtmlPage
};
