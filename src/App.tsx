import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { HeroFareCalculator } from './components/HeroFareCalculator';
import { TourPackages } from './components/TourPackages';
import { TariffTable } from './components/TariffTable';
import { FleetShowcase } from './components/FleetShowcase';
import { DistanceMatrix } from './components/DistanceMatrix';
import { BlogSection } from './components/BlogSection';
import { Reviews } from './components/Reviews';
import { CorporateTravel } from './components/CorporateTravel';
import { RouteSilos } from './components/RouteSilos';
import { TaxiSchema } from './components/TaxiSchema';
import { BookingModal } from './components/BookingModal';
import { TrackBookingModal } from './components/TrackBookingModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { Footer } from './components/Footer';

import { TripType, VehicleCategory, BookingDetails, TourPackage } from './types';
import { VEHICLES, POPULAR_LOCATIONS } from './data/locations';
import { FAQS, FIXED_ROUTE_CARDS } from './data/tariffs';
import { CALL_PHONE_DISPLAY, CALL_PHONE_TEL, WHATSAPP_URL, WHATSAPP_PHONE_DISPLAY } from './data/contact';

import { Phone, MessageSquare, ShieldCheck, HelpCircle, ChevronDown, ChevronUp, Sparkles, Car, CheckCircle2, Clock } from 'lucide-react';

export default function App() {
  // Modal states
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [trackBookingOpen, setTrackBookingOpen] = useState(false);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);

  // Active FAQ Accordion state
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Selected Booking details
  const [selectedBookingData, setSelectedBookingData] = useState<{
    tripType: TripType;
    pickupLocation: string;
    dropLocation: string;
    distanceKm: number;
    vehicle: VehicleCategory;
    totalFare: number;
    baseFare: number;
    driverBata: number;
    estimatedTolls: number;
    daysCount: number;
    localPackageHours?: number;
  } | null>(null);

  // Saved bookings history
  const [savedBookings, setSavedBookings] = useState<BookingDetails[]>(() => {
    try {
      const stored = localStorage.getItem('covai_taxi_bookings');
      if (stored) {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed.filter((booking) =>
          booking &&
          typeof booking.id === 'string' &&
          typeof booking.passengerName === 'string' &&
          typeof booking.passengerPhone === 'string' &&
          typeof booking.pickupDate === 'string' &&
          typeof booking.pickupTime === 'string' &&
          typeof booking.totalFare === 'number' &&
          booking.id !== 'GTK-90437'
        ) : [];
      }
    } catch {
      // fallback
    }

    // Start with an empty history; only real customer-entered requests are stored.
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('covai_taxi_bookings', JSON.stringify(savedBookings));
    } catch {
      // ignore
    }
  }, [savedBookings]);

  const handleSelectBooking = (data: {
    tripType: TripType;
    pickupLocation: string;
    dropLocation: string;
    distanceKm: number;
    vehicle: VehicleCategory;
    totalFare: number;
    baseFare: number;
    driverBata: number;
    estimatedTolls: number;
    daysCount: number;
    localPackageHours?: number;
  }) => {
    setSelectedBookingData(data);
    setBookingModalOpen(true);
  };

  const handleSelectVehicleFromFleet = (vehicle: VehicleCategory) => {
    // The published ₹3,500 Ooty Bus Stand fare is a fixed Sedan fare.
    // Other vehicle categories require a confirmed quote rather than reusing Sedan pricing.
    const isSedan = vehicle.id === 'sedan';
    const fixedOotyFare = isSedan ? 3500 : 0;
    setSelectedBookingData({
      tripType: 'one-way',
      pickupLocation: '',
      dropLocation: 'Ooty Bus Stand Only',
      distanceKm: 87,
      vehicle,
      totalFare: fixedOotyFare,
      baseFare: fixedOotyFare,
      driverBata: 0,
      estimatedTolls: 0,
      daysCount: 1,
    });
    setBookingModalOpen(true);
  };

  const handleSelectTourBooking = (tour: TourPackage, vehicle: VehicleCategory, price: number) => {
    setSelectedBookingData({
      tripType: 'tour',
      pickupLocation: tour.pickupLocation,
      dropLocation: tour.title,
      distanceKm: tour.durationDays * 120,
      vehicle,
      totalFare: price,
      baseFare: price * 0.85,
      driverBata: tour.durationDays * vehicle.driverBataPerDay,
      estimatedTolls: 300,
      daysCount: tour.durationDays,
    });
    setBookingModalOpen(true);
  };

  const handleQuickBookNamedRoute = (dropId: string) => {
    const dropObj = POPULAR_LOCATIONS.find((l) => l.id === dropId || l.name.toLowerCase() === dropId.toLowerCase());
    const dropName = dropObj ? dropObj.name : dropId;
    const vehicle = VEHICLES.find((v) => v.id === 'sedan') || VEHICLES[1];
    const destinationLower = dropName.toLowerCase();
    const fixedRoute = FIXED_ROUTE_CARDS.find((card) => {
      if (card.id === 'r2' || card.route.toLowerCase().startsWith('airport to ')) return false;
      const destinations = card.route.toLowerCase().split(/[\/,]/).map((part) => part.trim()).filter(Boolean);
      return destinations.some((part) => destinationLower.includes(part) || (part.includes('ooty') && destinationLower.includes('ooty')));
    });

    if (fixedRoute) {
      setSelectedBookingData({
        tripType: 'one-way',
        pickupLocation: 'Coimbatore',
        dropLocation: fixedRoute.route,
        distanceKm: parseFloat(fixedRoute.distance.replace(/,/g, '')) || (dropObj?.distanceFromCbeKm ?? 0),
        vehicle,
        totalFare: fixedRoute.fare,
        baseFare: fixedRoute.fare,
        driverBata: 0,
        estimatedTolls: 0,
        daysCount: 1,
      });
      setBookingModalOpen(true);
      return;
    }

    const dist = dropObj?.distanceFromCbeKm ?? 0;
    const hasVerifiedDistance = Number.isFinite(dist) && dist > 0;
    const chargedKm = hasVerifiedDistance ? Math.max(dist, vehicle.minKmOneWay) : 0;
    const baseFare = chargedKm * 17;
    const driverBata = hasVerifiedDistance ? 500 : 0;
    setSelectedBookingData({
      tripType: 'one-way',
      pickupLocation: 'Coimbatore',
      dropLocation: dropName,
      distanceKm: chargedKm,
      vehicle,
      totalFare: baseFare + driverBata,
      baseFare,
      driverBata,
      estimatedTolls: 0,
      daysCount: 1,
    });
    setBookingModalOpen(true);
  };

  const handleQuickBookRoute = (
    pickup: string,
    drop: string,
    distanceKm: number,
    quote: { totalFare: number; fareType: 'fixed' | 'one-way'; baseFare: number; driverBata: number }
  ) => {
    const vehicle = VEHICLES.find((v) => v.id === 'sedan') || VEHICLES[1];
    setSelectedBookingData({
      tripType: 'one-way',
      pickupLocation: pickup,
      dropLocation: drop,
      distanceKm,
      vehicle,
      totalFare: quote.totalFare,
      baseFare: quote.baseFare,
      driverBata: quote.driverBata,
      estimatedTolls: 0,
      daysCount: 1,
    });
    setBookingModalOpen(true);
  };

  const handleSaveBooking = (newBooking: BookingDetails) => {
    setSavedBookings((prev) => [newBooking, ...prev]);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased selection:bg-slate-950 selection:text-white">
      {/* Schema.org Structured Data (JSON-LD) */}
      <TaxiSchema />

      {/* Navigation Header */}
      <Header
        onOpenTrackBooking={() => setTrackBookingOpen(true)}
        onOpenAiAssistant={() => setAiAssistantOpen(true)}
        onSelectTab={scrollToSection}
      />

      {/* Hero Section & Interactive Fare Calculator */}
      <HeroFareCalculator
        onSelectBooking={handleSelectBooking}
        onExploreTours={() => scrollToSection('tours')}
      />

      {/* Floating Call & WhatsApp Quick Bar for Mobile */}
      <div className="lg:hidden fixed bottom-4 left-4 right-4 z-30 flex gap-2.5">
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 bg-emerald-700 text-white py-3.5 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 shadow-2xl border border-emerald-600"
        >
          <MessageSquare className="w-4 h-4 fill-white/20" /> WhatsApp {WHATSAPP_PHONE_DISPLAY}
        </a>
        <a
          href={CALL_PHONE_TEL}
          className="flex-1 bg-slate-950 text-white py-3.5 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 shadow-2xl border border-slate-800"
        >
          <Phone className="w-4 h-4 fill-amber-400 text-amber-400" /> Call {CALL_PHONE_DISPLAY}
        </a>
      </div>

      {/* Trust Stats Bar */}
      <section className="bg-white border-y border-slate-200 py-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-2xl sm:text-4xl font-black text-slate-950 block mb-1" >24/7</span>
            <span className="text-xs text-slate-600 font-bold uppercase tracking-wider" >Booking Desk</span>
          </div>
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-2xl sm:text-4xl font-black text-slate-950 block mb-1">10 Mins</span>
            <span className="text-xs text-slate-600 font-bold uppercase tracking-wider">Doorstep Pickup Across Coimbatore</span>
          </div>
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-2xl sm:text-4xl font-black text-slate-950 block mb-1">Affordable Fares</span>
            <span className="text-xs text-slate-600 font-bold uppercase tracking-wider">Call Taxi In Coimbatore</span>
          </div>
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-2xl sm:text-4xl font-black text-slate-950 block mb-1" >4.6 ★</span>
            <span className="text-xs text-slate-600 font-bold uppercase tracking-wider" >Google Rating • 9 Reviews</span>
          </div>
        </div>
      </section>

      {/* Tour Packages Section */}
      <TourPackages onSelectTourBooking={handleSelectTourBooking} />

      {/* Tariff & Rate Card Section */}
      <TariffTable />

      {/* Fleet Overview Section */}
      <FleetShowcase onSelectVehicle={handleSelectVehicleFromFleet} />

      {/* Corporate & Executive Travel Section */}
      <CorporateTravel />

      {/* Route Distance Matrix */}
      <DistanceMatrix onQuickBookRoute={handleQuickBookRoute} />

      {/* Blog & Local History Section */}
      <BlogSection />

      {/* Customer Reviews Section */}
      <Reviews />

      {/* FAQs Section */}
      <section id="faqs" className="py-16 bg-white text-slate-900 border-t border-slate-200 relative">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-900 border border-amber-300 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3 shadow-sm">
              <HelpCircle className="w-3.5 h-3.5 text-amber-600" /> Frequently Asked Questions
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950">
              Everything You Need to Know About Get Taxi Kovai
            </h2>
          </div>

          <div className="space-y-3.5">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden transition-all duration-300 hover:border-slate-300 shadow-sm"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full text-left p-5 flex items-center justify-between gap-4 font-black text-sm sm:text-base text-slate-950 hover:text-blue-950 transition cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-amber-600 shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 text-xs sm:text-sm text-slate-700 leading-relaxed border-t border-slate-200 pt-3.5 font-medium">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Modals */}
      <BookingModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        bookingData={selectedBookingData}
        onSaveBooking={handleSaveBooking}
      />

      <TrackBookingModal
        isOpen={trackBookingOpen}
        onClose={() => setTrackBookingOpen(false)}
        savedBookings={savedBookings}
      />

      <AiAssistantModal
        isOpen={aiAssistantOpen}
        onClose={() => setAiAssistantOpen(false)}
      />

      {/* Popular Route Silos (SEO Footer Links) */}
      <RouteSilos onSelectRoute={(route) => handleQuickBookNamedRoute(route.name)} />

      {/* Footer */}
      <Footer
        onSelectTab={scrollToSection}
        onOpenTrackBooking={() => setTrackBookingOpen(true)}
        onOpenAiAssistant={() => setAiAssistantOpen(true)}
      />

      {/* MOBILE-OPTIMIZED FULL-WIDTH FIXED BOTTOM STICKY BAR (<640px) */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 p-2 flex items-center gap-2 shadow-2xl">
        <a
          href={CALL_PHONE_TEL}
          data-conversion-intent="call"
          className="flex-1 flex items-center justify-center gap-2 py-3 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition active:scale-95 cursor-pointer"
        >
          <Phone className="w-4 h-4 fill-slate-950" />
          <span>Call {CALL_PHONE_DISPLAY}</span>
        </a>
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          data-conversion-intent="whatsapp"
          className="flex-1 flex items-center justify-center gap-2 py-3 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition active:scale-95 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>WhatsApp</span>
        </a>
      </div>

      {/* DESKTOP FLOATING QUICK ACTION BUTTONS (>=640px) */}
      <div className="hidden sm:flex fixed bottom-5 right-5 z-50 items-center gap-3">
        <a
          href={CALL_PHONE_TEL}
          data-conversion-intent="call"
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-xl hover:scale-105 transition-all border border-slate-950/10 cursor-pointer"
        >
          <Phone className="w-4 h-4 fill-slate-950" />
          <span>Call {CALL_PHONE_DISPLAY}</span>
        </a>
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          data-conversion-intent="whatsapp"
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-xl hover:scale-105 transition-all border border-white/20 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>WhatsApp Us</span>
        </a>
      </div>
    </div>
  );
}
