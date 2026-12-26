// "What you might spot" on a trail page: a few animals and plants that
// families can look out for, in plain words for children and grandparents.
// Each trail's lines are written in our own words from the park guide pages
// listed under `sources` (read 27 Dec 2026), never copied from them. What a
// line says about looks or habits is checked against the page in `checked`.
// Reuben checks every line before it goes live. A trail with no entry shows no
// section: we'd rather say nothing than guess.

export interface Spot {
  /** The common name, as a park guide spells it. */
  name: string;
  /** One short sentence a child could follow. */
  line: string;
  /** The page that confirms how it looks or behaves, as the line says. */
  checked: string;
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
      { name: 'Greater Racket-tailed Drongo', line: 'A glossy black bird with two very long, thin tail feathers.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/birds/other-birds/greater-racket-tailed-drongo/' },
      { name: 'Malayan Colugo', line: 'A furry glider that rests on tree trunks by day. Look closely, it blends in with the bark.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/mammals/other-mammals/sunda-colugo/' },
      { name: 'Seraya', line: 'The tallest rainforest tree in Singapore, about 60 m high.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/bukit-timah-nature-reserve' },
    ],
    tip: 'Pets aren\'t allowed in the reserve, to keep its animals safe.',
    sources: [park('bukit-timah-nature-reserve', 'Bukit Timah Nature Reserve')],
  },
  'MacRitchie Reservoir Trail': {
    spots: [
      { name: 'Long-tailed Macaque', line: 'Monkeys that live in the forest here. Watch them from a distance.', checked: 'https://avs.nparks.gov.sg/wildlife/encountering-wildlife/macaques/' },
      { name: 'Banded Woodpecker', line: 'A woodpecker with red wings and a yellow patch on the back of its neck.', checked: 'https://singaporebirds.com/species/banded-woodpecker' },
      { name: 'Tembusu', line: 'A big tree with dark brown bark full of deep cracks.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/flowering-plants/trees/tembusu/' },
    ],
    tip: 'Monkeys know that plastic bags often hold food, so carry snacks in a closed backpack.',
    sources: [
      { label: 'Hello MacRitchie', url: 'https://www.nparks.gov.sg/publications-resources/articles/hello-macritchie' },
      { label: 'Macaques in Singapore', url: 'https://avs.nparks.gov.sg/wildlife/encountering-wildlife/macaques/' },
    ],
  },
  'TreeTop Walk (From Windsor Nature Park)': {
    spots: [
      { name: 'Greater Racket-tailed Drongo', line: 'Windsor\'s Drongo Trail is named after this glossy black bird with very long tail feathers.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/birds/other-birds/greater-racket-tailed-drongo/' },
      { name: 'Masked Rough-sided Frog', line: 'Near the streams in the evening, listen for its "yip-yip-yip" call.', checked: 'https://www.nparks.gov.sg/florafaunaweb/fauna/6/5/6514' },
      { name: 'Lesser Mousedeer', line: 'Singapore\'s smallest hoofed animal, about 2 kg. Very shy.', checked: 'https://www.nparks.gov.sg/visit/parks/central-catchment-nature-reserve' },
    ],
    tip: 'From the TreeTop Walk, look out over the treetops for eagles and other big birds.',
    sources: [
      park('windsor-nature-park', 'Windsor Nature Park'),
      { label: 'Central Catchment Nature Reserve', url: 'https://www.nparks.gov.sg/visit/parks/central-catchment-nature-reserve' },
    ],
  },
  'Sungei Buloh Wetland Reserve': {
    spots: [
      { name: 'Monitor lizards', line: 'Big lizards that live near ponds and streams.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/reptiles/lizards/malayan-water-monitor/' },
      { name: 'Smooth-coated Otter', line: 'Otter families live around the ponds and mangroves.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/mammals/other-mammals/smooth-coated-otter/' },
      { name: 'Migratory shorebirds', line: 'From August to April, birds like the Whimbrel stop here on their long journey.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/sungei-buloh-wetland-reserve' },
    ],
    tip: 'Estuarine crocodiles live here too. Stay on the paths and keep away from the water\'s edge.',
    sources: [park('sungei-buloh-wetland-reserve', 'Sungei Buloh Wetland Reserve')],
  },
  'Kranji Marshes': {
    spots: [
      { name: 'Purple Swamphen', line: 'A purple bird with a big red beak and long red legs.', checked: 'https://singaporebirds.com/species/purple-swamphen' },
      { name: 'Common Moorhen', line: 'A black bird with a red forehead that swims like a little duck.', checked: 'https://singaporebirds.com/species/common-moorhen' },
      { name: 'Migrating hawks', line: 'From November to March, look up for birds of prey like the Black Baza passing through.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/kranji-marshes' },
    ],
    tip: 'Use the bird hides and keep voices low, and you\'ll see much more.',
    sources: [park('kranji-marshes', 'Kranji Marshes')],
  },
  'Labrador Nature Park': {
    spots: [
      { name: 'Plantain Squirrel', line: 'A small squirrel with a thin dark stripe along each side.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/mammals/other-mammals/plantain-squirrel/' },
      { name: 'Black-naped Oriole', line: 'A bright yellow bird with a black band through its eye.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/birds/other-birds/black-naped-oriole/' },
      { name: 'Sea Grape tree', line: 'A seaside tree with reddish fruit that look like grapes.', checked: 'https://www.nparks.gov.sg/visit/parks/labrador-nature-reserve' },
    ],
    sources: [park('labrador-nature-reserve', 'Labrador Nature Reserve')],
  },
  'Coney Island Park': {
    spots: [
      { name: 'Giant mudskipper', line: 'A fish that skips across the mud on its front fins. Look from the path into the mangroves.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/marine-fishes/giant-mudskipper/' },
      { name: 'Common Flameback', line: 'A woodpecker with a golden back. The males have a red crest.', checked: 'https://singaporebirds.com/species/common-flameback' },
      { name: 'Tree-climbing crabs', line: 'Small crabs that climb up mangrove trees.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/coney-island-park' },
    ],
    tip: 'Monkeys and wild boars live here. Give them space, and wear long pants against sandflies.',
    sources: [park('coney-island-park', 'Coney Island Park')],
  },
  'Marang Trail and Faber Walk, Mt Faber Park': {
    spots: [
      { name: 'Birds of prey', line: 'Look up into the treetops for eagles and hawks, like the Changeable Hawk-eagle.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/mount-faber-park' },
    ],
    tip: 'Birds are easiest to spot early in the morning or near evening.',
    sources: [park('mount-faber-park', 'Mount Faber Park')],
  },
  'Southern Ridges': {
    spots: [
      { name: 'Birds of prey', line: 'Around Mount Faber, look up for eagles and hawks resting in the treetops.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/mount-faber-park' },
      { name: 'White-crested Laughingthrush', line: 'A noisy bird with a white head and crest that moves about in chattering groups.', checked: 'https://singaporebirds.com/species/white-crested-laughingthrush' },
      { name: 'Tembusu', line: 'At Kent Ridge, find this big tree whose small red berries feed birds and bats.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/flowering-plants/trees/tembusu/' },
    ],
    sources: [park('mount-faber-park', 'Mount Faber Park'), { label: 'Kent Ridge Park', url: 'https://www.nparks.gov.sg/visit/parks/kent-ridge-park' }],
  },
  'Kent Ridge Park': {
    spots: [
      { name: 'Brahminy Kite', line: 'A bird of prey with a white head and a chestnut-brown body.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/birds/raptors/brahminy-kite/' },
      { name: 'White-crested Laughingthrush', line: 'A noisy bird with a white head and crest that moves about in chattering groups.', checked: 'https://singaporebirds.com/species/white-crested-laughingthrush' },
      { name: 'Tembusu', line: 'A big tree whose small red berries feed birds and bats.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/flowering-plants/trees/tembusu/' },
    ],
    sources: [{ label: 'Kent Ridge Park', url: 'https://www.nparks.gov.sg/visit/parks/kent-ridge-park' }],
  },
  'Chestnut Nature Park': {
    spots: [
      { name: 'Brown-chested Jungle Flycatcher', line: 'A rare bird that stops here on its yearly journey. Walk quietly to spot one.', checked: 'https://singaporebirds.com/species/brown-chested-jungle-flycatcher' },
      { name: 'Singapore Walking-stick Palm', line: 'A slender forest palm named after Singapore.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/chestnut-nature-park' },
    ],
    tip: 'Pets aren\'t allowed here, to keep its animals safe.',
    sources: [park('chestnut-nature-park', 'Chestnut Nature Park')],
  },
  'Bukit Batok Nature Park Walking Trail': {
    spots: [
      { name: 'Malayan Colugo', line: 'A furry glider that rests on tree trunks by day. Look closely, it blends in with the bark.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/mammals/other-mammals/sunda-colugo/' },
      { name: 'Grey-headed Fish-eagle', line: 'A big eagle that sits quietly over the water, waiting to catch fish.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/birds/raptors/grey-headed-fish-eagle/' },
      { name: 'Fruit trees', line: 'Rambutan, mango and durian trees grow along the paths.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/bukit-batok-nature-park' },
    ],
    sources: [park('bukit-batok-nature-park', 'Bukit Batok Nature Park')],
  },
  'East Coast Park': {
    spots: [
      { name: 'Hermit crabs', line: 'At low tide, with a grown-up close by, look for little crabs carrying shells.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/east-coast-park' },
      { name: 'Sea stars', line: 'Hiding in the seagrass when the tide goes out.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/east-coast-park' },
      { name: 'Casuarina', line: 'Tall seaside trees with needle-like twigs, also called whistling pines.', checked: 'https://www.nparks.gov.sg/florafaunaweb/flora/2/7/2793' },
    ],
    tip: 'Stay close to your grown-up on the shore, and leave sea creatures where you find them.',
    sources: [park('east-coast-park', 'East Coast Park')],
  },
  'Bishan-Ang Mo Kio Park': {
    spots: [
      { name: 'Purple Heron', line: 'A tall bird with a reddish-brown neck that hides in the reeds by the water.', checked: 'https://singaporebirds.com/species/purple-heron' },
      { name: 'White-breasted Waterhen', line: 'A dark grey bird with a bright white face and chest. It walks at the water\'s edge.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/birds/other-birds/white-breasted-waterhen/' },
      { name: 'Butterflies', line: 'The Butterfly Habitat has more than 30 kinds, like the orange Plain Tiger.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/butterflies/plain-tiger/' },
    ],
    sources: [park('bishan-ang-mo-kio-park', 'Bishan-Ang Mo Kio Park')],
  },
  'Bedok Reservoir Park': {
    spots: [
      { name: 'White-bellied Sea Eagle', line: 'A large eagle with a white head and belly and grey wings. It hunts for fish.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/birds/raptors/white-bellied-sea-eagle/' },
      { name: 'Crimson Dropwing', line: 'A dragonfly whose males turn bright pink-red. It rests on plants by the water.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/dragonflies-and-damselflies/crimson-dropwing/' },
      { name: 'Peacock Pansy', line: 'A bright orange butterfly with eye spots on its wings.', checked: 'https://www.nparks.gov.sg/florafaunaweb/fauna/9/8/985' },
    ],
    sources: [park('bedok-reservoir-park', 'Bedok Reservoir Park')],
  },
  'Changi Beach Park': {
    spots: [
      { name: 'Casuarina avenue', line: 'A row of tall seaside trees between car parks 6 and 7.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/changi-beach-park' },
      { name: 'Bulbuls', line: 'Small songbirds that come to eat the fruit of the Kicar tree.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/changi-beach-park' },
    ],
    tip: 'Stay close to your grown-up on the shore, and wear covered shoes: there are sharp rocks and spiny animals.',
    sources: [park('changi-beach-park', 'Changi Beach Park')],
  },
  'Bukit Gombak Park': {
    spots: [
      { name: 'Butterflies', line: 'More than 20 kinds live here, like the Plain Tiger and the Lime Butterfly.', checked: 'https://www.nparks.gov.sg/visit/parks/park-detail/bukit-gombak-park' },
      { name: 'Giant Milkweed', line: 'Plain Tiger caterpillars feed on it. Look but don\'t touch: its milky sap can irritate skin.', checked: 'https://www.nparks.gov.sg/florafaunaweb/flora/1/7/1774' },
    ],
    sources: [park('bukit-gombak-park', 'Bukit Gombak Park')],
  },
  'Rail Corridor': {
    spots: [
      { name: 'Greater Racket-tailed Drongo', line: 'A glossy black bird with two very long, thin tail feathers.', checked: 'https://biodiversitysg.nparks.gov.sg/our-biodiversity/birds/other-birds/greater-racket-tailed-drongo/' },
      { name: 'Common Birdwing', line: 'A big butterfly with golden-yellow back wings edged in black.', checked: 'https://www.nparks.gov.sg/florafaunaweb/fauna/3/2/325' },
    ],
    sources: [{ label: 'Rail Corridor biodiversity', url: 'https://railcorridor.nparks.gov.sg/biodiversity/' }],
  },
  'Western Adventure Loop': {
    spots: [
      { name: 'Olive-backed Sunbird', line: 'A tiny bird with a yellow belly that sips nectar from flowers.', checked: 'https://singaporebirds.com/species/olive-backed-sunbird' },
      { name: 'Pink-necked Green Pigeon', line: 'A green pigeon. The males have a pale pink neck.', checked: 'https://singaporebirds.com/species/pink-necked-green-pigeon' },
      { name: 'Common Flameback', line: 'A woodpecker with a golden back. The males have a red crest.', checked: 'https://singaporebirds.com/species/common-flameback' },
    ],
    sources: [park('zhenghua-nature-park', 'Zhenghua Nature Park')],
  },
};

/** The notes for one trail, or null when we have none we can stand behind. */
export function natureNote(trailName: string): NatureNote | null {
  return NATURE_NOTES[trailName] ?? null;
}
