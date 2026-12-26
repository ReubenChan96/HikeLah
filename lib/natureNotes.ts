// "What you might spot" on a trail page: a few animals and plants that
// families can look out for, in plain words for children and grandparents.
// Each trail's lines are written in our own words from the park guide pages
// listed under `sources` (read 27 Dec 2026), never copied from them. Reuben
// checks every line before it goes live. A trail with no entry shows no
// section: we'd rather say nothing than guess.

export interface Spot {
  /** The common name, as a park guide spells it. */
  name: string;
  /** One short sentence a child could follow. */
  line: string;
}

export interface NatureNote {
  spots: Spot[];
  /** One kind, practical tip, when the trail has one worth knowing. */
  tip?: string;
  sources: { label: string; url: string }[];
}

/** Said on every trail with notes, because it's true everywhere in Singapore. */
export const FEEDING_TIP = 'Feeding wild animals is against the law in Singapore, so keep snacks in a closed bag.';

export const FEEDING_SOURCE = {
  label: 'When encountering animals',
  url: 'https://www.nparks.gov.sg/visit/when-visiting-parks/when-encountering-animals',
};

const park = (slug: string, label: string) => ({ label, url: `https://www.nparks.gov.sg/visit/parks/park-detail/${slug}` });

export const NATURE_NOTES: Record<string, NatureNote> = {
  'Bukit Timah Nature Reserve': {
    spots: [
      { name: 'Greater Racket-tailed Drongo', line: 'A shiny black bird with two long tail feathers that end in little paddles.' },
      { name: 'Malayan Colugo', line: 'A furry glider that hugs tree trunks. Look closely, it blends in with the bark.' },
      { name: 'Seraya', line: 'The tallest rainforest tree in Singapore, about 60 m high.' },
    ],
    tip: 'Pets aren\'t allowed in the reserve, to keep its animals safe.',
    sources: [park('bukit-timah-nature-reserve', 'Bukit Timah Nature Reserve')],
  },
  'MacRitchie Reservoir Trail': {
    spots: [
      { name: 'Long-tailed Macaque', line: 'Monkeys that live in the forest here. Watch them from a distance.' },
      { name: 'Banded Woodpecker', line: 'Listen for tapping on tree trunks, then look up to find it.' },
      { name: 'Tembusu', line: 'A big tree with dark brown bark full of deep cracks.' },
    ],
    tip: 'Monkeys link plastic bags with food, so carry snacks in a closed backpack.',
    sources: [{ label: 'Hello MacRitchie', url: 'https://www.nparks.gov.sg/publications-resources/articles/hello-macritchie' }],
  },
  'TreeTop Walk (From Windsor Nature Park)': {
    spots: [
      { name: 'Greater Racket-tailed Drongo', line: 'Windsor\'s Drongo Trail is named after this black bird with paddle-tipped tail feathers.' },
      { name: 'Masked Rough-sided Frog', line: 'Near the streams, listen for its "yip-yip-yip" call.' },
      { name: 'Lesser Mousedeer', line: 'Singapore\'s smallest hoofed animal, about 2 kg, smaller than a pet cat. Very shy.' },
    ],
    tip: 'From the TreeTop Walk, look out over the treetops for eagles and other big birds.',
    sources: [
      park('windsor-nature-park', 'Windsor Nature Park'),
      { label: 'Central Catchment Nature Reserve', url: 'https://www.nparks.gov.sg/visit/parks/central-catchment-nature-reserve' },
    ],
  },
  'Sungei Buloh Wetland Reserve': {
    spots: [
      { name: 'Monitor lizards', line: 'Big lizards that sunbathe by the paths and swim in the water.' },
      { name: 'Smooth-coated Otter', line: 'Otter families swim and play in the ponds and rivers.' },
      { name: 'Migratory shorebirds', line: 'From August to April, birds like the Whimbrel stop here on their long journey.' },
    ],
    tip: 'Estuarine crocodiles live here too. Stay on the paths and keep away from the water\'s edge.',
    sources: [park('sungei-buloh-wetland-reserve', 'Sungei Buloh Wetland Reserve')],
  },
  'Kranji Marshes': {
    spots: [
      { name: 'Purple Swamphen', line: 'A purple-blue bird with a red beak that walks on floating plants.' },
      { name: 'Common Moorhen', line: 'A dark bird with a red forehead that swims like a little duck.' },
      { name: 'Migrating eagles and hawks', line: 'From November to March, look up for birds of prey passing through.' },
    ],
    tip: 'Use the bird hides and keep voices low, and you\'ll see much more.',
    sources: [park('kranji-marshes', 'Kranji Marshes')],
  },
  'Labrador Nature Park': {
    spots: [
      { name: 'Plantain Squirrel', line: 'A small squirrel with an orange belly and a black stripe on each side.' },
      { name: 'Black-naped Oriole', line: 'A bright yellow bird with a black band across its head.' },
      { name: 'Sea Grape tree', line: 'A seaside tree with bunches of reddish fruit that look like grapes.' },
    ],
    sources: [park('labrador-nature-reserve', 'Labrador Nature Reserve')],
  },
  'Coney Island Park': {
    spots: [
      { name: 'Giant mudskipper', line: 'A fish that walks on mud with its fins. Look in the mangroves at low tide.' },
      { name: 'Common Flameback', line: 'A woodpecker with a bright red crest and a golden back.' },
      { name: 'Tree-climbing crabs', line: 'Small crabs that climb up mangrove trees.' },
    ],
    tip: 'Monkeys and wild boars live here. Give them space, and wear long pants against sandflies.',
    sources: [park('coney-island-park', 'Coney Island Park')],
  },
  'Marang Trail and Faber Walk, Mt Faber Park': {
    spots: [
      { name: 'Birds of prey', line: 'Look up into the treetops for eagles and hawks, like the Changeable Hawk-eagle.' },
    ],
    tip: 'Birds are easiest to spot early in the morning or near evening.',
    sources: [park('mount-faber-park', 'Mount Faber Park')],
  },
  'Southern Ridges': {
    spots: [
      { name: 'Birds of prey', line: 'Around Mount Faber, look up for eagles and hawks resting in the treetops.' },
      { name: 'White-crested Laughingthrush', line: 'A noisy bird with a white head that travels in chattering groups.' },
      { name: 'Tembusu', line: 'At Kent Ridge, find this big tree whose berries feed birds and bats.' },
    ],
    sources: [park('mount-faber-park', 'Mount Faber Park'), { label: 'Kent Ridge Park', url: 'https://www.nparks.gov.sg/visit/parks/kent-ridge-park' }],
  },
  'Kent Ridge Park': {
    spots: [
      { name: 'Brahminy Kite', line: 'A bird of prey with a white head and a chestnut-red body.' },
      { name: 'White-crested Laughingthrush', line: 'A noisy bird with a white head that travels in chattering groups.' },
      { name: 'Tembusu', line: 'A big tree whose berries feed birds and bats.' },
    ],
    sources: [{ label: 'Kent Ridge Park', url: 'https://www.nparks.gov.sg/visit/parks/kent-ridge-park' }],
  },
  'Chestnut Nature Park': {
    spots: [
      { name: 'Straw-headed Bulbul', line: 'A rare songbird with a golden head. Listen for its loud, bubbly song.' },
      { name: 'Brown-chested Jungle Flycatcher', line: 'Another rare forest bird that visits the park. Walk quietly to spot one.' },
    ],
    tip: 'Pets aren\'t allowed here, to keep its animals safe.',
    sources: [park('chestnut-nature-park', 'Chestnut Nature Park')],
  },
  'Bukit Batok Nature Park Walking Trail': {
    spots: [
      { name: 'Malayan Colugo', line: 'A furry glider that hugs tree trunks. Look closely, it blends in with the bark.' },
      { name: 'Grey-headed Fish-eagle', line: 'A big eagle that hunts for fish.' },
      { name: 'Fruit trees', line: 'Rambutan, mango and durian trees grow along the paths.' },
    ],
    sources: [park('bukit-batok-nature-park', 'Bukit Batok Nature Park')],
  },
  'East Coast Park': {
    spots: [
      { name: 'Hermit crabs', line: 'At low tide, look for little crabs carrying shells on their backs.' },
      { name: 'Sea stars', line: 'Hiding in the seagrass when the tide goes out.' },
      { name: 'Casuarina', line: 'Tall seaside trees with needle-like leaves that rustle in the wind.' },
    ],
    tip: 'Look, don\'t touch: leave sea creatures where you find them.',
    sources: [park('east-coast-park', 'East Coast Park')],
  },
  'Bishan-Ang Mo Kio Park': {
    spots: [
      { name: 'Purple Heron', line: 'A tall, thin bird that stands very still by the river, waiting for fish.' },
      { name: 'White-breasted Waterhen', line: 'A dark bird with a white face that walks at the water\'s edge.' },
      { name: 'Butterflies', line: 'The Butterfly Habitat has more than 30 kinds, like the orange Plain Tiger.' },
    ],
    sources: [park('bishan-ang-mo-kio-park', 'Bishan-Ang Mo Kio Park')],
  },
  'Bedok Reservoir Park': {
    spots: [
      { name: 'White-bellied Sea Eagle', line: 'A large white and grey eagle that swoops down to catch fish.' },
      { name: 'Crimson Dropwing', line: 'A bright red dragonfly that rests on plants by the water.' },
      { name: 'Peacock Pansy', line: 'An orange butterfly with eye spots on its wings.' },
    ],
    sources: [park('bedok-reservoir-park', 'Bedok Reservoir Park')],
  },
  'Changi Beach Park': {
    spots: [
      { name: 'Casuarina avenue', line: 'A row of tall seaside trees between car parks 6 and 7.' },
      { name: 'Bulbuls', line: 'Small songbirds that come to eat the fruit of the Kicar tree.' },
    ],
    tip: 'Wear covered shoes on the shore: there are sharp rocks and spiny animals.',
    sources: [park('changi-beach-park', 'Changi Beach Park')],
  },
  'Bukit Gombak Park': {
    spots: [
      { name: 'Butterflies', line: 'More than 20 kinds live here, like the Plain Tiger and the Lime Butterfly.' },
      { name: 'Giant Milkweed', line: 'A plant butterflies love. Stop beside it and wait.' },
    ],
    sources: [park('bukit-gombak-park', 'Bukit Gombak Park')],
  },
  'Rail Corridor': {
    spots: [
      { name: 'Greater Racket-tailed Drongo', line: 'A shiny black bird with two long tail feathers that end in little paddles.' },
      { name: 'Common Birdwing', line: 'A big butterfly with black and golden-yellow wings.' },
      { name: 'Straw-headed Bulbul', line: 'A rare songbird with a golden head and a loud, bubbly song.' },
    ],
    sources: [{ label: 'Rail Corridor biodiversity', url: 'https://railcorridor.nparks.gov.sg/biodiversity/' }],
  },
  'Western Adventure Loop': {
    spots: [
      { name: 'Olive-backed Sunbird', line: 'A tiny bird with a yellow belly that sips nectar from flowers.' },
      { name: 'Pink-necked Green Pigeon', line: 'A green pigeon. The males have a pink and orange neck.' },
      { name: 'Common Flameback', line: 'A woodpecker with a bright red crest and a golden back.' },
    ],
    sources: [park('zhenghua-nature-park', 'Zhenghua Nature Park')],
  },
};

/** The notes for one trail, or null when we have none we can stand behind. */
export function natureNote(trailName: string): NatureNote | null {
  return NATURE_NOTES[trailName] ?? null;
}
