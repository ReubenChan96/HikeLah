// Corrections to STB's Tourist Attractions dataset (data.gov.sg), which STB
// last updated in June 2018. buildAttractions() in transform.mjs applies them
// on every rebuild, so they survive a refresh. Checked 26 Dec 2026.
//
// Names are matched after cleanName(), so write them as the page shows them.
// When a place in DROP comes back under a new name or a new address in a
// future STB update, it is no longer matched and shows again: that's intended.

/** Places that have closed, moved away from the dataset's location, or aren't one place. */
export const DROP = {
  'Jurong Bird Park': 'Closed on 3 Jan 2023; the birds moved to Bird Paradise in Mandai.',
  'Contemporary Arts Center': "NTU CCA Singapore closed its Gillman Barracks exhibition spaces in March 2021.",
  'The Substation, Singapore Contemporary Art Centre': 'Left 45 Armenian Street in July 2021.',
  'Singapore Art Museum': 'The Bras Basah building closed for redevelopment; SAM is now at Tanjong Pagar Distripark.',
  'SAM at 8Q & Singapore Art Museum': 'Closed with the main SAM building for redevelopment.',
  'Red Dot Design Museum': 'Moved from Maxwell Road to Marina Bay.',
  'Chinatown Heritage Centre': "Chinatown's site lists it as suspended until further notice.",
  'Shophouses': 'A building type, not one place.',
  'PARKROYAL on Pickering': 'A hotel.',
  'The Interlace': 'A private housing estate, not open to visitors.',
};

/** Places whose name has changed, or whose page title doesn't say what they are. */
export const RENAME = {
  'Singapore Philatelic Museum': {
    name: "Children's Museum Singapore",
    summary: 'The former Singapore Philatelic Museum, reopened in 2022 as a museum for children.',
  },
  'River Safari': { name: 'River Wonders' },
  'Changi Museum': { name: 'Changi Chapel and Museum' },
  'Old Ford Factory Singapore Museum': { name: 'Former Ford Factory' },
  'Singapore Science Centre': { name: 'Science Centre Singapore' },
  'Universal Studios Singapore Theme Park': { name: 'Universal Studios Singapore' },
  'Esplanade Theatre': { name: 'Esplanade Theatres on the Bay' },
  'Singapore Garden & Singapore Park': { name: 'The Southern Ridges' },
  'MacRitchie Singapore & Singapore Nature Reserve': { name: 'MacRitchie Reservoir Park' },
  'Pulau Ubin & Singapore Islands': { name: 'Pulau Ubin' },
  'Cable Car Singapore & Mount Faber': { name: 'Singapore Cable Car' },
  'Asian Civilisations Museum & Singapore Museum': { name: 'Asian Civilisations Museum' },
  'Fuk Tak Chi Museum & Places of Interest': { name: 'Fuk Tak Chi Museum' },
  'Kampong Glam & Malay Culture': { name: 'Kampong Glam' },
  'MINT Museum of Toys Singapore & Toy Museum': { name: 'MINT Museum of Toys' },
  'Singapore Coins and Notes Museum & Museum': { name: 'Singapore Coins and Notes Museum' },
  'Bras Basah.Bugis, Singapore Cultural District': { name: 'Bras Basah.Bugis' },
  'Dalhousie Obelisk, a Singapore Landmark': { name: 'Dalhousie Obelisk' },
  'Kranji War Memorial Landmark': { name: 'Kranji War Memorial' },
  'The Civilian War Memorial park': { name: 'Civilian War Memorial' },
  'Raffles Statue – Sir Stamford Raffles Landing Site': { name: "Raffles' Landing Site" },
};

/** Official names that end in "Singapore", so cleanName() keeps it. */
export const KEEP_SINGAPORE = new Set([
  'National Gallery Singapore',
  'Raffles Singapore',
  'Institute of Contemporary Arts Singapore',
  'Universal Studios Singapore',
  "Children's Museum Singapore",
  'Science Centre Singapore',
]);

/**
 * STB's PAGETITLE is a web page title ("Singapore Zoo: Attractions & Things
 * to Do", "Gillman Barracks – YourSingapore"). This keeps the place's name.
 */
export function cleanName(title) {
  let name = title.replace(/[™®]/g, '').replace(/\s+/g, ' ').trim();
  if (KEEP_SINGAPORE.has(name)) return name;
  name = name
    .replace(/\s*:.*$/, '') // "Singapore Zoo: Attractions & Things to Do"
    .replace(/\s*[-–]\s+.*Singapore.*$/, '') // "Gillman Barracks – YourSingapore", "The Cenotaph - a Singapore War Memorial Landmark"
    .replace(/,\s*Singapore$/, '') // "Night Safari, Singapore"
    .replace(/\s+in Singapore$/, '') // "Armenian Church in Singapore"
    .trim();
  if (!KEEP_SINGAPORE.has(name) && /\S\s+Singapore$/.test(name) && !/\bof Singapore$/.test(name)) {
    name = name.replace(/\s+Singapore$/, ''); // "ArtScience Museum Singapore"
  }
  return name;
}
