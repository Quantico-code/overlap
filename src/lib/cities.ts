import { clockNow } from "./time";

type City = { name: string; country: string; tz: string };

const RAW_CITIES: City[] = [
  { name: "Abidjan", country: "Côte d'Ivoire", tz: "Africa/Abidjan" },
  { name: "Abu Dhabi", country: "United Arab Emirates", tz: "Asia/Dubai" },
  { name: "Abuja", country: "Nigeria", tz: "Africa/Lagos" },
  { name: "Accra", country: "Ghana", tz: "Africa/Accra" },
  { name: "Addis Ababa", country: "Ethiopia", tz: "Africa/Addis_Ababa" },
  { name: "Algiers", country: "Algeria", tz: "Africa/Algiers" },
  { name: "Almaty", country: "Kazakhstan", tz: "Asia/Almaty" },
  { name: "Amman", country: "Jordan", tz: "Asia/Amman" },
  { name: "Amsterdam", country: "Netherlands", tz: "Europe/Amsterdam" },
  { name: "Anchorage", country: "United States", tz: "America/Anchorage" },
  { name: "Asunción", country: "Paraguay", tz: "America/Asuncion" },
  { name: "Athens", country: "Greece", tz: "Europe/Athens" },
  { name: "Atlanta", country: "United States", tz: "America/New_York" },
  { name: "Auckland", country: "New Zealand", tz: "Pacific/Auckland" },
  { name: "Austin", country: "United States", tz: "America/Chicago" },
  { name: "Baghdad", country: "Iraq", tz: "Asia/Baghdad" },
  { name: "Baku", country: "Azerbaijan", tz: "Asia/Baku" },
  { name: "Bali", country: "Indonesia", tz: "Asia/Makassar" },
  { name: "Baltimore", country: "United States", tz: "America/New_York" },
  { name: "Bangkok", country: "Thailand", tz: "Asia/Bangkok" },
  { name: "Barcelona", country: "Spain", tz: "Europe/Madrid" },
  { name: "Beijing", country: "China", tz: "Asia/Shanghai" },
  { name: "Beirut", country: "Lebanon", tz: "Asia/Beirut" },
  { name: "Belfast", country: "United Kingdom", tz: "Europe/London" },
  { name: "Belgrade", country: "Serbia", tz: "Europe/Belgrade" },
  { name: "Bengaluru", country: "India", tz: "Asia/Kolkata" },
  { name: "Berlin", country: "Germany", tz: "Europe/Berlin" },
  { name: "Birmingham", country: "United Kingdom", tz: "Europe/London" },
  { name: "Bogotá", country: "Colombia", tz: "America/Bogota" },
  { name: "Bologna", country: "Italy", tz: "Europe/Rome" },
  { name: "Bordeaux", country: "France", tz: "Europe/Paris" },
  { name: "Boston", country: "United States", tz: "America/New_York" },
  { name: "Brasília", country: "Brazil", tz: "America/Sao_Paulo" },
  { name: "Bratislava", country: "Slovakia", tz: "Europe/Bratislava" },
  { name: "Brisbane", country: "Australia", tz: "Australia/Brisbane" },
  { name: "Bristol", country: "United Kingdom", tz: "Europe/London" },
  { name: "Brussels", country: "Belgium", tz: "Europe/Brussels" },
  { name: "Bucharest", country: "Romania", tz: "Europe/Bucharest" },
  { name: "Budapest", country: "Hungary", tz: "Europe/Budapest" },
  { name: "Buenos Aires", country: "Argentina", tz: "America/Argentina/Buenos_Aires" },
  { name: "Busan", country: "South Korea", tz: "Asia/Seoul" },
  { name: "Cairo", country: "Egypt", tz: "Africa/Cairo" },
  { name: "Calgary", country: "Canada", tz: "America/Edmonton" },
  { name: "Canberra", country: "Australia", tz: "Australia/Sydney" },
  { name: "Cape Town", country: "South Africa", tz: "Africa/Johannesburg" },
  { name: "Caracas", country: "Venezuela", tz: "America/Caracas" },
  { name: "Cardiff", country: "United Kingdom", tz: "Europe/London" },
  { name: "Casablanca", country: "Morocco", tz: "Africa/Casablanca" },
  { name: "Charlotte", country: "United States", tz: "America/New_York" },
  { name: "Chengdu", country: "China", tz: "Asia/Shanghai" },
  { name: "Chicago", country: "United States", tz: "America/Chicago" },
  { name: "Chongqing", country: "China", tz: "Asia/Shanghai" },
  { name: "Cologne", country: "Germany", tz: "Europe/Berlin" },
  { name: "Colombo", country: "Sri Lanka", tz: "Asia/Colombo" },
  { name: "Copenhagen", country: "Denmark", tz: "Europe/Copenhagen" },
  { name: "Dakar", country: "Senegal", tz: "Africa/Dakar" },
  { name: "Dallas", country: "United States", tz: "America/Chicago" },
  { name: "Damascus", country: "Syria", tz: "Asia/Damascus" },
  { name: "Dar es Salaam", country: "Tanzania", tz: "Africa/Dar_es_Salaam" },
  { name: "Delhi", country: "India", tz: "Asia/Kolkata" },
  { name: "Denver", country: "United States", tz: "America/Denver" },
  { name: "Detroit", country: "United States", tz: "America/Detroit" },
  { name: "Dhaka", country: "Bangladesh", tz: "Asia/Dhaka" },
  { name: "Doha", country: "Qatar", tz: "Asia/Qatar" },
  { name: "Dubai", country: "United Arab Emirates", tz: "Asia/Dubai" },
  { name: "Dublin", country: "Ireland", tz: "Europe/Dublin" },
  { name: "Düsseldorf", country: "Germany", tz: "Europe/Berlin" },
  { name: "Edinburgh", country: "United Kingdom", tz: "Europe/London" },
  { name: "Edmonton", country: "Canada", tz: "America/Edmonton" },
  { name: "Frankfurt", country: "Germany", tz: "Europe/Berlin" },
  { name: "Geneva", country: "Switzerland", tz: "Europe/Zurich" },
  { name: "Glasgow", country: "United Kingdom", tz: "Europe/London" },
  { name: "Gothenburg", country: "Sweden", tz: "Europe/Stockholm" },
  { name: "Guadalajara", country: "Mexico", tz: "America/Mexico_City" },
  { name: "Guatemala City", country: "Guatemala", tz: "America/Guatemala" },
  { name: "Hamburg", country: "Germany", tz: "Europe/Berlin" },
  { name: "Hanoi", country: "Vietnam", tz: "Asia/Ho_Chi_Minh" },
  { name: "Harare", country: "Zimbabwe", tz: "Africa/Harare" },
  { name: "Havana", country: "Cuba", tz: "America/Havana" },
  { name: "Helsinki", country: "Finland", tz: "Europe/Helsinki" },
  { name: "Ho Chi Minh City", country: "Vietnam", tz: "Asia/Ho_Chi_Minh" },
  { name: "Hong Kong", country: "Hong Kong", tz: "Asia/Hong_Kong" },
  { name: "Honolulu", country: "United States", tz: "Pacific/Honolulu" },
  { name: "Houston", country: "United States", tz: "America/Chicago" },
  { name: "Hyderabad", country: "India", tz: "Asia/Kolkata" },
  { name: "Istanbul", country: "Türkiye", tz: "Europe/Istanbul" },
  { name: "Jakarta", country: "Indonesia", tz: "Asia/Jakarta" },
  { name: "Jeddah", country: "Saudi Arabia", tz: "Asia/Riyadh" },
  { name: "Jerusalem", country: "Israel", tz: "Asia/Jerusalem" },
  { name: "Johannesburg", country: "South Africa", tz: "Africa/Johannesburg" },
  { name: "Kabul", country: "Afghanistan", tz: "Asia/Kabul" },
  { name: "Kampala", country: "Uganda", tz: "Africa/Kampala" },
  { name: "Karachi", country: "Pakistan", tz: "Asia/Karachi" },
  { name: "Kathmandu", country: "Nepal", tz: "Asia/Kathmandu" },
  { name: "Khartoum", country: "Sudan", tz: "Africa/Khartoum" },
  { name: "Kigali", country: "Rwanda", tz: "Africa/Kigali" },
  { name: "Kingston", country: "Jamaica", tz: "America/Jamaica" },
  { name: "Kinshasa", country: "DR Congo", tz: "Africa/Kinshasa" },
  { name: "Kolkata", country: "India", tz: "Asia/Kolkata" },
  { name: "Kuala Lumpur", country: "Malaysia", tz: "Asia/Kuala_Lumpur" },
  { name: "Kuwait City", country: "Kuwait", tz: "Asia/Kuwait" },
  { name: "Kyiv", country: "Ukraine", tz: "Europe/Kyiv" },
  { name: "Kyoto", country: "Japan", tz: "Asia/Tokyo" },
  { name: "Lagos", country: "Nigeria", tz: "Africa/Lagos" },
  { name: "Lahore", country: "Pakistan", tz: "Asia/Karachi" },
  { name: "La Paz", country: "Bolivia", tz: "America/La_Paz" },
  { name: "Las Vegas", country: "United States", tz: "America/Los_Angeles" },
  { name: "Leeds", country: "United Kingdom", tz: "Europe/London" },
  { name: "Lima", country: "Peru", tz: "America/Lima" },
  { name: "Lisbon", country: "Portugal", tz: "Europe/Lisbon" },
  { name: "Liverpool", country: "United Kingdom", tz: "Europe/London" },
  { name: "Ljubljana", country: "Slovenia", tz: "Europe/Ljubljana" },
  { name: "London", country: "United Kingdom", tz: "Europe/London" },
  { name: "Los Angeles", country: "United States", tz: "America/Los_Angeles" },
  { name: "Luanda", country: "Angola", tz: "Africa/Luanda" },
  { name: "Lusaka", country: "Zambia", tz: "Africa/Lusaka" },
  { name: "Luxembourg", country: "Luxembourg", tz: "Europe/Luxembourg" },
  { name: "Lyon", country: "France", tz: "Europe/Paris" },
  { name: "Macau", country: "Macau", tz: "Asia/Macau" },
  { name: "Madrid", country: "Spain", tz: "Europe/Madrid" },
  { name: "Malé", country: "Maldives", tz: "Indian/Maldives" },
  { name: "Manchester", country: "United Kingdom", tz: "Europe/London" },
  { name: "Manila", country: "Philippines", tz: "Asia/Manila" },
  { name: "Maputo", country: "Mozambique", tz: "Africa/Maputo" },
  { name: "Marseille", country: "France", tz: "Europe/Paris" },
  { name: "Medellín", country: "Colombia", tz: "America/Bogota" },
  { name: "Melbourne", country: "Australia", tz: "Australia/Melbourne" },
  { name: "Mexico City", country: "Mexico", tz: "America/Mexico_City" },
  { name: "Miami", country: "United States", tz: "America/New_York" },
  { name: "Milan", country: "Italy", tz: "Europe/Rome" },
  { name: "Minneapolis", country: "United States", tz: "America/Chicago" },
  { name: "Minsk", country: "Belarus", tz: "Europe/Minsk" },
  { name: "Monaco", country: "Monaco", tz: "Europe/Monaco" },
  { name: "Montevideo", country: "Uruguay", tz: "America/Montevideo" },
  { name: "Montreal", country: "Canada", tz: "America/Toronto" },
  { name: "Moscow", country: "Russia", tz: "Europe/Moscow" },
  { name: "Mumbai", country: "India", tz: "Asia/Kolkata" },
  { name: "Munich", country: "Germany", tz: "Europe/Berlin" },
  { name: "Muscat", country: "Oman", tz: "Asia/Muscat" },
  { name: "Nairobi", country: "Kenya", tz: "Africa/Nairobi" },
  { name: "Naples", country: "Italy", tz: "Europe/Rome" },
  { name: "New Orleans", country: "United States", tz: "America/Chicago" },
  { name: "New York", country: "United States", tz: "America/New_York" },
  { name: "Nice", country: "France", tz: "Europe/Paris" },
  { name: "Nicosia", country: "Cyprus", tz: "Asia/Nicosia" },
  { name: "Nouméa", country: "New Caledonia", tz: "Pacific/Noumea" },
  { name: "Osaka", country: "Japan", tz: "Asia/Tokyo" },
  { name: "Oslo", country: "Norway", tz: "Europe/Oslo" },
  { name: "Ottawa", country: "Canada", tz: "America/Toronto" },
  { name: "Panama City", country: "Panama", tz: "America/Panama" },
  { name: "Papeete", country: "French Polynesia", tz: "Pacific/Tahiti" },
  { name: "Paris", country: "France", tz: "Europe/Paris" },
  { name: "Perth", country: "Australia", tz: "Australia/Perth" },
  { name: "Philadelphia", country: "United States", tz: "America/New_York" },
  { name: "Phnom Penh", country: "Cambodia", tz: "Asia/Phnom_Penh" },
  { name: "Phoenix", country: "United States", tz: "America/Phoenix" },
  { name: "Port Louis", country: "Mauritius", tz: "Indian/Mauritius" },
  { name: "Port Moresby", country: "Papua New Guinea", tz: "Pacific/Port_Moresby" },
  { name: "Portland", country: "United States", tz: "America/Los_Angeles" },
  { name: "Porto", country: "Portugal", tz: "Europe/Lisbon" },
  { name: "Prague", country: "Czechia", tz: "Europe/Prague" },
  { name: "Quito", country: "Ecuador", tz: "America/Guayaquil" },
  { name: "Reykjavik", country: "Iceland", tz: "Atlantic/Reykjavik" },
  { name: "Riga", country: "Latvia", tz: "Europe/Riga" },
  { name: "Rio de Janeiro", country: "Brazil", tz: "America/Sao_Paulo" },
  { name: "Riyadh", country: "Saudi Arabia", tz: "Asia/Riyadh" },
  { name: "Rome", country: "Italy", tz: "Europe/Rome" },
  { name: "Rotterdam", country: "Netherlands", tz: "Europe/Amsterdam" },
  { name: "Saint Petersburg", country: "Russia", tz: "Europe/Moscow" },
  { name: "San Diego", country: "United States", tz: "America/Los_Angeles" },
  { name: "San Francisco", country: "United States", tz: "America/Los_Angeles" },
  { name: "San José", country: "Costa Rica", tz: "America/Costa_Rica" },
  { name: "San Juan", country: "Puerto Rico", tz: "America/Puerto_Rico" },
  { name: "Santiago", country: "Chile", tz: "America/Santiago" },
  { name: "Santo Domingo", country: "Dominican Republic", tz: "America/Santo_Domingo" },
  { name: "São Paulo", country: "Brazil", tz: "America/Sao_Paulo" },
  { name: "Sarajevo", country: "Bosnia and Herzegovina", tz: "Europe/Sarajevo" },
  { name: "Seattle", country: "United States", tz: "America/Los_Angeles" },
  { name: "Seoul", country: "South Korea", tz: "Asia/Seoul" },
  { name: "Seville", country: "Spain", tz: "Europe/Madrid" },
  { name: "Shanghai", country: "China", tz: "Asia/Shanghai" },
  { name: "Singapore", country: "Singapore", tz: "Asia/Singapore" },
  { name: "Skopje", country: "North Macedonia", tz: "Europe/Skopje" },
  { name: "Sofia", country: "Bulgaria", tz: "Europe/Sofia" },
  { name: "Stockholm", country: "Sweden", tz: "Europe/Stockholm" },
  { name: "Stuttgart", country: "Germany", tz: "Europe/Berlin" },
  { name: "Suva", country: "Fiji", tz: "Pacific/Fiji" },
  { name: "Surabaya", country: "Indonesia", tz: "Asia/Jakarta" },
  { name: "Sydney", country: "Australia", tz: "Australia/Sydney" },
  { name: "Taipei", country: "Taiwan", tz: "Asia/Taipei" },
  { name: "Tallinn", country: "Estonia", tz: "Europe/Tallinn" },
  { name: "Tashkent", country: "Uzbekistan", tz: "Asia/Tashkent" },
  { name: "Tbilisi", country: "Georgia", tz: "Asia/Tbilisi" },
  { name: "Tehran", country: "Iran", tz: "Asia/Tehran" },
  { name: "Tel Aviv", country: "Israel", tz: "Asia/Jerusalem" },
  { name: "Tijuana", country: "Mexico", tz: "America/Tijuana" },
  { name: "Tirana", country: "Albania", tz: "Europe/Tirane" },
  { name: "Tokyo", country: "Japan", tz: "Asia/Tokyo" },
  { name: "Toronto", country: "Canada", tz: "America/Toronto" },
  { name: "Toulouse", country: "France", tz: "Europe/Paris" },
  { name: "Tripoli", country: "Libya", tz: "Africa/Tripoli" },
  { name: "Tunis", country: "Tunisia", tz: "Africa/Tunis" },
  { name: "Ulaanbaatar", country: "Mongolia", tz: "Asia/Ulaanbaatar" },
  { name: "Valencia", country: "Spain", tz: "Europe/Madrid" },
  { name: "Valletta", country: "Malta", tz: "Europe/Malta" },
  { name: "Vancouver", country: "Canada", tz: "America/Vancouver" },
  { name: "Venice", country: "Italy", tz: "Europe/Rome" },
  { name: "Vienna", country: "Austria", tz: "Europe/Vienna" },
  { name: "Vilnius", country: "Lithuania", tz: "Europe/Vilnius" },
  { name: "Warsaw", country: "Poland", tz: "Europe/Warsaw" },
  { name: "Washington DC", country: "United States", tz: "America/New_York" },
  { name: "Wellington", country: "New Zealand", tz: "Pacific/Auckland" },
  { name: "Winnipeg", country: "Canada", tz: "America/Winnipeg" },
  { name: "Yangon", country: "Myanmar", tz: "Asia/Yangon" },
  { name: "Yerevan", country: "Armenia", tz: "Asia/Yerevan" },
  { name: "Zagreb", country: "Croatia", tz: "Europe/Zagreb" },
  { name: "Zurich", country: "Switzerland", tz: "Europe/Zurich" },
];

export const CITIES: City[] = RAW_CITIES.sort((a, b) => a.name.localeCompare(b.name, "en"));

let zonesCache: string[] | null = null;

export function allZones(): string[] {
  if (zonesCache) return zonesCache;
  try {
    const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
    const supported = intl.supportedValuesOf?.("timeZone");
    if (Array.isArray(supported) && supported.length > 0) {
      zonesCache = supported;
      return zonesCache;
    }
  } catch {
    // Fall through to the city zones.
  }
  zonesCache = Array.from(new Set(CITIES.map((c) => c.tz)));
  return zonesCache;
}

export function zoneLabel(tz: string): string {
  return tz.split("/").pop()!.replaceAll("_", " ");
}

export type Place = { label: string; sub: string; tz: string; city: string };

function fromCity(city: City): Place {
  return {
    label: city.name,
    sub: `${city.country} · ${city.tz} · ${clockNow(city.tz, new Date())}`,
    tz: city.tz,
    city: city.name,
  };
}

export function searchPlaces(query: string, limit = 8): Place[] {
  const max = Math.max(0, Math.floor(limit));
  if (max === 0) return [];
  const q = query.trim().toLowerCase();
  if (!q) return CITIES.slice(0, max).map(fromCity);

  const scored: { city: City; rank: number; index: number }[] = [];
  CITIES.forEach((city, index) => {
    const name = city.name.toLowerCase();
    const country = city.country.toLowerCase();
    const tz = city.tz.toLowerCase();
    let rank = -1;
    if (name.startsWith(q)) rank = 0;
    else if (name.includes(q)) rank = 1;
    else if (country.includes(q)) rank = 2;
    else if (tz.includes(q)) rank = 3;
    if (rank >= 0) scored.push({ city, rank, index });
  });
  scored.sort((a, b) => a.rank - b.rank || a.index - b.index);

  const results: Place[] = scored.slice(0, max).map((item) => fromCity(item.city));
  const usedZones = new Set(results.map((r) => r.tz));
  let added = 0;

  for (const tz of allZones()) {
    if (results.length >= max || added >= 4) break;
    if (usedZones.has(tz)) continue;
    const label = zoneLabel(tz);
    if (label.toLowerCase().includes(q) || tz.toLowerCase().includes(q)) {
      results.push({
        label,
        sub: `${tz} · ${clockNow(tz, new Date())}`,
        tz,
        city: label,
      });
      usedZones.add(tz);
      added += 1;
    }
  }

  return results.slice(0, max);
}
