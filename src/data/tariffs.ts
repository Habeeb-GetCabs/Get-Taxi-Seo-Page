import { Review } from '../types';

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    name: 'Karthik Subramanian',
    location: 'Peelamedu, Coimbatore',
    rating: 5,
    tripTitle: 'Coimbatore to Ooty 2-Day Trip',
    comment: 'Booked an Innova Crysta for our family trip to Ooty with Get Taxi Kovai. The driver (Ramesh) was extremely professional on the 36 hairpin bends. Car was spotless clean and fare was transparent and the driver handled the hill route professionally!',
    date: 'August 18, 2026',
    verified: true,
  },
  {
    id: 'rev-2',
    name: 'Priya Sundaram',
    location: 'Bangalore (Visiting Isha Yoga)',
    rating: 5,
    tripTitle: 'Airport to Isha Foundation & Marudhamalai',
    comment: 'Punctual pickup right at CJB airport arrival gates. Driver helped with luggage and waited patiently while we visited Adiyogi and Dhyanalinga. Pricing was completely transparent! Call +91 90437 00334 recommended.',
    date: 'August 12, 2026',
    verified: true,
  },
  {
    id: 'rev-3',
    name: 'Dr. Anand Kumar',
    location: 'Gandhipuram, Coimbatore',
    rating: 5,
    tripTitle: 'One-Way Drop to Chennai',
    comment: 'Needed an urgent night drop cab to Chennai. Sedan arrived within 15 minutes of WhatsApp booking (+91 90437 00334). Charged current published one-way fare + driver bata with zero return km fee. Excellent service!',
    date: 'August 04, 2026',
    verified: true,
  },
  {
    id: 'rev-4',
    name: 'Meenakshi & Family',
    location: 'Tiruppur',
    rating: 5,
    tripTitle: 'Valparai 40 Hairpin Bend Tour',
    comment: 'Great 14-seater Tempo Traveller experience for our family reunion with Get Taxi Kovai. Clean AC, great music system, and the driver knew every secret viewpoint near Aliyar dam.',
    date: 'July 29, 2026',
    verified: true,
  },
];

export interface RouteCard {
  id: string;
  route: string;
  distance: string;
  fare: number;
  description: string;
  attractions: string[];
}

export const FIXED_ROUTE_CARDS: RouteCard[] = [
  {
    id: 'r1',
    route: 'Annur',
    distance: '30 KM',
    fare: 1200,
    description: 'Industrial & agricultural hub on Kovai-Sathy road famed for ancient Lord Manneeswarar Temple.',
    attractions: ['Manneeswarar Temple', 'Sathy Highway Corridor', 'Textile & Poultry Units'],
  },
  {
    id: 'r2',
    route: 'Isha Yoga Center (Full-Day Package)',
    distance: 'Up to 100 KM / 10 Hrs',
    fare: 3000,
    description: 'Private full-day Spiritual & Heritage Tour from Coimbatore covering Perur Pateeswarar Temple, Marudhamalai Temple, and Isha Yoga Center (or ₹3,500 for 12 Hrs / 120 KM Adiyogi + Evening Light Show Tour).',
    attractions: ['112ft Adiyogi Statue', 'Dhyanalinga', 'Perur Pateeswarar Temple', 'Marudhamalai Temple'],
  },
  {
    id: 'r3',
    route: 'Anaikatti',
    distance: '30 KM',
    fare: 1400,
    description: 'Scenic Western Ghats forest valley along the Siruvani River, bordering Tamil Nadu & Kerala.',
    attractions: ['Siruvani River Valley', 'Elephant Corridors', 'Eco-Resorts & Retreats', 'Western Ghats Drive'],
  },
  {
    id: 'r4',
    route: 'Mettupalayam',
    distance: '37 KM',
    fare: 1500,
    description: 'Bhavani riverbank town and official foothill gateway for the UNESCO Nilgiri Mountain Toy Train.',
    attractions: ['Nilgiri Toy Train Railway', 'Black Thunder Water Park', 'Bhavani River', 'Vana Bathrakali Kovil'],
  },
  {
    id: 'r5',
    route: 'Palladam / Sirumugai',
    distance: '39 - 40 KM',
    fare: 1600,
    description: 'Palladam is India’s poultry capital while Sirumugai is world-renowned for exquisite soft silk sarees.',
    attractions: ['Sirumugai Soft Silk Sarees', 'Palladam Poultry Hub', 'Hi-Way Food Plazas'],
  },
  {
    id: 'r6',
    route: 'Avinashi / Pollachi / MTP Vana Bathrakaliamman Kovil',
    distance: '42 - 43 KM',
    fare: 1700,
    description: 'Heritage temple hubs, coconut capital Pollachi, and powerful riverbank shrine in Mettupalayam.',
    attractions: ['Avinashiappar Temple (7th C.)', 'Pollachi Coconut Groves', 'Vana Bathrakali Amman Shrine'],
  },
  {
    id: 'r7',
    route: 'Airport to Tiruppur',
    distance: '46 KM',
    fare: 1700,
    description: 'Direct executive transfer from CJB Airport directly to India’s Dollar City & Garment Export Hub.',
    attractions: ['Garment Export Hubs', 'Executive Business Hotels', 'Avinashi Road Express'],
  },
  {
    id: 'r8',
    route: 'Puliyampatti',
    distance: '49 KM',
    fare: 1900,
    description: 'Historic trade junction connecting Kovai, Sathy & Erode, famous for traditional weekly markets.',
    attractions: ['Weekly Cattle & Produce Market', 'Sathy Highway Corridor', 'Agricultural Trade Center'],
  },
  {
    id: 'r9',
    route: 'Palakkad / Tiruppur Town',
    distance: '52 - 55 KM',
    fare: 1900,
    description: 'Palakkad Gap gateway to Kerala with Tipu Sultan Fort, and Tiruppur central textile bazars.',
    attractions: ['Palakkad Fort (Tipu Fort)', 'Kalpathy Heritage Village', 'Tiruppur Textile Markets'],
  },
  {
    id: 'r10',
    route: 'Airport to Palakkad',
    distance: '61 KM',
    fare: 2200,
    description: 'Fast inter-state taxi transfer from Coimbatore Airport across Walayar border into Kerala.',
    attractions: ['Walayar Forest Checkpost', 'Malampuzha Dam & Gardens', 'Kerala Inter-State Gateway'],
  },
  {
    id: 'r11',
    route: 'Sathyamangalam / Kangeyam / Udumalpet',
    distance: '70 KM',
    fare: 2600,
    description: 'Tiger Reserve foothills, native Kangeyam bull breeding country, and scenic Udumalpet dam.',
    attractions: ['Bannari Amman Temple', 'Kangeyam Bull Farms', 'Amaravathi Dam', 'Sathy Tiger Reserve'],
  },
  {
    id: 'r12',
    route: 'Perundurai / Gobi',
    distance: '70 KM',
    fare: 3000,
    description: 'SIPCOT industrial park and green Gobi countryside around the Coimbatore region.',
    attractions: ['Gobi Paddy Fields', 'Perundurai SIPCOT'],
  },
  {
    id: 'r17',
    route: 'Kotagiri / Coonoor',
    distance: '70 - 83 KM',
    fare: 2900,
    description: 'Serene tea estates and scenic hill-station drives in the Nilgiri hills.',
    attractions: ['Sims Park Coonoor', 'Catherine Falls Kotagiri'],
  },
  {
    id: 'r13',
    route: 'Dharapuram',
    distance: '85 KM',
    fare: 2800,
    description: 'Ancient Kongu town on Amaravathi riverbank famed for Bhagavan Sri Uthara Kavu Temple.',
    attractions: ['Amaravathi River Front', 'Windmill Farms Corridor', 'Uthara Kavu Temple', 'Kongu Heritage'],
  },
  {
    id: 'r14',
    route: 'Erode',
    distance: '100 KM',
    fare: 3000,
    description: 'Major commercial hub on Kaveri river, globally celebrated as the Turmeric City & Textile Capital.',
    attractions: ['Bhavani Sangameshwarar (Kooduthurai)', 'Erode Turmeric Market', 'Texvalley Garment Mall', 'Kaveri River Front'],
  },
  {
    id: 'r15',
    route: 'Ooty Bus Stand Only',
    distance: '87 KM',
    fare: 3500,
    description: 'Queen of Hill Stations drop service navigating 36 scenic Nilgiri hairpin bends directly to Ooty center.',
    attractions: ['Ooty Lake & Boathouse', 'Botanical Gardens', 'Rose Garden', 'Doddabetta Peak'],
  },
  {
    id: 'r16',
    route: 'Palani',
    distance: '110 KM',
    fare: 3500,
    description: 'Holy pilgrimage shrine housing the sacred hill temple of Lord Dhandayuthapani Swamy (Murugan).',
    attractions: ['Palani Hill Temple (3rd Abode)', 'Rope Car & Winch Cable', 'Panchamirtham Prasadam', 'Saravana Poigai'],
  },
];

export const TARIFF_POLICIES = [
  {
    title: 'One-Way Drop Taxi Rules',
    points: [
      'One-Way Rates: Sedan ₹17/km + ₹500 driver bata; SUV ₹20/km + ₹500 driver bata.',
      'Minimum charged distance: 130 km for one-way outstation trips.',
      'Driver bata: ₹500 for Sedan and SUV.',
      'Toll charges and applicable permit charges are extra.',
      'Zero return kilometer charges for one-way drops.',
    ],
  },
  {
    title: 'Outstation Round Trip Rules',
    points: [
      'Round trip: Sedan ₹500 base + ₹15/km; SUV ₹500 base + ₹20/km. Minimum coverage: 250 km per day. Tolls and applicable permits are extra.',
      'Ghat road & Nilgiri hill station driving charges included.',
      'Tollgate fees, State Permit and parking charges extra if applicable.',
    ],
  },
  {
    title: 'Hourly Rental Rules',
    points: [
      '1–2 hours: ₹375 per hour (10 km free per hour).',
      '3–4 hours: ₹350 per hour.',
      '5–12 hours: ₹300 per hour. Extra kilometres beyond the free allowance: ₹20/km.',
      'Ideal for city shopping, corporate meetings, and wedding logistics.',
    ],
  },
  {
    title: 'Local City & Airport Rules',
    points: [
      'Local Sedan: ₹80 base + ₹28/km; add ₹150 when the ride distance exceeds 25 km.',
      'Local SUV: ₹100 base + ₹45/km. For local rides over 25 km, add ₹150 out-of-city charges to the final fare. Example: 30 km Sedan = ₹1,070.',
      'Multi-day tour: ₹2,000/day + ₹12/km + hill charge (Sedan ₹300 / SUV ₹500). No driver bata. Example: 3 days = ₹6,000 day rent + running charge + hill charge.',
      '24/7 flight tracking and instant doorstep pickup.',
    ],
  },
];

export const FAQS = [
  {
    question: 'How is the fare calculated for outstation one-way drop taxis with Get Taxi Kovai?',
    answer: 'One-way outstation: Sedan ₹17/km + ₹500 driver bata; SUV ₹20/km + ₹500 driver bata. Minimum charged distance: 130 km. Tolls and applicable permits are extra; there are no return-kilometre charges.',
  },
  {
    question: 'What is the fare for outstation round trips?',
    answer: 'Round trip: Sedan ₹500 base + ₹15/km; SUV ₹500 base + ₹20/km.',
  },
  {
    question: 'What are Get Taxi Kovai local ride, hourly rental, and airport transfer rates?',
    answer: 'Local Sedan: ₹80 base + ₹28/km; SUV: ₹100 base + ₹45/km. Add ₹150 when a local ride exceeds 25 km. Example: 30 km Sedan = ₹1,070. Hourly rental rates are shown separately; please confirm the current hourly package before booking.',
  },
  {
    question: 'How do I book or call Get Taxi Kovai?',
    answer: 'You can instantly book by calling or sending a WhatsApp message to +91 90437 00334. Our dispatch desk operates 24/7 with prompt 15-minute doorstep pickups in Coimbatore.',
  },
  {
    question: 'Are there any hidden hill station charges for Ooty or Valparai?',
    answer: 'Multi-day tours: ₹2,000/day + ₹12/km + hill charge (Sedan ₹300 / SUV ₹500). No driver bata. One-way and round-trip fares follow the tariff schedule above.',
  },
];

