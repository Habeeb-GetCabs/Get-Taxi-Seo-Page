import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Calculator, Navigation, Phone, MessageSquare, Car } from 'lucide-react';
import { CALL_PHONE_DISPLAY, CALL_PHONE_TEL, WHATSAPP_BASE_URL } from '../data/contact';
import { FIXED_ROUTE_CARDS } from '../data/tariffs';

declare global {
  interface Window {
    google: any;
  }
}

interface DistanceMatrixProps {
  onQuickBookRoute?: (pickup: string, drop: string, distKm: number, quote: { totalFare: number; fareType: 'fixed' | 'one-way'; baseFare: number; driverBata: number }) => void;
}

export const DistanceMatrix: React.FC<DistanceMatrixProps> = ({ onQuickBookRoute }) => {
  const [pickupLocation, setPickupLocation] = useState<string>('');
  const [dropLocation, setDropLocation] = useState<string>('');
  const [estimatedFare, setEstimatedFare] = useState<number | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [fareType, setFareType] = useState<'fixed' | 'one-way'>('one-way');
  const [fareNote, setFareNote] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pickupInputRef = useRef<HTMLInputElement>(null);
  const dropInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Initialize Google Places Autocomplete if window.google is available
    if (typeof window !== 'undefined' && window.google && window.google.maps && window.google.maps.places) {
      try {
        if (pickupInputRef.current) {
          const pickupAutocomplete = new window.google.maps.places.Autocomplete(pickupInputRef.current, {
            types: ['geocode', 'establishment'],
            componentRestrictions: { country: 'in' },
          });
          pickupAutocomplete.addListener('place_changed', () => {
            const place = pickupAutocomplete.getPlace();
            if (place && place.formatted_address) {
              setPickupLocation(place.formatted_address);
              setEstimatedFare(null);
            } else if (place && place.name) {
              setPickupLocation(place.name);
              setEstimatedFare(null);
            }
          });
        }

        if (dropInputRef.current) {
          const dropAutocomplete = new window.google.maps.places.Autocomplete(dropInputRef.current, {
            types: ['geocode', 'establishment'],
            componentRestrictions: { country: 'in' },
          });
          dropAutocomplete.addListener('place_changed', () => {
            const place = dropAutocomplete.getPlace();
            if (place && place.formatted_address) {
              setDropLocation(place.formatted_address);
              setEstimatedFare(null);
            } else if (place && place.name) {
              setDropLocation(place.name);
              setEstimatedFare(null);
            }
          });
        }
      } catch (e) {
        console.warn('Google Places Autocomplete initialization skipped:', e);
      }
    }
  }, []);

  // Helper fallback for distance calculation if Google API key is placeholder or unconfigured
  const getFallbackDistance = (origin: string, destination: string): number | null => {
    const o = origin.toLowerCase();
    const d = destination.toLowerCase();
    const fixedRoute = findFixedRoute(origin, destination);
    if (fixedRoute) {
      const routeKm = parseFloat(fixedRoute.distance.replace(/,/g, ''));
      if (Number.isFinite(routeKm) && routeKm > 0) return routeKm;
    }

    if ((o.includes('coimbatore') && d.includes('ooty')) || (o.includes('ooty') && d.includes('coimbatore'))) return 86;
    if ((o.includes('coimbatore') && d.includes('coonoor')) || (o.includes('coonoor') && d.includes('coimbatore'))) return 68;
    if ((o.includes('coimbatore') && d.includes('kodaikanal')) || (o.includes('kodaikanal') && d.includes('coimbatore'))) return 175;
    if ((o.includes('coimbatore') && d.includes('valparai')) || (o.includes('valparai') && d.includes('coimbatore'))) return 105;
    if ((o.includes('coimbatore') && d.includes('isha')) || (o.includes('isha') && d.includes('coimbatore'))) return 30;
    if ((o.includes('coimbatore') && d.includes('pollachi')) || (o.includes('pollachi') && d.includes('coimbatore'))) return 45;
    if ((o.includes('coimbatore') && d.includes('palani')) || (o.includes('palani') && d.includes('coimbatore'))) return 108;
    if ((o.includes('coimbatore') && d.includes('bangalore')) || (o.includes('bangalore') && d.includes('coimbatore'))) return 365;
    if ((o.includes('coimbatore') && d.includes('chennai')) || (o.includes('chennai') && d.includes('coimbatore'))) return 505;
    if ((o.includes('coimbatore') && d.includes('madurai')) || (o.includes('madurai') && d.includes('coimbatore'))) return 215;
    if ((o.includes('coimbatore') && d.includes('mysore')) || (o.includes('mysore') && d.includes('coimbatore'))) return 205;

    // Never invent a distance for an unknown route.
    return null;
  };

  const findFixedRoute = (origin: string, destination: string) => {
    const o = origin.toLowerCase();
    const d = destination.toLowerCase();
    const isAirportOrigin = o.includes('airport') || o.includes('cjb');
    const isCityOrigin = (o.includes('coimbatore') || o.includes('cbe')) && !isAirportOrigin;
    if (!isCityOrigin && !isAirportOrigin) return null;

    return FIXED_ROUTE_CARDS.find((card) => {
      if (card.id === 'r2') return false; // Isha is a full-day package, not a point-to-point transfer.
      const route = card.route.toLowerCase();
      if (route.startsWith('airport to ')) {
        return isAirportOrigin && d.includes(route.replace('airport to ', ''));
      }
      if (route.includes('airport') || !isCityOrigin) return false;
      const destinations = route.split(/[\/,]/).map((part) => part.trim()).filter(Boolean);
      return destinations.some((part) => d.includes(part) || (part.includes('ooty') && d.includes('ooty')));
    }) || null;
  };

  const getQuote = (origin: string, destination: string, km: number) => {
    const fixedRoute = findFixedRoute(origin, destination);
    if (fixedRoute) {
      return {
        totalFare: fixedRoute.fare,
        baseFare: fixedRoute.fare,
        driverBata: 0,
        fareType: 'fixed' as const,
        note: `Published fixed route fare for ${fixedRoute.route}. Tolls or applicable permits are extra if stated by dispatch.`,
      };
    }

    const chargedKm = Math.max(km, 130);
    const baseFare = chargedKm * 17;
    const driverBata = 500;
    return {
      totalFare: baseFare + driverBata,
      baseFare,
      driverBata,
      fareType: 'one-way' as const,
      note: `Sedan one-way estimate: ₹17/km, minimum 130 km, plus ₹500 driver bata. Tolls and applicable permits are extra.`,
    };
  };

  const handleCalculateFare = () => {
    if (!pickupLocation.trim() || !dropLocation.trim()) {
      setErrorMsg('Please enter both Pickup and Drop locations.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    // Try Google Distance Matrix API
    if (
      typeof window !== 'undefined' &&
      window.google &&
      window.google.maps &&
      window.google.maps.DistanceMatrixService
    ) {
      const service = new window.google.maps.DistanceMatrixService();
      service.getDistanceMatrix(
        {
          origins: [pickupLocation],
          destinations: [dropLocation],
          travelMode: window.google.maps.TravelMode.DRIVING,
          unitSystem: window.google.maps.UnitSystem.METRIC,
        },
        (response: any, status: string) => {
          setLoading(false);
          if (
            status === 'OK' &&
            response &&
            response.rows &&
            response.rows[0] &&
            response.rows[0].elements &&
            response.rows[0].elements[0] &&
            response.rows[0].elements[0].status === 'OK'
          ) {
            const distanceInMeters = response.rows[0].elements[0].distance.value;
            const km = Math.max(1, Math.round(distanceInMeters / 1000));
            setDistanceKm(km);
            const quote = getQuote(pickupLocation, dropLocation, km);
            setEstimatedFare(quote.totalFare);
            setFareType(quote.fareType);
            setFareNote(quote.note);
          } else {
            // Use only a known-route fallback; never invent a default distance.
            const km = getFallbackDistance(pickupLocation, dropLocation);
            if (km === null) {
              setDistanceKm(null);
              setEstimatedFare(null);
              setFareNote('A reliable driving distance could not be verified for this route.');
              setErrorMsg('Google Maps could not calculate this route. Please try again, enter a known route, or call us for a confirmed quote.');
              return;
            }
            setDistanceKm(km);
            const quote = getQuote(pickupLocation, dropLocation, km);
            setEstimatedFare(quote.totalFare);
            setFareType(quote.fareType);
            setFareNote(quote.note);
          }
        }
      );
    } else {
      // Fallback calculation when Google Maps JS API script key is placeholder
      setTimeout(() => {
        setLoading(false);
        const km = getFallbackDistance(pickupLocation, dropLocation);
        if (km === null) {
          setDistanceKm(null);
          setEstimatedFare(null);
          setFareNote('A reliable driving distance could not be verified for this route.');
          setErrorMsg('Google Maps is unavailable and this route has no verified fallback distance. Please call us for a confirmed quote.');
          return;
        }
        setDistanceKm(km);
        const quote = getQuote(pickupLocation, dropLocation, km);
        setEstimatedFare(quote.totalFare);
        setFareType(quote.fareType);
        setFareNote(quote.note);
      }, 300);
    }
  };

  return (
    <section id="distance-matrix" className="py-16 bg-slate-50 border-t border-slate-200 text-slate-900 relative overflow-hidden">
      {/* Soft Glow Effects */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-amber-200/40 blur-[120px] rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 relative z-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-900 border border-amber-300 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3 shadow-sm">
            <Calculator className="w-3.5 h-3.5 text-amber-600" />
            Live Distance & Fare Estimator
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 mb-3">
            Fare Estimator
          </h2>
          <p className="text-slate-600 text-sm font-medium">
            Google Maps driving distance is used when available. For unknown routes, we will not guess a distance or display an unreliable fare.
          </p>
        </div>

        {/* Fare Estimator Form Card */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Pickup Location Field */}
            <div>
              <label className="block text-xs font-black text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" /> Pickup Location
              </label>
              <input
                ref={pickupInputRef}
                type="text"
                aria-label="Pickup location"
                placeholder="Enter pickup location (e.g. Coimbatore)"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:border-amber-400 focus:bg-white transition-all shadow-inner"
              />
            </div>

            {/* Drop Location Field */}
            <div>
              <label className="block text-xs font-black text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-amber-600" /> Drop Location
              </label>
              <input
                ref={dropInputRef}
                type="text"
                aria-label="Drop location"
                placeholder="Enter drop location (e.g. Ooty)"
                value={dropLocation}
                onChange={(e) => setDropLocation(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:border-amber-400 focus:bg-white transition-all shadow-inner"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="mb-4 text-center text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 py-2.5 px-4 rounded-xl">
              {errorMsg}
            </div>
          )}

          {/* Calculate Fare Button */}
          <div className="text-center">
            <button
              onClick={handleCalculateFare}
              disabled={loading}
              className="w-full sm:w-auto taxi-yellow-btn disabled:opacity-50 text-slate-950 font-black px-10 py-4 rounded-2xl text-sm transition-all duration-300 shadow-md flex items-center justify-center gap-2.5 mx-auto cursor-pointer border border-amber-400 font-syne uppercase tracking-wider"
            >
              <Calculator className="w-4 h-4" />
              {loading ? 'Calculating Distance & Fare...' : 'Calculate Fare'}
            </button>
          </div>

          {/* Calculated Price Display */}
          {estimatedFare !== null && (
            <div className="mt-8 pt-8 border-t border-slate-200 text-center animate-fadeIn">
              <div className="bg-amber-50/80 border border-amber-300 rounded-3xl p-6 sm:p-8 max-w-lg mx-auto space-y-4 shadow-lg">
                <span className="text-xs font-black text-amber-900 uppercase tracking-widest block">
                  Calculated Estimate
                </span>
                <div className="text-3xl sm:text-5xl font-black text-slate-950 tracking-tight">
                  Estimated Fare: ₹{estimatedFare.toLocaleString('en-IN')}
                </div>
                {distanceKm && (
                  <p className="text-xs text-slate-700 font-bold">
                    Calculated Distance: ~{distanceKm} KM (Doorstep Pickup & Drop)
                  </p>
                )}

                {/* Quick Action Buttons */}
                <div className="flex flex-wrap justify-center gap-3 pt-4">
                  {onQuickBookRoute && (
                    <button
                      onClick={() => {
                         const km = distanceKm || 130;
                         const quote = getQuote(pickupLocation, dropLocation, km);
                         onQuickBookRoute(pickupLocation, dropLocation, km, quote);
                       }}
                      className="taxi-yellow-btn text-slate-950 font-black px-6 py-3 rounded-xl text-xs flex items-center gap-2 transition cursor-pointer shadow-md border border-amber-400 uppercase tracking-wider"
                    >
                      <Car className="w-4 h-4" /> Book This Fare
                    </button>
                  )}
                  <a
                    href={CALL_PHONE_TEL}
                    className="bg-slate-950 hover:bg-slate-900 text-white font-black px-6 py-3 rounded-xl text-xs flex items-center gap-2 transition shadow-md border border-slate-800"
                  >
                    <Phone className="w-4 h-4 text-amber-400 fill-amber-400" /> Call {CALL_PHONE_DISPLAY}
                  </a>
                  <a
                    href={`${WHATSAPP_BASE_URL}?text=Hi%20Get%20Taxi%20Kovai,%20I%20calculated%20fare%20from%20${encodeURIComponent(
                      pickupLocation
                    )}%20to%20${encodeURIComponent(dropLocation)}%20(Estimated%20Fare:%20₹${estimatedFare}).%20Please%20book%20a%20cab.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-black px-6 py-3 rounded-xl text-xs flex items-center gap-2 transition shadow-md"
                  >
                    <MessageSquare className="w-4 h-4 fill-white/20" /> WhatsApp Book
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
