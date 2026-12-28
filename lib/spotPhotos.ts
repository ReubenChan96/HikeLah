import type { PhotoCredit } from '@/types/trail';

// One photo for each animal and plant in lib/natureNotes.ts, keyed by the name
// used there, so other pages can use them too. All come from Wikimedia Commons;
// author, licence and species were checked on each file's page, and the picture
// against the page in the note's `checked`, on 28 Dec 2026 (docs/photos.md).

export interface SpotPhoto {
  src: string;
  /** What you can see in the picture, for people who can't see it. */
  alt: string;
  /** What is pictured, when it isn't plain from the name: one species of a group, or one part of a tree. */
  shows?: string;
  /** Which part stays in view when a tall photo is cropped (CSS object-position). */
  position?: string;
  /** Show the whole photo, when cropping would lose what to look for. */
  whole?: boolean;
  /** No month: how old a photo of a bird is doesn't change what it looks like. */
  credit: Omit<PhotoCredit, 'taken'>;
}

const LICENCES = {
  'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 2.0': 'https://creativecommons.org/licenses/by-sa/2.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
};

/**
 * The address and credit of a Commons photo. `path` is the file's folder and
 * name there. `width` is one of the sizes Commons keeps ready: 960, or 500 when
 * the original is smaller than that.
 */
function commons(path: string, width: 500 | 960, author: string, license: keyof typeof LICENCES) {
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  const file = encoded.slice(encoded.lastIndexOf('/') + 1);
  return {
    src: `https://thumb.wikimedia.org/wikipedia/commons/thumb/${encoded}/${width}px-${file}`,
    credit: {
      author,
      license,
      licenseUrl: LICENCES[license],
      sourceUrl: `https://commons.wikimedia.org/wiki/File:${file}`,
    },
  };
}

export const SPOT_PHOTOS: Record<string, SpotPhoto> = {
  'Greater Racket-tailed Drongo': {
    alt: 'A glossy black bird on a bare branch, with two thin tail feathers that end in small paddles',
    whole: true,
    ...commons('5/5d/Greater_Racket-tailed_Drongo_(Dicrurus_paradiseus)_-_Flickr_-_Lip_Kee.jpg', 500, 'Lip Kee', 'CC BY-SA 2.0'),
  },
  'Malayan Colugo': {
    alt: 'A furry, grey-green speckled animal clinging to a tree trunk',
    position: '50% 15%',
    ...commons('c/cd/Colugo_(Galeopterus_variegatus,_adult_female),_Central_Catchment_Area,_Singapore_-_20060618.jpg', 960, 'Lip Kee Yap', 'CC BY-SA 2.0'),
  },
  'Seraya': {
    alt: 'Looking up a tall, straight trunk to the leaves high above',
    position: '50% 30%',
    ...commons('c/c0/Rubroshorea_curtisii_59665829.jpg', 960, 'Nasser Halaweh', 'CC BY 4.0'),
  },
  'Long-tailed Macaque': {
    alt: 'A grey-brown monkey with a bare face, sitting among big green leaves',
    ...commons('2/28/Macaca_fascicularis_482606028.jpg', 960, 'Stella Fish', 'CC BY 4.0'),
  },
  'Banded Woodpecker': {
    alt: 'A bird with red wings and a red crest, clinging to a tree trunk',
    position: '50% 20%',
    ...commons('f/f1/Banded_woodpecker_(Picus_miniaceus)_female_-_Flickr_-_Lip_Kee.jpg', 500, 'Lip Kee', 'CC BY-SA 2.0'),
  },
  'Tembusu': {
    alt: 'A tall, spreading tree standing on open ground',
    whole: true,
    ...commons('6/6a/Tembusu_Tree_(Cyrtophyllum_fragrans)_2.jpg', 960, 'Mokkie', 'CC BY-SA 3.0'),
  },
  'Masked Rough-sided Frog': {
    alt: 'A brown, bumpy frog with a dark patch behind its eye, on the forest floor',
    ...commons('2/2e/Pulchrana_laterimaculata,_Side-spotted_swamp_frog_-_Bang_Lang_National_Park_(50770216202).jpg', 960, 'Rushen, Thai National Parks', 'CC BY-SA 2.0'),
  },
  'Lesser Mousedeer': {
    alt: 'The head and shoulders of a small brown animal with big dark eyes and pinkish ears',
    ...commons('2/2f/Tragulus_kanchil_Juni_2023.jpg', 960, 'Udo Schröter', 'CC BY-SA 4.0'),
  },
  'Monitor lizards': {
    shows: 'Malayan Water Monitor',
    alt: 'The long neck and head of a big, dark, scaly lizard beside the water',
    position: '50% 5%',
    ...commons('9/91/Varanus_salvator_macromaculatus_327387299.jpg', 960, 'Luke Romaine', 'CC BY 4.0'),
  },
  'Smooth-coated Otter': {
    alt: 'Two sleek brown otters in green water, one of them eating a fish',
    ...commons('7/71/Lutrogale_perspicillata_-_Jurong_Eco_Garden.jpg', 960, 'JJ Harrison', 'CC BY-SA 4.0'),
  },
  'Migratory shorebirds': {
    shows: 'Whimbrel',
    alt: 'A speckled brown bird with a long, down-curved beak, walking on sand',
    ...commons('f/f1/Eurasian_whimbrel_(Numenius_phaeopus).jpg', 960, 'Hobbyfotowiki', 'CC0'),
  },
  'Common Moorhen': {
    alt: 'A dark bird with a red forehead, a red and yellow beak and yellow-green legs, beside the water',
    ...commons('e/ee/Common_moorhen_(Gallinula_chloropus)_France.jpg', 960, 'Alexis Lours', 'CC BY 4.0'),
  },
  'Migrating hawks': {
    shows: 'Black Baza',
    alt: 'A black and white bird of prey with a striped belly and a small crest, on a branch',
    position: '50% 55%',
    ...commons('7/74/Aviceda_leuphotes,_black_baza.jpg', 960, 'Renjusplace', 'CC BY-SA 3.0'),
  },
  'Plantain Squirrel': {
    alt: 'A small brown squirrel with a long tail, looking down from a branch',
    ...commons('6/60/Callosciurus_notatus_-_Pasir_Ris.jpg', 960, 'JJ Harrison', 'CC BY-SA 4.0'),
  },
  'Black-naped Oriole': {
    alt: 'A bright yellow bird with a pink beak and a black band through its eye',
    ...commons('6/6b/Oriolus_chinensis_585252629.jpg', 960, 'Kalvin Chan', 'CC BY 4.0'),
  },
  'Sea Grape tree': {
    alt: 'A long bunch of round green fruit hanging among big round leaves',
    position: '50% 40%',
    ...commons('f/f4/Uva_de_playa_(Coccoloba_uvifera).jpg', 960, 'Wilfredo Rodríguez', 'CC0'),
  },
  'Giant mudskipper': {
    alt: 'A brown fish with eyes on top of its head, resting in shallow, muddy water',
    ...commons('0/06/Giant_mudskipper_(Periophthalmodon_schlosseri).jpg', 500, 'Lip Kee Yap', 'CC BY-SA 2.0'),
  },
  'Common Flameback': {
    alt: 'A bird with a golden back, a red crest and a black and white striped face',
    ...commons('1/12/Common_Flameback_,_male_(Dinopium_javanense)_-_Flickr_-_Lip_Kee.jpg', 500, 'Lip Kee', 'CC BY-SA 2.0'),
  },
  'Tree-climbing crabs': {
    shows: 'Episesarma chentongense',
    alt: 'A brown crab with purple legs and reddish claws, on a rough grey surface',
    ...commons('6/6f/Tree-climbing_crab_(Episesarma_chentongense).jpg', 960, 'Charles J. Sharp', 'CC BY-SA 4.0'),
  },
  'Birds of prey': {
    shows: 'Changeable Hawk-eagle',
    alt: 'A brown and white streaked bird of prey on a bare branch',
    position: '50% 50%',
    ...commons('b/b3/Changeable_Hawk-Eagle_(Nisaetus_cirrhatus_limnaeetus),_Queenstown,_Singapore_imported_from_iNaturalist_photo_451563018.jpg', 960, 'pittafisher', 'CC BY 4.0'),
  },
  'White-crested Laughingthrush': {
    alt: 'A brown bird with a white head and crest and a black stripe through its eye',
    ...commons('0/02/Garrulax_leucolophus_-_Kent_Ridge_Park.jpg', 960, 'JJ Harrison', 'CC BY-SA 4.0'),
  },
  'Brahminy Kite': {
    alt: 'A bird of prey with a white head and reddish-brown wings, flying overhead',
    position: '50% 70%',
    ...commons('9/9b/Brahminy_Kite_(Haliastur_indus_indus)_-_Flickr_-_Lip_Kee.jpg', 500, 'Lip Kee', 'CC BY-SA 2.0'),
  },
  'Brown-chested Jungle Flycatcher': {
    alt: 'A small, plain brown bird on a thin branch',
    ...commons('7/72/Cyornis_brunneatus_4G4A5677.jpg', 960, 'Khoitran1957', 'CC BY-SA 4.0'),
  },
  'Singapore Walking-stick Palm': {
    shows: 'its feathery leaves',
    alt: 'A palm with long, feathery green leaves on the forest floor',
    ...commons('4/4e/Rhopaloblaste_singaporensis_-_pbsg_-_240229082.jpeg', 960, 'pbsg', 'CC BY 4.0'),
  },
  'Grey-headed Fish-eagle': {
    alt: 'A big brown bird of prey with a grey head, sitting in a leafy tree',
    ...commons('5/5e/Grey-headed_fish-eagle_(Icthyophaga_ichthyaetus)_Prek_Toal.jpg', 960, 'Charles J. Sharp', 'CC BY-SA 4.0'),
  },
  'Fruit trees': {
    shows: 'rambutan',
    alt: 'Three red rambutans covered in soft, hairy spikes',
    ...commons('0/0c/Nephelium_lappaceum201907mx.jpg', 960, 'Carlos Valenzuela', 'CC BY-SA 4.0'),
  },
  'Hermit crabs': {
    shows: 'Coenobita lila',
    alt: 'A small purple crab peeking out of a striped shell on the sand',
    position: '50% 55%',
    ...commons('b/b0/Coenobita_lila_-_Doreen_-_768697931.jpeg', 960, 'Doreen', 'CC BY 4.0'),
  },
  'Sea stars': {
    shows: 'Common Sea Star',
    alt: 'A grey and white sea star with five arms, on wet sand',
    ...commons('a/ae/Common_sea_star_(Archaster_typicus).jpg', 500, 'Ria Tan', 'CC BY-SA 2.0'),
  },
  'Casuarina': {
    alt: 'Thin green twigs that look like pine needles',
    ...commons('f/f4/Casuarina_equisetifolia_257711524.jpg', 960, 'Dinesh Valke', 'CC BY-SA 4.0'),
  },
  'Purple Heron': {
    alt: 'A tall grey bird with a long, reddish-brown striped neck, standing on a pipe',
    ...commons('c/c3/Purple_heron_(Ardea_purpurea_manilensis)_Taal_Lake.jpg', 960, 'Charles J. Sharp', 'CC BY-SA 4.0'),
  },
  'White-breasted Waterhen': {
    alt: 'A dark grey bird with a white face and chest and yellow legs, at the water\'s edge',
    ...commons('0/0f/Amaurornis_phoenicurus_-_Singapore_Botanic_Gardens.jpg', 960, 'JJ Harrison', 'CC BY-SA 4.0'),
  },
  'Butterflies': {
    shows: 'Plain Tiger',
    alt: 'An orange butterfly with black wing tips and white spots, its wings spread open',
    ...commons('4/4d/Plain_tiger_(Danaus_chrysippus_chrysippus)_Phi_Phi.jpg', 960, 'Charles J. Sharp', 'CC BY-SA 4.0'),
  },
  'White-bellied Sea Eagle': {
    alt: 'A large bird with a white head and belly and grey wings, on a branch',
    position: '50% 40%',
    ...commons('6/60/White-bellied_sea-eagle_(Haliaeetus_leucogaster)_Kakadu.jpg', 960, 'Charles J. Sharp', 'CC BY-SA 4.0'),
  },
  'Crimson Dropwing': {
    alt: 'A bright pink-red dragonfly with clear, reddish wings, resting on a stem',
    ...commons('9/92/Crimson_marsh_glider_(Trithemis_aurora)_male_Kuang_Si.jpg', 960, 'Charles J. Sharp', 'CC BY-SA 4.0'),
  },
  'Peacock Pansy': {
    alt: 'A bright orange butterfly with round eye spots on its wings',
    ...commons('2/27/Peacock_pansy_(Junonia_almana)_Siem_Reap.jpg', 960, 'Charles J. Sharp', 'CC BY-SA 4.0'),
  },
  'Bulbuls': {
    shows: 'Yellow-vented Bulbul',
    alt: 'A brown songbird with a pale face, a dark cap and a yellow patch under its tail',
    position: '50% 40%',
    ...commons('9/92/Pycnonotus_goiavier_-_Kent_Ridge_Park.jpg', 960, 'JJ Harrison', 'CC BY-SA 4.0'),
  },
  'Giant Milkweed': {
    alt: 'White and pale purple, star-shaped flowers with a dark purple centre',
    ...commons('c/cb/Crown_flower_(Calotropis_gigantea),_HortPark,_Singapore_-_20090228-01.jpg', 960, 'yeowatzup', 'CC BY 2.0'),
  },
  'Common Birdwing': {
    alt: 'A butterfly with black front wings and golden-yellow back wings, feeding on red flowers',
    ...commons('c/c2/Close_wing_Nectaring_helena_Common_Birdwing_Troides_helena_(Linnaeus,_1758)_-_Common_Birdwing.jpg', 960, 'Colour of wings', 'CC BY-SA 4.0'),
  },
  'Olive-backed Sunbird': {
    shows: 'a male, now also called the Ornate Sunbird',
    alt: 'A tiny bird with a curved beak, a shiny blue throat and a yellow belly',
    ...commons('5/57/Ornate_sunbird_(Cinnyris_ornatus)_male_on_Barringtonia_Pearaing.jpg', 960, 'Charles J. Sharp', 'CC BY-SA 4.0'),
  },
  'Pink-necked Green Pigeon': {
    alt: 'A green pigeon with a pale pink neck and an orange patch on its chest, on a leafy branch',
    ...commons('f/ff/Treron_vernans_male_-_Kent_Ridge_Park.jpg', 960, 'JJ Harrison', 'CC BY-SA 4.0'),
  },
};

// The avenue at Changi Beach Park is a row of the same tree.
SPOT_PHOTOS['Casuarina avenue'] = { ...SPOT_PHOTOS['Casuarina'], shows: 'the needle-like twigs, up close' };
