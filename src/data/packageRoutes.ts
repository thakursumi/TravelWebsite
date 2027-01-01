export interface PackageRouteStop {
  name: string;
  role: 'Arrival' | 'Stay' | 'Excursion' | 'Departure';
  note: string;
}

/**
 * Ordered factual journey stops derived strictly from each package's seeded
 * itinerary text. No fabricated road distances or drive times are invented.
 */
export const packageRoutes: Record<string, PackageRouteStop[]> = {
  'romantic-bali-escape': [
    { name: 'Denpasar Airport', role: 'Arrival', note: 'Private arrival transfer inland' },
    { name: 'Ubud Rice Terraces', role: 'Stay', note: 'Campuhan ridge & temple visit with local host' },
    { name: 'South Bali Coast & Uluwatu', role: 'Stay', note: 'Golden-hour cliff views & quieter cove sail' },
    { name: 'Denpasar Airport', role: 'Departure', note: 'Relaxed morning before departure' },
  ],
  'swiss-alpine-discovery': [
    { name: 'Zurich', role: 'Arrival', note: 'Gateway rail transfer to Lucerne' },
    { name: 'Lake Lucerne', role: 'Stay', note: 'Old town lakefront & mountain railway' },
    { name: 'Interlaken & Lauterbrunnen', role: 'Stay', note: 'Scenic train route & alpine valley walks' },
    { name: 'Zurich', role: 'Departure', note: 'Return rail & lakeside breakfast' },
  ],
  'japan-in-bloom': [
    { name: 'Tokyo', role: 'Arrival', note: 'Old neighbourhood stroll & easy arrival' },
    { name: 'Kyoto', role: 'Stay', note: 'Temple lanes, craft studio & tea house' },
    { name: 'Mount Fuji Region', role: 'Excursion', note: 'Lakeside day excursion from Kyoto/rail route' },
    { name: 'Tokyo', role: 'Departure', note: 'Bullet train return, galleries & food' },
  ],
  'maldives-private-paradise': [
    { name: 'Malé International Airport', role: 'Arrival', note: 'Seaplane transfer to outer island' },
    { name: 'Private Island Lagoon', role: 'Stay', note: 'Overwater villa, house reef & sandbank picnic' },
    { name: 'Malé International Airport', role: 'Departure', note: 'Return seaplane transfer' },
  ],
  'royal-rajasthan-retreat': [
    { name: 'Jaipur', role: 'Arrival', note: 'Heritage haveli, craft ateliers & Amber Fort' },
    { name: 'Jodhpur', role: 'Stay', note: 'Desert drive & blue lanes storyteller walk' },
    { name: 'Udaipur', role: 'Departure', note: 'Lakefront evening, gardens & boat ride' },
  ],
  'enchanting-kashmir': [
    { name: 'Srinagar & Dal Lake', role: 'Arrival', note: 'Shikara morning & Mughal gardens' },
    { name: 'Gulmarg', role: 'Stay', note: 'Mountain meadows & cableway day' },
    { name: 'Pahalgam', role: 'Stay', note: 'Lidder river pine valley' },
    { name: 'Srinagar', role: 'Departure', note: 'Final lake evening before departure' },
  ],
  'dubai-luxe-experience': [
    { name: 'Dubai City District', role: 'Arrival', note: 'Design-led hotel & skyline evening' },
    { name: 'Al Fahidi & Dubai Creek', role: 'Excursion', note: 'Historic lanes & souks walk' },
    { name: 'Arabian Desert', role: 'Excursion', note: 'Private evening camp & dinner' },
  ],
  'kerala-slow-living': [
    { name: 'Kochi', role: 'Arrival', note: 'Historic harbour quarter walk' },
    { name: 'Munnar Highlands', role: 'Stay', note: 'Tea estates & spice-country descent' },
    { name: 'Alleppey Backwaters', role: 'Stay', note: 'Private overnight houseboat route' },
    { name: 'Kochi', role: 'Departure', note: 'Final coastal evening & flight' },
  ],
  'amalfi-by-the-sea': [
    { name: 'Naples', role: 'Arrival', note: 'Coastal transfer to cliffside hotel' },
    { name: 'Ravello & Amalfi Coast', role: 'Stay', note: 'Hill gardens, boat day & Path of the Gods' },
    { name: 'Family Lemon Grove', role: 'Excursion', note: 'Long lunch before Naples return' },
  ],
  'paris-at-your-pace': [
    { name: 'Paris Left Bank', role: 'Arrival', note: 'Neighbourhood stay & covered passages' },
    { name: 'Seine & Museum Quarter', role: 'Stay', note: 'Unrushed gallery morning & riverside dusk' },
    { name: 'Local Market District', role: 'Departure', note: 'Market walk, long lunch & café morning' },
  ],
  'thailand-island-notes': [
    { name: 'Bangkok', role: 'Arrival', note: 'Riverside base & old-city food host' },
    { name: 'Southern Island Coast', role: 'Stay', note: 'Longtail boat coves & reef excursion' },
    { name: 'Bangkok', role: 'Departure', note: 'Final evening before flight' },
  ],
  'vietnam-between-the-bays': [
    { name: 'Hanoi', role: 'Arrival', note: 'Old quarter street-food walk' },
    { name: 'Ha Long Bay', role: 'Stay', note: 'Overnight small ship among karsts' },
    { name: 'Hoi An', role: 'Departure', note: 'Lantern-lit lanes & craft studios via Da Nang' },
  ],
  'singapore-city-garden': [
    { name: 'Marina Bay & Gardens', role: 'Arrival', note: 'Garden architecture & evening skyline' },
    { name: 'Tiong Bahru & Hawker Halls', role: 'Stay', note: 'Heritage walk & local food trail' },
  ],
  'goa-slow-coast': [
    { name: 'Fontainhas & Panaji', role: 'Arrival', note: 'Heritage stay & colourful lanes walk' },
    { name: 'South Goa Coast', role: 'Stay', note: 'Quieter coves & spice-garden lunch' },
  ],
  'ladakh-open-skies': [
    { name: 'Leh Old Town', role: 'Arrival', note: 'Acclimatisation rest & nearby monastery' },
    { name: 'Nubra Valley', role: 'Stay', note: 'High pass crossing, villages & dunes' },
    { name: 'Pangong Tso', role: 'Excursion', note: 'High-altitude lake before Leh return' },
  ],
  'andaman-blue-hour': [
    { name: 'Port Blair', role: 'Arrival', note: 'Gateway ferry transfer to Havelock' },
    { name: 'Havelock & Radhanagar Beach', role: 'Stay', note: 'Beach time & small-boat reef outing' },
    { name: 'Port Blair', role: 'Departure', note: 'Return ferry buffer ahead of flight' },
  ],
  'santorini-white-and-blue': [
    { name: 'Caldera Rim Villages', role: 'Arrival', note: 'Cliffside stay & morning village walks' },
    { name: 'Aegean Caldera & Vineyards', role: 'Excursion', note: 'Private catamaran sail & winery visit' },
  ],
  'new-zealand-southern-light': [
    { name: 'Christchurch', role: 'Arrival', note: 'Collect self-drive vehicle' },
    { name: 'Lake Tekapo & Aoraki', role: 'Stay', note: 'Night skies & short mountain trails' },
    { name: 'Queenstown', role: 'Stay', note: 'Lake road base & mountain leisure day' },
    { name: 'Milford Sound', role: 'Excursion', note: 'Scenic cruise day trip from Queenstown' },
    { name: 'Christchurch', role: 'Departure', note: 'Return road journey for departure' },
  ],
};

export const packageSpecificFaqs: Record<string, { question: string; answer: string }[]> = {
  'romantic-bali-escape': [
    { question: 'Does this route combine Ubud and the coast in one trip?', answer: 'Yes—it starts inland around Ubud’s rice terraces before moving to South Bali’s coastline so you experience both landscapes without daily long drives.' },
  ],
  'swiss-alpine-discovery': [
    { question: 'Is luggage easy to manage on the Swiss rail segments?', answer: 'Travelling with one compact suitcase per person makes transfers between Lucerne, Interlaken and Zurich comfortable; dedicated luggage forwarding can also be quoted.' },
  ],
  'japan-in-bloom': [
    { question: 'Are bullet train reservations required ahead of departure?', answer: 'Seat reservations are strongly recommended during spring blossom and autumn foliage months, and exact Shinkansen tickets are arranged during final confirmation.' },
  ],
  'maldives-private-paradise': [
    { question: 'When do seaplane transfers operate?', answer: 'Maldivian seaplanes operate during daylight hours only. Flight arrival windows are aligned during quotation so you avoid an unexpected overnight stop in Malé.' },
  ],
  'royal-rajasthan-retreat': [
    { question: 'How are Jaipur, Jodhpur and Udaipur connected?', answer: 'The sample route uses private chauffeured overland drives between heritage cities; domestic flights can be substituted during customization to reduce driving hours.' },
  ],
  'enchanting-kashmir': [
    { question: 'Should we keep warm clothing even for spring or summer?', answer: 'Yes—Gulmarg and Pahalgam turn cool after sunset, so layered outerwear is advisable regardless of travel month.' },
  ],
  'dubai-luxe-experience': [
    { question: 'Are desert camp dinners private or shared?', answer: 'The sample plan outlines a private desert evening; camp style, dietary preferences and pickup timings are finalized during quotation.' },
  ],
  'kerala-slow-living': [
    { question: 'Are houseboats private in this itinerary?', answer: 'Yes, the sample flow assumes a private backwater houseboat overnight away from the busiest canal stretches.' },
  ],
  'amalfi-by-the-sea': [
    { question: 'Do cliffside stays involve lots of steps?', answer: 'Many Amalfi Coast villages sit on steep terraces with stone staircases. Mention mobility preferences when enquiring so we prioritize flatter-access stays.' },
  ],
  'paris-at-your-pace': [
    { question: 'Are timed museum tickets included in the sample estimate?', answer: 'Curated sightseeing is outlined conceptually; specific timed museum slots depend on travel dates and are finalized in your quote.' },
  ],
  'thailand-island-notes': [
    { question: 'Can the southern island base change by travel month?', answer: 'Yes—West Coast (Andaman) islands generally suit November–April, while Gulf islands often work better mid-year.' },
  ],
  'vietnam-between-the-bays': [
    { question: 'Are internal flights from Hanoi to Da Nang included?', answer: 'Domestic airfare is excluded from the illustrative estimate unless explicitly itemized in your final written quotation.' },
  ],
  'singapore-city-garden': [
    { question: 'Is 4 days sufficient to cover gardens and heritage neighbourhoods?', answer: 'Yes—Singapore’s compact transit network connects Marina Bay, Tiong Bahru and southern islands comfortably in 3 nights.' },
  ],
  'goa-slow-coast': [
    { question: 'Does this itinerary focus on South Goa rather than busy beaches?', answer: 'It pairs heritage lanes in Fontainhas with quieter South Goa coves; North Goa stays can be substituted if preferred.' },
  ],
  'ladakh-open-skies': [
    { question: 'Why is Day 1 strictly set aside for rest?', answer: 'Leh sits above 3,500 metres. Resting and hydrating during the first 24–48 hours is essential before driving over higher passes.' },
  ],
  'andaman-blue-hour': [
    { question: 'Do sea conditions affect Havelock ferries?', answer: 'Yes—ferry timetables can shift with swells. Keeping your final night near Port Blair provides a buffer before return flights.' },
  ],
  'santorini-white-and-blue': [
    { question: 'Is the sailing day weather-dependent?', answer: 'Private caldera sailing itineraries are always subject to Aegean wind conditions; alternative coastal or winery schedules can be arranged if needed.' },
  ],
  'new-zealand-southern-light': [
    { question: 'Does the sample estimate include rental car insurance?', answer: 'Vehicle rental and excess-reduction cover options depend on driver age, dates and chosen vehicle class, finalized in your quotation.' },
  ],
};
