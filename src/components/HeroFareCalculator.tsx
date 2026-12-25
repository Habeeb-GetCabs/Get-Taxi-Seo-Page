import React, { useState, useMemo, useEffect } from 'react';
import { TripType, LocationOption, VehicleCategory } from '../types';
import { POPULAR_LOCATIONS, VEHICLES } from '../data/locations';
import { FIXED_ROUTE_CARDS } from '../data/tariffs';
import { CALL_PHONE_DISPLAY, CALL_PHONE_TEL, WHATSAPP_BASE_URL } from '../data/contact';
import { LocationAutocompleteInput } from './LocationAutocompleteInput';
import { Car, MapPin, Calendar, Clock, ArrowRight, ShieldCheck, CheckCircle2, ChevronRight, Info, AlertCircle, Sparkles, Navigation, Phone, MessageSquare } from 'lucide-react';

interface HeroFareCalculatorProps {
  onSelectBooking: (bookingData: {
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
  }) => void;
  onExploreTours: () => void;
}

// Confirmed hourly package price is published for 1–2 hours only.
// Longer rentals require a dispatch quote until the owner approves longer tiers.
export const calculateLocalPackageFare = (hours: number): number => {
  return hours >= 1 && hours <= 2 ? hours * 375 : 0;
};

export const HeroFareCalculator: React.FC<HeroFareCalculatorProps> = ({
  onSelectBooking,
  onExploreTours,
}) => {
  const [tripType, setTripType] = useState<TripType>('local-ride');
  const [pickupAddress, setPickupAddress] = useState<string>('');
  const [dropAddress, setDropAddress] = useState<string>('');
  const [customKm, setCustomKm] = useState<string>('');
  const [useCustomKm, setUseCustomKm] = useState<boolean>(false);
  const [tripDays, setTripDays] = useState<number>(2);
  const [localHours, setLocalHours] = useState<number>(2);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('sedan');
  const [googleDistanceKm, setGoogleDistanceKm] = useState<number | null>(null);
  const [pickupIsSelected, setPickupIsSelected] = useState(false);
  const [dropIsSelected, setDropIsSelected] = useState(false);
  const [distanceLookupStatus, setDistanceLookupStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable' | 'error'>('idle');

  // Ensure valid vehicle selected when switching to hourly rentals
  useEffect(() => {
    if (tripType === 'local') {
      if (selectedVehicleId === 'tempo' || selectedVehicleId === 'hatchback') {
        setSelectedVehicleId('sedan');
      }
    }
  }, [tripType, selectedVehicleId]);

  // Use Google Maps driving distance when available. For known Coimbatore-origin outstation routes,
  // use the maintained route distance as a fallback. Never invent a generic 12/50 km distance.
  useEffect(() => {
    if (tripType === 'local' || useCustomKm || !pickupIsSelected || !dropIsSelected || !pickupAddress.trim() || !dropAddress.trim()) {
      setGoogleDistanceKm(null);
      setDistanceLookupStatus('idle');
      return;
    }

    const maps = (window as any).google?.maps;
    if (!maps?.DistanceMatrixService) {
      setGoogleDistanceKm(null);
      setDistanceLookupStatus('unavailable');
      return;
    }

    let cancelled = false;
    const timeout = window.setTimeout(() => {
      setDistanceLookupStatus('loading');
      try {
        const service = new maps.DistanceMatrixService();
        service.getDistanceMatrix(
          {
            origins: [pickupAddress],
            destinations: [dropAddress],
            travelMode: maps.TravelMode.DRIVING,
            unitSystem: maps.UnitSystem.METRIC,
          },
          (response: any, status: string) => {
            if (cancelled) return;
            const element = response?.rows?.[0]?.elements?.[0];
            if (status === 'OK' && element?.status === 'OK' && Number(element?.distance?.value) > 0) {
              setGoogleDistanceKm(Math.max(1, Math.round(Number(element.distance.value) / 1000)));
              setDistanceLookupStatus('ready');
            } else {
              setGoogleDistanceKm(null);
              setDistanceLookupStatus('error');
            }
          }
        );
      } catch (error) {
        if (!cancelled) {
          setGoogleDistanceKm(null);
          setDistanceLookupStatus('error');
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [pickupAddress, dropAddress, tripType, useCustomKm, pickupIsSelected, dropIsSelected]);

  // Calculate distance in KM
  const calculatedDistanceKm = useMemo(() => {
    if (tripType === 'local') {
      if (useCustomKm) {
        const parsed = parseFloat(customKm);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
      }
      return localHours * 10;
    }

    if (useCustomKm) {
      const parsed = parseFloat(customKm);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    }

    if (googleDistanceKm !== null) return googleDistanceKm;
    if (tripType === 'local-ride') return 0;

    const pickupLower = pickupAddress.toLowerCase();
    const dropLower = dropAddress.toLowerCase();

    const pickupLoc = POPULAR_LOCATIONS.find(
      (l) => pickupLower.includes(l.name.toLowerCase()) || pickupLower.includes(l.id)
    );
    const dropLoc = POPULAR_LOCATIONS.find(
      (l) => dropLower.includes(l.name.toLowerCase()) || dropLower.includes(l.id)
    );

    const isCoimbatoreOrigin =
      pickupLower.includes('coimbatore') ||
      pickupLower.includes('cbe') ||
      pickupLower.includes('cjb') ||
      pickupLower.includes('airport') ||
      pickupLoc?.category === 'coimbatore' ||
      pickupLoc?.category === 'airport';

    if (!isCoimbatoreOrigin) return 0;

    const isCityOrigin = pickupLoc?.category === 'coimbatore' ||
      (pickupLower.includes('coimbatore') && !pickupLower.includes('airport') && !pickupLower.includes('cjb'));
    if (isCityOrigin && dropLoc && dropLoc.distanceFromCbeKm > 0) {
      return dropLoc.distanceFromCbeKm;
    }

    const matchedCard = FIXED_ROUTE_CARDS.find((card) => {
      const routeLower = card.route.toLowerCase();
      if (routeLower.startsWith('airport to ')) {
        return (pickupLower.includes('airport') || pickupLower.includes('cjb')) &&
          dropLower.includes(routeLower.replace('airport to ', ''));
      }
      if (routeLower.includes('airport')) return false;
      const parts = routeLower.split(/[/,]/).map((p) => p.trim());
      return parts.some((p) => p.length > 2 && dropLower.includes(p));
    });

    if (matchedCard) {
      return parseFloat(matchedCard.distance.replace(/,/g, '')) || 0;
    }

    return 0;
  }, [pickupAddress, dropAddress, useCustomKm, customKm, tripType, localHours, googleDistanceKm]);

  // Selected vehicle object
  const selectedVehicle = useMemo(() => {
    return VEHICLES.find((v) => v.id === selectedVehicleId) || VEHICLES[1];
  }, [selectedVehicleId]);

  const hasSelectedDestination = useMemo(() => {
    if (tripType === 'local') return !!pickupAddress.trim() && (!useCustomKm || Number(customKm) > 0);
    if (tripType === 'local-ride') {
      return !!pickupAddress.trim() && (useCustomKm ? Number(customKm) > 0 : !!dropAddress.trim());
    }
    if (useCustomKm) return !!pickupAddress.trim() && !!customKm && Number(customKm) > 0;
    return !!dropAddress.trim() && !!pickupAddress.trim();
  }, [tripType, useCustomKm, customKm, dropAddress, pickupAddress]);

  // Vehicle categories displayed based on trip type
  const availableVehicles = useMemo(() => {
    if (tripType === 'local') {
      return [
        {
          id: 'sedan',
          name: 'Hatchback / Sedan (AC)',
          subTitle: 'Swift, Dzire, Etios, WagonR, Ritz',
          models: 'Swift Dzire, Toyota Etios, WagonR, Ritz AC',
          passengers: 4,
          luggage: 3,
          ac: true,
          ratePerKmOneWay: 17,
          ratePerKmRoundTrip: 15,
          minKmOneWay: 130,
          minKmRoundTripPerDay: 250,
          driverBataPerDay: 500,
          isCustomQuote: false,
        },
        {
          id: 'suv',
          name: '6-Seater Family SUV',
          subTitle: 'Maruti Ertiga, Mahindra Xylo, Lodgy',
          models: 'Maruti Ertiga, Mahindra Xylo AC',
          passengers: 6,
          luggage: 4,
          ac: true,
          ratePerKmOneWay: 20,
          ratePerKmRoundTrip: 20,
          minKmOneWay: 130,
          minKmRoundTripPerDay: 250,
          driverBataPerDay: 500,
          isCustomQuote: true,
        },
        {
          id: 'crysta',
          name: 'Premium Innova Crysta',
          subTitle: 'VIP Luxury 7-Seater Ride',
          models: 'Toyota Innova Crysta AC',
          passengers: 7,
          luggage: 5,
          ac: true,
          ratePerKmOneWay: 0,
          ratePerKmRoundTrip: 0,
          minKmOneWay: 130,
          minKmRoundTripPerDay: 250,
          driverBataPerDay: 0,
          isCustomQuote: true,
        },
      ];
    }

    return VEHICLES.map((v) => ({
      ...v,
      isCustomQuote: tripType === 'airport' || (v.id !== 'sedan' && v.id !== 'suv'),
    }));
  }, [tripType]);

  // Tariff Card Matching & Fare Engine (computes total backend fare without exposing price formulas)
  const fareBreakdown = useMemo(() => {
    const v = selectedVehicle;

    if (tripType === 'local-ride') {
      if (!pickupAddress.trim() || (!useCustomKm && !dropAddress.trim())) {
        return {
          chargedKm: 0,
          ratePerKm: 0,
          baseFare: 0,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: 0,
          isCustomQuote: false,
          notes: 'Enter pickup and drop locations. A fare is shown only when a reliable driving distance is available.',
        };
      }
      if (selectedVehicleId !== 'sedan' && selectedVehicleId !== 'suv') {
        return {
          chargedKm: calculatedDistanceKm,
          ratePerKm: 0,
          baseFare: 0,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: 0,
          isCustomQuote: true,
          notes: 'Please call us for the confirmed local fare for this vehicle category.',
        };
      }
      if (calculatedDistanceKm <= 0) {
        return {
          chargedKm: 0,
          ratePerKm: 0,
          baseFare: 0,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: 0,
          isCustomQuote: false,
          notes: distanceLookupStatus === 'loading'
            ? 'Calculating driving distance with Google Maps.'
            : 'A verified local driving distance is unavailable. Enter Custom KM to calculate the fare.',
        };
      }
      const dist = Math.max(1, calculatedDistanceKm);
      const isSuv = selectedVehicleId === 'suv';
      const baseAmount = isSuv ? 100 : 80;
      const ratePerKm = isSuv ? 45 : 28;
      const outOfCityCharge = dist > 25 ? 150 : 0;
      const baseFare = baseAmount + Math.round(dist * ratePerKm) + outOfCityCharge;
      return {
        chargedKm: dist,
        ratePerKm,
        baseFare,
        driverBata: 0,
        estimatedTolls: 0,
        totalFare: baseFare,
        isCustomQuote: false,
        notes: 'Local fare estimate based on the selected vehicle and trip distance.',
      };
    }

    if (tripType === 'local') {
      const isSuvOrCrysta = selectedVehicleId === 'suv' || selectedVehicleId === 'crysta';
      const hours = localHours || 2;
      const includedKm = hours * 10;

      if (!pickupAddress.trim()) {
        return {
          chargedKm: includedKm,
          ratePerKm: 0,
          baseFare: 0,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: 0,
          isCustomQuote: isSuvOrCrysta || hours > 2,
          notes: `Enter your pickup location in Coimbatore for the ${hours}-hour rental.`,
          packageHours: hours,
        };
      }

      if (isSuvOrCrysta || hours > 2) {
        return {
          chargedKm: includedKm,
          ratePerKm: 0,
          baseFare: 0,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: 0,
          isCustomQuote: true,
          notes: isSuvOrCrysta
            ? `Hourly rental for ${selectedVehicleId === 'suv' ? '6-Seater Family SUV' : 'Premium Innova Crysta'} requires a confirmed quote. Call ${CALL_PHONE_DISPLAY}.`
            : 'Hourly rates are published for 1–2 hours only. Call dispatch for a confirmed quote for 3+ hours.',
          packageHours: hours,
        };
      }

      if (useCustomKm && calculatedDistanceKm <= 0) {
        return {
          chargedKm: includedKm,
          ratePerKm: 20,
          baseFare: hours * 375,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: 0,
          isCustomQuote: false,
          notes: 'Enter the estimated total kilometres to calculate any distance beyond the included allowance.',
          packageHours: hours,
        };
      }

      const actualKm = useCustomKm ? calculatedDistanceKm : includedKm;
      const extraKm = Math.max(0, actualKm - includedKm);
      const baseFare = hours * 375;
      const extraFare = extraKm * 20;
      return {
        chargedKm: actualKm,
        ratePerKm: extraKm > 0 ? 20 : 0,
        baseFare,
        driverBata: 0,
        estimatedTolls: 0,
        totalFare: baseFare + extraFare,
        isCustomQuote: false,
        notes: `Hourly Sedan rental: ₹375/hour, ${includedKm} km included. ${extraKm > 0 ? extraKm + ' extra km × ₹20/km.' : 'Additional distance, if any, is ₹20/km.'}`,
        packageHours: hours,
      };
    }

    if (tripType === 'airport') {
      if (!pickupAddress.trim() && !dropAddress.trim()) {
        return {
          chargedKm: 0,
          ratePerKm: 0,
          baseFare: 0,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: 0,
          isCustomQuote: false,
          notes: `Enter your doorstep address or flight details for Coimbatore Airport transfer.`,
        };
      }
      return {
        chargedKm: calculatedDistanceKm,
        ratePerKm: 0,
        baseFare: 0,
        driverBata: 0,
        estimatedTolls: 0,
        totalFare: 0,
        isCustomQuote: true,
        notes: 'Coimbatore Airport transfer: call or WhatsApp for a confirmed fare and pickup time.',
      };
    }

    if (!hasSelectedDestination) {
      return {
        chargedKm: 0,
        ratePerKm: 0,
        baseFare: 0,
        driverBata: 0,
        estimatedTolls: 0,
        totalFare: 0,
        isCustomQuote: false,
        notes: 'Enter pickup address and destination location above to calculate fare.',
      };
    }

    if (tripType === 'one-way') {
      const dropLower = (useCustomKm ? `Custom Location (${customKm} km)` : dropAddress).toLowerCase();

      const pickupLower = pickupAddress.toLowerCase();
      const isAirportPickup = pickupLower.includes('airport') || pickupLower.includes('cjb');
      const isCityPickup = (pickupLower.includes('coimbatore') || pickupLower.includes('cbe')) && !isAirportPickup;
      const fixedRoute = selectedVehicleId === 'sedan' && (isCityPickup || isAirportPickup)
        ? FIXED_ROUTE_CARDS.find((card) => {
            if (card.id === 'r2') return false;
            const route = card.route.toLowerCase();
            if (route.startsWith('airport to ')) {
              return isAirportPickup && dropLower.includes(route.replace('airport to ', ''));
            }
            if (route.includes('airport') || !isCityPickup) return false;
            const destinations = route.split(/[\/,]/).map((part) => part.trim()).filter(Boolean);
            return destinations.some((part) => dropLower.includes(part) || (part.includes('ooty') && dropLower.includes('ooty')));
          })
        : undefined;

      if (fixedRoute) {
        return {
          chargedKm: calculatedDistanceKm,
          ratePerKm: 0,
          baseFare: fixedRoute.fare,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: fixedRoute.fare,
          isCustomQuote: false,
          notes: `Published fixed route fare for ${fixedRoute.route}. Tolls and applicable permits are extra where applicable.`,
        };
      }

      const isSedan = selectedVehicleId === 'sedan';
      const isSuv = selectedVehicleId === 'suv';
      if (!isSedan && !isSuv) {
        return {
          chargedKm: calculatedDistanceKm > 0 ? Math.max(calculatedDistanceKm, 130) : 0,
          ratePerKm: 0,
          baseFare: 0,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: 0,
          isCustomQuote: true,
          notes: 'Please call us for the confirmed one-way fare for this vehicle category.',
        };
      }

      if (calculatedDistanceKm <= 0) {
        return {
          chargedKm: 0,
          ratePerKm: 0,
          baseFare: 0,
          driverBata: 0,
          estimatedTolls: 0,
          totalFare: 0,
          isCustomQuote: false,
          notes: distanceLookupStatus === 'loading'
            ? 'Calculating driving distance with Google Maps.'
            : 'A verified route distance is unavailable. Enter Custom KM or call for a confirmed quote.',
        };
      }
      const chargedKm = Math.max(calculatedDistanceKm, 130);
      const ratePerKm = isSuv ? 20 : 17;
      const baseFare = chargedKm * ratePerKm;
      const driverBata = 500;
      const total = baseFare + driverBata;

      return {
        chargedKm,
        ratePerKm,
        baseFare,
        driverBata,
        estimatedTolls: 0,
        totalFare: total,
        isCustomQuote: false,
        notes: `One-way outstation estimate: ₹${ratePerKm}/km, minimum 130 km, plus ₹500 driver bata. Tolls and applicable permits are extra.`,
      };
    }

    // Only Sedan and SUV round-trip rates are currently published as standard tariffs.
    if (selectedVehicleId !== 'sedan' && selectedVehicleId !== 'suv') {
      return {
        chargedKm: calculatedDistanceKm,
        ratePerKm: 0,
        baseFare: 0,
        driverBata: 0,
        estimatedTolls: 0,
        totalFare: 0,
        isCustomQuote: true,
        notes: 'Please call us for the confirmed round-trip fare for this vehicle category.',
      };
    }

    if (calculatedDistanceKm <= 0) {
      return {
        chargedKm: 0,
        ratePerKm: 0,
        baseFare: 0,
        driverBata: 0,
        estimatedTolls: 0,
        totalFare: 0,
        isCustomQuote: false,
        notes: distanceLookupStatus === 'loading'
          ? 'Calculating driving distance with Google Maps.'
          : 'A verified route distance is unavailable. Enter Custom KM or call for a confirmed quote.',
      };
    }

    // Round-trip outstation: minimum coverage applies per day.
    const totalMinKm = v.minKmRoundTripPerDay * tripDays;
    const actualTotalKm = Math.max(calculatedDistanceKm * 2, totalMinKm);
    const ratePerKm = selectedVehicleId === 'suv' ? 20 : 15;
    const baseFare = 500 + actualTotalKm * ratePerKm;
    const driverBata = 0;
    const estimatedTolls = 0;

    return {
      chargedKm: actualTotalKm,
      ratePerKm,
      baseFare,
      driverBata,
      estimatedTolls,
      totalFare: baseFare,
      isCustomQuote: false,
      notes: `Round-trip outstation estimate: ₹500 base + ₹${ratePerKm}/km. Minimum coverage is ${v.minKmRoundTripPerDay} km per day; tolls and applicable permits are extra.`,
    };
  }, [calculatedDistanceKm, customKm, distanceLookupStatus, dropAddress, hasSelectedDestination, localHours, pickupAddress, selectedVehicle, selectedVehicleId, tripDays, tripType, useCustomKm]);

  const handleBookingSubmit = () => {
    const pickupName = pickupAddress || 'Coimbatore Doorstep Pickup';
    const dropName = tripType === 'local'
      ? `Hourly Rental (${localHours} Hrs${useCustomKm && customKm ? `, ${customKm} km total` : ''})`
      : useCustomKm
      ? `Custom Location (${customKm} km)`
      : tripType === 'local-ride'
      ? dropAddress || 'Coimbatore Local Drop'
      : dropAddress || 'Outstation Destination';

    onSelectBooking({
      tripType,
      pickupLocation: pickupName,
      dropLocation: dropName,
      distanceKm: calculatedDistanceKm,
      vehicle: selectedVehicle,
      totalFare: fareBreakdown.totalFare,
      baseFare: fareBreakdown.baseFare,
      driverBata: fareBreakdown.driverBata,
      estimatedTolls: fareBreakdown.estimatedTolls,
      daysCount: tripDays,
      localPackageHours: fareBreakdown.packageHours,
    });
  };


  return (
    <div id="estimator" className="relative bg-slate-950 text-white overflow-hidden pt-28 sm:pt-36 lg:pt-40 pb-16 lg:pb-24 border-b border-slate-800">
      {/* Background Ooty Scenic Nilgiri Hills Image & Gradient Overlays */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-25 scale-105 pointer-events-none transition-transform duration-1000"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=2000&q=85')`
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-950/80 to-slate-950 pointer-events-none" />

      {/* Ambient Glow Effects */}
      <div className="absolute top-0 left-1/4 w-[32rem] h-[32rem] bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[32rem] h-[32rem] bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 w-full max-w-7xl h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 relative z-10">
        {/* Hero Header Badge & Multicolor Block Title */}
        <div className="text-center max-w-4xl mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 bg-slate-900/90 border border-slate-700/80 text-amber-300 px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold mb-5 shadow-xl backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Coimbatore Taxi Service • 24/7 Booking</span>
          </div>

          {/* Headline with exact uppercase heavy geometric font & multi-color layout */}
          <h1 className="font-['Outfit','Syne',sans-serif] text-4xl sm:text-6xl lg:text-7xl font-[900] tracking-tight text-white uppercase leading-[1.05] mb-5 mx-auto drop-shadow-xl">
            <span className="block text-amber-400">PREMIUM COIMBATORE CALL TAXI</span>
            <span className="block text-white text-2xl sm:text-4xl lg:text-5xl mt-2 tracking-wider font-extrabold text-slate-200">
              CLEAR FARES • DIRECT BOOKING SUPPORT
            </span>
            <span className="block text-orange-500 text-3xl sm:text-5xl lg:text-6xl mt-1">
              ONE-WAY DROPS &amp; HILL STATION TOURS
            </span>
          </h1>

          <p className="text-slate-200 text-sm sm:text-base leading-relaxed font-semibold max-w-3xl mx-auto mb-2 bg-slate-900/80 border border-slate-800 p-3 rounded-2xl">
            <span className="text-amber-400">Round Trip: Sedan ₹500 base + ₹15/km • SUV ₹500 base + ₹20/km</span>
            <span className="text-slate-500 mx-2">|</span>
            <span className="text-amber-400">One Way: Sedan ₹17/km • SUV ₹20/km</span>
            <span className="text-slate-500 mx-2">|</span>
            <span className="text-amber-400">Hourly Sedan ₹375/hr (1–2 hrs)</span>
          </p>
          <p className="text-slate-400 text-xs sm:text-sm leading-relaxed font-normal max-w-2xl mx-auto">
            Experience taxi travel across Coimbatore and South India, with clear per-kilometre fares, comfortable cabs, outstation drops and airport transfers.
            <span className="block text-[11px] text-slate-500 mt-1">*Pickup timing is confirmed by dispatch when your request is accepted.</span>
          </p>
        </div>

        {/* Main Interactive Calculator Console Card */}
        <div className="bg-[#0d1627]/95 backdrop-blur-2xl border border-slate-800 rounded-3xl shadow-2xl p-4 sm:p-8">
          {/* Trip Type Selector Tabs: 1. Local Ride, 2. Hourly Rental, 3. One-Way, 4. Outstation */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-950/90 p-2 rounded-2xl border border-slate-800/90 mb-6">
            <button
              onClick={() => setTripType('local-ride')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                tripType === 'local-ride'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <MapPin className={`w-4 h-4 ${tripType === 'local-ride' ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>Local Ride</span>
            </button>

            <button
              onClick={() => setTripType('local')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                tripType === 'local'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Clock className={`w-4 h-4 ${tripType === 'local' ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>Hourly Rental</span>
            </button>

            <button
              onClick={() => setTripType('one-way')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                tripType === 'one-way'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Navigation className={`w-4 h-4 ${tripType === 'one-way' ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>One-Way</span>
            </button>

            <button
              onClick={() => setTripType('round-trip')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                tripType === 'round-trip'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Car className={`w-4 h-4 ${tripType === 'round-trip' ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>Outstation</span>
            </button>

            <button
              onClick={() => setTripType('airport')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                tripType === 'airport'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Car className={`w-4 h-4 ${tripType === 'airport' ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>Airport Drop</span>
            </button>

            <button
              onClick={onExploreTours}
              className="col-span-2 sm:col-span-1 flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-bold bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/30 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Tour Packages</span>
            </button>
          </div>

          {/* Form Controls Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end mb-6">
            {/* Pickup Location */}
            <div className="md:col-span-4">
              <LocationAutocompleteInput
                label={tripType === 'local-ride' ? 'Pickup Area / Landmark' : 'Pickup Location'}
                value={pickupAddress}
                onChange={(address) => { setPickupAddress(address); setPickupIsSelected(false); }}
                onPlaceSelected={() => setPickupIsSelected(true)}
                placeholder="Type doorstep, area or hotel address..."
                isPickup={true}
              />
            </div>

            {/* Drop Location / Hourly Rental Selection */}
            {tripType === 'local' ? (
              <div className="md:col-span-5 space-y-1.5">
                <label className="text-xs font-bold text-slate-200 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-400" /> Hourly Rental Package
                  </span>
                  <span className="text-[11px] text-amber-400 font-semibold">
                    ₹375/hr (1–2 hrs; 10 KM included/hr)
                  </span>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 4, 8, 12].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setLocalHours(h)}
                      className={`py-2 px-1 rounded-xl text-xs font-bold border transition text-center cursor-pointer ${
                        localHours === h
                          ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-md font-black'
                          : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:border-amber-400/50'
                      }`}
                    >
                      {h} Hrs ({h <= 2 ? h * 10 + 'km' : 'Quote'})
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-1 bg-slate-900 border border-slate-700 rounded-xl p-2">
                  <button type="button" onClick={() => setUseCustomKm(!useCustomKm)} className="text-[11px] text-amber-400 font-bold hover:underline">
                    {useCustomKm ? 'Use included KM' : 'Enter total KM'}
                  </button>
                  {useCustomKm && <input type="number" min="1" placeholder="Total KM" value={customKm} onChange={(e) => setCustomKm(e.target.value)} className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-0.5 text-xs text-white text-center font-bold" />}
                </div>
                <div className="flex items-center gap-2 mt-1 bg-slate-900 border border-slate-700 rounded-xl p-2">
                  <span className="text-xs text-slate-400 font-medium pl-1">Custom Hours:</span>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    value={localHours}
                    onChange={(e) => setLocalHours(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-0.5 text-xs text-white text-center font-bold"
                  />
                  <span className="text-xs text-amber-400 font-extrabold">
                    = {localHours <= 2 ? '₹' + calculateLocalPackageFare(localHours).toLocaleString('en-IN') : 'Call for Quote'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="md:col-span-5 space-y-1.5">
                <div className="flex justify-between items-center mb-1">
                  {tripType !== 'local' && tripType !== 'airport' && (
                    <button
                      type="button"
                      onClick={() => setUseCustomKm(!useCustomKm)}
                      className="text-[11px] text-amber-400 hover:underline font-bold ml-auto cursor-pointer"
                    >
                      {useCustomKm ? '← Use Location Address' : 'Enter Custom KM →'}
                    </button>
                  )}
                </div>

                {useCustomKm ? (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-200">Custom Distance (KM)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder="e.g. 140"
                        value={customKm}
                        onChange={(e) => setCustomKm(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-amber-400"
                      />
                      <span className="text-xs text-slate-400 font-bold">KM</span>
                    </div>
                  </div>
                ) : (
                  <LocationAutocompleteInput
                    label={tripType === 'local-ride' ? 'Local Drop Area / Street' : 'Destination / Drop Location'}
                    value={dropAddress}
                    onChange={(address) => { setDropAddress(address); setDropIsSelected(false); }}
                    onPlaceSelected={() => setDropIsSelected(true)}
                    placeholder={tripType === 'local-ride' ? 'Type local drop area (e.g., RS Puram, Saravanampatti)...' : 'Type any city, town or destination...'}
                    isPickup={false}
                  />
                )}
              </div>
            )}

            {/* Trip Days (Only for Round Trip) */}
            {tripType === 'round-trip' ? (
              <div className="md:col-span-3 space-y-1.5">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" /> Total Days
                </label>
                <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl p-1">
                  <button
                    onClick={() => setTripDays(Math.max(1, tripDays - 1))}
                    className="px-3 py-1 bg-slate-800 border border-slate-700 text-white rounded-lg font-bold hover:bg-slate-700 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="flex-1 text-center font-bold text-sm text-white">
                    {tripDays} {tripDays === 1 ? 'Day' : 'Days'}
                  </span>
                  <button
                    onClick={() => setTripDays(tripDays + 1)}
                    className="px-3 py-1 bg-slate-800 border border-slate-700 text-white rounded-lg font-bold hover:bg-slate-700 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ) : tripType === 'local' ? (
              <div className="md:col-span-3 bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Package Duration
                  </span>
                  <span className="text-base font-black text-white">
                    {localHours} Hours
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Service Area
                  </span>
                  <span className="text-xs font-bold text-amber-400">
                    Coimbatore City
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {/* Vehicle Selection Grid */}
          <div className="mb-6">
            <label className="text-xs font-extrabold text-slate-200 block mb-3 uppercase tracking-wider">
              Step 2: Choose Your Vehicle Category
            </label>
            <div className={`grid gap-3 ${tripType === 'local' ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'}`}>
              {availableVehicles.map((v) => {
                const isSelected = selectedVehicleId === v.id;
                let itemTotalDisplay = '';

                if (tripType === 'local-ride') {
                  if (v.id !== 'sedan' && v.id !== 'suv') {
                    itemTotalDisplay = 'Call for Quote';
                  } else if (v.id !== selectedVehicleId) {
                    itemTotalDisplay = 'Select to Calculate';
                  } else if (fareBreakdown.totalFare > 0) {
                    itemTotalDisplay = `₹${fareBreakdown.totalFare.toLocaleString('en-IN')}`;
                  } else {
                    itemTotalDisplay = distanceLookupStatus === 'loading' ? 'Calculating Distance' : 'Enter Custom KM';
                  }
                } else if (tripType === 'local') {
                  if (v.id === 'suv' || v.id === 'crysta' || localHours > 2) {
                    itemTotalDisplay = 'Call for Quote';
                  } else if (v.id !== selectedVehicleId) {
                    itemTotalDisplay = 'Select to Calculate';
                  } else if (fareBreakdown.totalFare > 0) {
                    itemTotalDisplay = `₹${fareBreakdown.totalFare.toLocaleString('en-IN')}`;
                  } else {
                    itemTotalDisplay = useCustomKm ? 'Enter Total KM' : 'Enter Pickup';
                  }
                } else if (tripType === 'airport') {
                  itemTotalDisplay = 'Call for Quote';
                } else if (tripType === 'one-way') {
                  if (v.id !== 'sedan' && v.id !== 'suv') {
                    itemTotalDisplay = 'Call for Quote';
                  } else if (v.id !== selectedVehicleId) {
                    itemTotalDisplay = 'Select to Calculate';
                  } else if (fareBreakdown.totalFare > 0) {
                    itemTotalDisplay = `₹${fareBreakdown.totalFare.toLocaleString('en-IN')}`;
                  } else {
                    itemTotalDisplay = distanceLookupStatus === 'loading' ? 'Calculating Distance' : 'Enter Custom KM';
                  }
                } else if (tripType === 'round-trip') {
                  if (v.id !== 'sedan' && v.id !== 'suv') {
                    itemTotalDisplay = 'Call for Quote';
                  } else if (v.id !== selectedVehicleId) {
                    itemTotalDisplay = 'Select to Calculate';
                  } else if (hasSelectedDestination && fareBreakdown.totalFare > 0) {
                    itemTotalDisplay = `₹${fareBreakdown.totalFare.toLocaleString('en-IN')}`;
                  } else {
                    itemTotalDisplay = distanceLookupStatus === 'loading' ? 'Calculating Distance' : 'Enter Custom KM';
                  }
                }

                return (
                  <div
                    key={v.id}
                    onClick={() => setSelectedVehicleId(v.id)}
                    className={`cursor-pointer rounded-2xl p-3.5 border transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-400 ring-2 ring-amber-400/40 shadow-xl shadow-amber-400/10'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-600 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-extrabold text-sm text-white">{v.name}</span>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-1 mb-2 font-medium">{v.models}</p>
                      <div className="flex items-center gap-2 text-[11px] text-slate-300 font-semibold mb-3">
                        <span className="bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">👥 {v.passengers} Seats</span>
                        <span className="bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">🧳 {v.luggage} Bags</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                      <div>
                        <span className={`font-black ${tripType === 'local' && (v.id === 'suv' || v.id === 'crysta') ? 'text-xs text-amber-400 font-extrabold' : 'text-base text-white'}`}>
                          {itemTotalDisplay}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg ${
                          isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Fare Summary Box - Clean customer-facing view without price math or basefare/km breakdown */}
          <div className="bg-slate-950 text-white border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl mb-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                    Booking Rate & Trip Terms
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-medium">{fareBreakdown.notes}</p>

                {tripType === 'local' && (selectedVehicleId === 'suv' || selectedVehicleId === 'crysta') ? (
                  <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-3 text-xs text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-extrabold text-amber-300 block text-sm">
                        📞 Call Us for Best Price: {selectedVehicleId === 'suv' ? '6-Seater Family SUV' : 'Premium Innova Crysta'}
                      </span>
                      <span className="text-slate-300 text-xs">
                        Hourly rental for {localHours} Hours. Driver and pickup details are shared after booking confirmation.
                      </span>
                    </div>
                    <a
                      href={CALL_PHONE_TEL}
                      className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1 transition shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5 fill-slate-950" />
                      <span>{CALL_PHONE_DISPLAY}</span>
                    </a>
                  </div>
                ) : (
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Estimated Fare (tolls / permits extra)</span>
                      <span className="text-lg font-black text-amber-400">
                        {fareBreakdown.totalFare > 0
                          ? `₹${fareBreakdown.totalFare.toLocaleString('en-IN')}`
                          : 'Enter Locations to Calculate'}
                      </span>
                    </div>
                    <div className="text-right text-[11px] text-slate-400 font-medium">
                      ✓ No Hidden Charges • Zero Advance Required
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              {tripType === 'local' && (selectedVehicleId === 'suv' || selectedVehicleId === 'crysta') ? (
                <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-2">
                  <a
                    href={CALL_PHONE_TEL}
                    data-conversion-intent="call"
                    className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base px-8 py-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Phone className="w-5 h-5 fill-slate-950" />
                    <span>Call {CALL_PHONE_DISPLAY} for Best Price</span>
                  </a>
                  <a
                    href={`${WHATSAPP_BASE_URL}?text=Hi%20Get%20Taxi%20Kovai,%20please%20quote%20hourly%20rental%20tariff%20for%20${encodeURIComponent(selectedVehicleId === 'suv' ? '6-Seater Family SUV' : 'Premium Innova Crysta')}%20for%20${localHours}%20Hours%20in%20Coimbatore.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-conversion-intent="whatsapp"
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 transition text-center"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp Us for Best Price</span>
                  </a>
                </div>
              ) : (
                <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-2">
                  <button
                    onClick={handleBookingSubmit}
                    className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base px-8 py-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <span>{fareBreakdown.isCustomQuote || fareBreakdown.totalFare <= 0 ? 'Request a Quote' : 'Create Booking Request'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>

                  <a
                    href={`${WHATSAPP_BASE_URL}?text=${encodeURIComponent(
                      `Hi Get Taxi Kovai, I want to book a cab in Coimbatore. Route: ${pickupAddress || 'Coimbatore'} to ${dropAddress || 'Destination'} (${selectedVehicle.name}). ` +
                      (fareBreakdown.totalFare > 0 ? `Estimated Fare: ₹${fareBreakdown.totalFare}. ` : '') +
                      `Please confirm driver & cab details!`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-conversion-intent="whatsapp"
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-4 rounded-xl flex items-center justify-center gap-1.5 transition text-center"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Send Booking Request via WhatsApp</span>
                  </a>

                  <p className="text-[11px] text-center text-slate-400">
                    ⚡ Zero advance required • Pay after ride (Cash/UPI)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Key Value Props Bar with explicit trust badges */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-slate-800 text-xs text-slate-300 font-semibold">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Zero Advance Required</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Pay After Ride (Cash/UPI)</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Cancellation Terms Shared at Booking</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Pickup timing confirmed by dispatch</span>
            </div>
          </div>
        </div>

        {/* Local Landing Area Chips for Popular Hubs */}
        <div className="mt-8 text-center">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
            Popular Coimbatore Pickup Hubs & Drop Points:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {[
              { label: 'Gandhipuram Bus Stand', address: 'Gandhipuram Central Bus Stand, Coimbatore' },
              { label: 'CJB Airport', address: 'Coimbatore International Airport (CJB), Peelamedu' },
              { label: 'Coimbatore Jn Railway Station', address: 'Coimbatore Junction Railway Station (CBE)' },
              { label: 'RS Puram', address: 'RS Puram, DB Road, Coimbatore' },
              { label: 'Peelamedu', address: 'Peelamedu, Avinashi Road, Coimbatore' },
              { label: 'Saravanampatti', address: 'Saravanampatti IT Corridor, Coimbatore' },
            ].map((hub) => (
              <button
                key={hub.label}
                type="button"
                onClick={() => {
                  if (!pickupAddress) {
                    setPickupAddress(hub.address);
                    setPickupIsSelected(true);
                  } else {
                    setDropAddress(hub.address);
                    setDropIsSelected(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900/90 hover:bg-amber-400 hover:text-slate-950 text-slate-300 border border-slate-700/80 hover:border-amber-400 text-xs font-semibold transition-all duration-200 shadow-sm cursor-pointer group"
              >
                <MapPin className="w-3 h-3 text-amber-400 group-hover:text-slate-950 transition" />
                <span>{hub.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
