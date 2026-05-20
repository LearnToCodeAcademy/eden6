// ─── Eager image index: all assets available synchronously at startup ────────
const ALL_SCENE_IMAGES = import.meta.glob<{ default: string }>(
  '../assets/**/*.{png,jpg,jpeg,webp}',
  { eager: true }
);

// ─── Synchronous URL lookup ───────────────────────────────────────────────────
// Each folder contains exactly one image named after the folder itself.
// Example: school/cafeteria → ../assets/school/cafeteria/cafeteria.png
export function getSceneImageUrl(folder: string): string | null {
  const folderName = folder.split('/').pop() ?? '';
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const path = `../assets/${folder}/${folderName}.${ext}`;
    const mod = ALL_SCENE_IMAGES[path];
    if (mod?.default) return mod.default;
  }
  // Fallback: any image in the folder (alphabetically first)
  const prefix = `../assets/${folder}/`;
  const fallback = Object.entries(ALL_SCENE_IMAGES)
    .filter(([k]) => k.startsWith(prefix))
    .sort(([a], [b]) => a.localeCompare(b))[0];
  return fallback?.[1]?.default ?? null;
}

// ─── Keyword patterns ─────────────────────────────────────────────────────────
// Pre-compiled at module load time.
// Single-word keywords use \b word boundaries so "road" never fires on "broad".
// Multi-word and hyphenated phrases use plain includes (phrase boundaries are enough).

interface FolderEntry {
  patterns: RegExp[];
  folder: string;
}

function compile(keywords: string[]): RegExp[] {
  return keywords.map(kw => {
    const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Multi-word / hyphenated → phrase match (no word-boundary ambiguity)
    if (/[\s\-]/.test(kw)) return new RegExp(esc, 'i');
    // Single word → strict word-boundary match
    return new RegExp(`\\b${esc}\\b`, 'i');
  });
}

// Ordered MOST-SPECIFIC first within each category, and specific sub-locations
// before the generic category fallback at the bottom of each group.
const FOLDER_MAP: FolderEntry[] = [

  // ════════════════════════════════════════════════════════════════
  //  SCHOOL sub-locations
  // ════════════════════════════════════════════════════════════════

  {
    folder: 'school/cafeteria',
    patterns: compile([
      'cafeteria', 'lunchroom', 'lunch room', 'canteen',
      'dining hall', 'dining area', 'school kitchen', 'food hall',
      'lunch table', 'lunch break', 'eat lunch', 'eating area',
      'school cafeteria', 'school dining',
    ]),
  },
  {
    folder: 'school/classroom',
    patterns: compile([
      'classroom', 'class room', 'homeroom', 'home room',
      'lecture room', 'lecture hall', 'school desk', 'school desks',
      'chalkboard', 'whiteboard', 'teacher\'s desk', 'attendance',
      'period class', 'class period', 'school lesson', 'school subject',
      'in class', 'during class', 'after class',
    ]),
  },
  {
    folder: 'school/science_lab',
    patterns: compile([
      'science lab', 'science laboratory', 'chemistry lab', 'bio lab',
      'biology lab', 'physics lab', 'chem lab', 'lab room',
      'experiment room', 'school lab', 'lab equipment', 'test tubes',
      'bunsen burner', 'lab coat', 'laboratory',
    ]),
  },
  {
    folder: 'school/locker_room',
    patterns: compile([
      'locker room', 'changing room', 'change room', 'gym locker',
      'school locker', 'locker bay', 'locker area', 'locker hall',
    ]),
  },
  {
    folder: 'school/stairwell',
    patterns: compile([
      'stairwell', 'staircase', 'fire escape', 'school stairs',
      'flight of stairs', 'up the stairs', 'down the stairs',
      'stair landing', 'between floors', 'school stairway',
    ]),
  },
  {
    folder: 'school/gymnasium',
    patterns: compile([
      'gymnasium', 'gym floor', 'basketball court', 'sports hall',
      'school gym', 'assembly hall', 'indoor court', 'volleyball court',
      'school auditorium', 'bleachers', 'locker area gym',
    ]),
  },
  {
    folder: 'school/rooftop',
    patterns: compile([
      'school rooftop', 'roof top', 'on the roof', 'school roof',
      'rooftop of the school', 'rooftop access', 'rooftop door',
    ]),
  },
  {
    folder: 'school/library',
    patterns: compile([
      'school library', 'library shelves', 'reading room', 'book room',
      'bookshelf', 'bookshelves', 'school books', 'library floor',
      'study room', 'silent study',
    ]),
  },
  {
    folder: 'school/bathroom',
    patterns: compile([
      'school bathroom', 'school restroom', 'school toilet', 'school washroom',
      'bathroom stall', 'restroom stall', 'boys bathroom', 'girls bathroom',
      'school lavatory', 'mirror bathroom',
    ]),
  },
  {
    folder: 'school/hallway',
    patterns: compile([
      'school hallway', 'school corridor', 'school hall', 'hallway',
      'corridor', 'between classes', 'school passage', 'hall of school',
      'main hall', 'empty hall',
    ]),
  },
  // Generic school fallback — must come AFTER all specific sub-locations
  {
    folder: 'school/hallway',
    patterns: compile([
      'school', 'campus', 'academy', 'high school', 'middle school',
      'elementary school', 'student body', 'school building', 'school grounds',
    ]),
  },

  // ════════════════════════════════════════════════════════════════
  //  ROAD sub-locations
  // ════════════════════════════════════════════════════════════════

  {
    folder: 'road/military_blockade',
    patterns: compile([
      'military blockade', 'military roadblock', 'armed checkpoint',
      'military barrier', 'army checkpoint', 'soldiers blocking',
      'blockade', 'roadblock',
    ]),
  },
  {
    folder: 'road/traffic_jam',
    patterns: compile([
      'traffic jam', 'gridlock', 'bumper to bumper', 'jammed road',
      'standstill traffic', 'backed up traffic', 'car pile up',
      'abandoned cars', 'line of cars', 'stuck in traffic',
    ]),
  },
  {
    folder: 'road/collapsed_bridge',
    patterns: compile([
      'collapsed bridge', 'fallen bridge', 'broken bridge', 'damaged bridge',
      'bridge collapse', 'bridge is out', 'destroyed bridge', 'bridge wreckage',
    ]),
  },
  {
    folder: 'road/gas_station_road',
    patterns: compile([
      'gas station', 'petrol station', 'fuel station', 'filling station',
      'fuel stop', 'gas pump', 'petrol pump',
    ]),
  },
  {
    folder: 'road/evacuation_route',
    patterns: compile([
      'evacuation route', 'evacuation road', 'escape route', 'escape road',
      'fleeing the city', 'evacuation path', 'people fleeing', 'mass exodus',
      'evacuation zone',
    ]),
  },
  {
    folder: 'road/overgrown_street',
    patterns: compile([
      'overgrown street', 'overgrown road', 'nature reclaiming', 'reclaimed street',
      'vines on road', 'plants on road', 'cracked pavement', 'weeds through asphalt',
      'abandoned overgrown', 'jungle street',
    ]),
  },
  {
    folder: 'road/rainy_street',
    patterns: compile([
      'rainy street', 'rain-soaked street', 'rain-soaked road', 'wet pavement',
      'rain falls on the street', 'raining on the road', 'puddles on the road',
      'soaked street', 'downpour outside',
    ]),
  },
  {
    folder: 'road/foggy_road',
    patterns: compile([
      'foggy road', 'fog-covered road', 'misty road', 'thick fog',
      'fog rolls in', 'visibility poor', 'fog on the road', 'shrouded in fog',
      'dense mist', 'foggy outside',
    ]),
  },
  {
    folder: 'road/tunnel',
    patterns: compile([
      'tunnel', 'underpass', 'road tunnel', 'highway tunnel',
      'through the tunnel', 'dark tunnel', 'tunnel entrance',
    ]),
  },
  {
    folder: 'road/abandoned_highway',
    patterns: compile([
      'highway', 'motorway', 'freeway', 'abandoned highway',
      'deserted highway', 'empty highway', 'interstate',
    ]),
  },
  // Generic road fallback — must come AFTER all specific sub-locations
  {
    folder: 'road/abandoned_highway',
    patterns: compile([
      'street', 'avenue', 'boulevard', 'intersection', 'alleyway',
      'on the road', 'down the road', 'the road ahead', 'along the road',
    ]),
  },

  // ════════════════════════════════════════════════════════════════
  //  GROCERY sub-locations
  // ════════════════════════════════════════════════════════════════

  {
    folder: 'grocery/looted_aisles',
    patterns: compile([
      'looted aisle', 'looted store', 'looted shelves', 'ransacked store',
      'empty shelves', 'picked clean', 'stripped bare', 'ransacked aisle',
      'bare shelves', 'nothing left on shelves',
    ]),
  },
  {
    folder: 'grocery/freezer_section',
    patterns: compile([
      'freezer section', 'frozen aisle', 'frozen food', 'walk-in cooler',
      'refrigerated aisle', 'cold storage aisle', 'freezer room', 'meat section',
    ]),
  },
  {
    folder: 'grocery/cashier_area',
    patterns: compile([
      'cashier', 'checkout', 'cash register', 'store register',
      'front of the store', 'check out lane', 'grocery checkout',
    ]),
  },
  {
    folder: 'grocery/emergency_supply_corner',
    patterns: compile([
      'emergency supply', 'supply corner', 'survival supplies',
      'emergency stash', 'supply cache', 'ration corner', 'disaster supplies',
    ]),
  },
  {
    folder: 'grocery/shattered_entrance',
    patterns: compile([
      'shattered entrance', 'broken store entrance', 'smashed doors',
      'broken glass entrance', 'store front broken', 'smashed storefront',
      'shattered glass store',
    ]),
  },
  {
    folder: 'grocery/dark_backroom',
    patterns: compile([
      'dark backroom', 'store back room', 'staff room store', 'employee area',
      'staff only area', 'back of the store', 'store employee room',
      'back storage room',
    ]),
  },
  {
    folder: 'grocery/storage_room',
    patterns: compile([
      'stock room', 'storage room store', 'supply room store', 'store room',
      'back inventory', 'store supplies', 'grocery storage',
    ]),
  },
  {
    folder: 'grocery/parking_lot',
    patterns: compile([
      'store parking', 'store parking lot', 'supermarket parking',
      'grocery parking', 'outside the store', 'car park store',
    ]),
  },
  {
    folder: 'grocery/full_stock_store',
    patterns: compile([
      'full stock', 'well-stocked', 'fully stocked store', 'before the outbreak store',
      'stocked shelves', 'normal store', 'untouched store',
    ]),
  },
  // Generic grocery fallback — must come AFTER specific sub-locations
  {
    folder: 'grocery/abandoned_store',
    patterns: compile([
      'grocery store', 'grocery shop', 'supermarket', 'convenience store',
      'food store', 'grocery', 'mini mart', 'corner store', 'food market',
    ]),
  },

  // ════════════════════════════════════════════════════════════════
  //  ROOM sub-locations
  // ════════════════════════════════════════════════════════════════

  {
    folder: 'room/quarantine_room',
    patterns: compile([
      'quarantine room', 'quarantine zone', 'isolation room', 'isolation zone',
      'sealed room', 'decontamination room', 'quarantine', 'quarantine area',
    ]),
  },
  {
    folder: 'room/generator_room',
    patterns: compile([
      'generator room', 'power room', 'machine room', 'utility room',
      'generator hum', 'backup generator', 'power generator room',
    ]),
  },
  {
    folder: 'room/bloody_room',
    patterns: compile([
      'bloody room', 'blood-soaked room', 'blood everywhere', 'blood on the walls',
      'massacre site', 'carnage in the room', 'gore in the room', 'blood-covered room',
    ]),
  },
  {
    folder: 'room/emergency_red_room',
    patterns: compile([
      'emergency red room', 'red emergency lights', 'red alert room',
      'emergency lighting room', 'red glow room', 'red light room',
      'alarm lights room', 'siren room',
    ]),
  },
  {
    folder: 'room/candle_lit_room',
    patterns: compile([
      'candle-lit room', 'candlelit room', 'candle lit room', 'lit by candles',
      'by candlelight', 'candle glow', 'flickering candles', 'candlelight room',
      'dimly lit candle', 'candles on the floor',
    ]),
  },
  {
    folder: 'room/barricaded_room',
    patterns: compile([
      'barricaded room', 'door barricaded', 'furniture against the door',
      'fortified room', 'blockade the door', 'blocked the entrance room',
      'door blocked', 'barricade the room',
    ]),
  },
  {
    folder: 'room/flooded_room',
    patterns: compile([
      'flooded room', 'water rising room', 'ankle-deep water room',
      'knee-deep water', 'water flooding the room', 'waterlogged room',
      'flooded floor', 'water pouring in room',
    ]),
  },
  {
    folder: 'room/infected_room',
    patterns: compile([
      'infected room', 'room overrun', 'zombies in the room', 'room is compromised',
      'contaminated room', 'room full of infected', 'room full of zombies',
    ]),
  },
  {
    folder: 'room/abandoned_room',
    patterns: compile([
      'abandoned room', 'empty room', 'derelict room', 'forgotten room',
      'dusty room', 'unused room', 'vacant room', 'deserted room',
    ]),
  },
  {
    folder: 'room/survivor_room',
    patterns: compile([
      'survivor room', 'survivor base', 'safe room', 'refuge room',
      'hideout room', 'secure room', 'camp room', 'sleeping area',
      'resting area', 'sleeping quarters room',
    ]),
  },
  // Generic room fallback — must come AFTER specific sub-locations
  {
    folder: 'room/survivor_room',
    patterns: compile([
      'the room', 'into the room', 'enter the room', 'inside the room',
      'a small room', 'nearby room', 'find a room', 'check the room',
    ]),
  },

  // ════════════════════════════════════════════════════════════════
  //  HOUSE sub-locations
  // ════════════════════════════════════════════════════════════════

  {
    folder: 'house/collapsed_house',
    patterns: compile([
      'collapsed house', 'ruined house', 'destroyed house', 'crumbled house',
      'rubble house', 'fallen house', 'house in ruins', 'building collapse',
      'structural collapse',
    ]),
  },
  {
    folder: 'house/barricaded_house',
    patterns: compile([
      'barricaded house', 'fortified house', 'fortified home', 'house barricaded',
      'reinforce the house', 'board up windows', 'nail up doors house',
    ]),
  },
  {
    folder: 'house/living_room',
    patterns: compile([
      'living room', 'front room', 'sitting room', 'lounge room',
      'family room', 'main room home', 'couch room', 'sofa room',
    ]),
  },
  {
    folder: 'house/kitchen',
    patterns: compile([
      'kitchen', 'cooking area', 'stove room', 'kitchen counter',
      'kitchen table', 'home cooking', 'kitchen cupboard', 'kitchen sink',
      'fridge room', 'pantry',
    ]),
  },
  {
    folder: 'house/bedroom',
    patterns: compile([
      'bedroom', 'bed room', 'sleeping quarters', 'master bedroom',
      'your bedroom', 'my bedroom', 'spare bedroom', 'guest bedroom',
      'go to bed', 'going to sleep home',
    ]),
  },
  {
    folder: 'house/bathroom',
    patterns: compile([
      'home bathroom', 'house bathroom', 'home restroom', 'family bathroom',
      'bathroom home', 'shower room', 'bath room', 'bathtub',
    ]),
  },
  {
    folder: 'house/basement',
    patterns: compile([
      'basement', 'cellar', 'underground room home', 'below ground',
      'downstairs', 'sub-basement', 'home basement', 'house cellar',
    ]),
  },
  {
    folder: 'house/attic',
    patterns: compile([
      'attic', 'loft', 'up in the attic', 'roof space', 'house attic',
      'attic space', 'attic door', 'upstairs attic',
    ]),
  },
  {
    folder: 'house/garage',
    patterns: compile([
      'garage', 'car garage', 'workshop', 'tool room', 'home garage',
      'vehicle garage', 'parking garage home', 'garage door',
    ]),
  },
  {
    folder: 'house/backyard',
    patterns: compile([
      'backyard', 'back yard', 'back garden', 'garden home', 'yard home',
      'porch', 'front porch', 'back porch', 'outdoor home', 'behind the house',
    ]),
  },
  // Generic house fallback — must come AFTER all specific sub-locations
  {
    folder: 'house/living_room',
    patterns: compile([
      'house', 'home', 'apartment', 'flat', 'residence', 'return home',
      'our place', 'back home', 'inside the house', 'inside the home',
    ]),
  },
];

// ─── Main resolver ────────────────────────────────────────────────────────────

export function resolveLocationFolder(text: string): string | null {
  if (!text) return null;
  for (const entry of FOLDER_MAP) {
    if (entry.patterns.some(p => p.test(text))) {
      return entry.folder;
    }
  }
  return null;
}

/**
 * Resolve a scene image folder from the AI's explicit /location_change:X/ tag
 * OR from narrator text. Returns the folder key and synchronous image URL.
 */
export function resolveSceneImage(
  text: string
): { folder: string; imageUrl: string | null } | null {
  const folder = resolveLocationFolder(text);
  if (!folder) return null;
  const imageUrl = getSceneImageUrl(folder);
  return { folder, imageUrl };
}
