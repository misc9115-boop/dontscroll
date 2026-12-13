import type { CategoryId, GearId, InterestId } from "./types";

export interface CategoryInfo {
  id: CategoryId;
  name: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: "fitness", name: "Fitness" },
  { id: "mindfulness", name: "Mindfulness" },
  { id: "music", name: "Music" },
  { id: "learning", name: "Learning" },
  { id: "games", name: "Games & Puzzles" },
  { id: "reading", name: "Reading" },
  { id: "writing", name: "Writing" },
  { id: "creativity", name: "Art & Craft" },
  { id: "cooking", name: "Cooking" },
  { id: "outdoors", name: "Outdoors" },
  { id: "social", name: "People" },
  { id: "languages", name: "Languages" },
  { id: "life-skills", name: "Life Skills" },
];

export const CATEGORY_BY_ID = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, CategoryInfo>;

export interface InterestInfo {
  id: InterestId;
  name: string;
  category: CategoryId;
}

const INTEREST_NAMES: Record<CategoryId, [InterestId, string][]> = {
  fitness: [
    ["running", "Running"],
    ["walking", "Walking"],
    ["strength", "Strength training"],
    ["calisthenics", "Bodyweight"],
    ["yoga", "Yoga"],
    ["mobility", "Stretching & mobility"],
    ["cycling", "Cycling"],
    ["swimming", "Swimming"],
    ["climbing", "Climbing"],
    ["hiit", "Cardio & HIIT"],
    ["dance", "Dance"],
    ["sports", "Ball sports"],
  ],
  mindfulness: [
    ["meditation", "Meditation"],
    ["breathwork", "Breathwork"],
    ["reflection", "Reflection"],
    ["gratitude", "Gratitude"],
    ["unplugging", "Unplugging"],
    ["relaxation", "Relaxation"],
  ],
  music: [
    ["guitar", "Guitar & ukulele"],
    ["piano", "Piano"],
    ["singing", "Singing"],
    ["music-theory", "Theory & ear training"],
    ["drums", "Drums & rhythm"],
    ["songwriting", "Songwriting"],
    ["listening", "Listening & discovery"],
  ],
  learning: [
    ["coding", "Coding"],
    ["science", "Science & math"],
    ["history", "History & culture"],
    ["memory", "Study skills & memory"],
    ["courses", "Courses & talks"],
  ],
  games: [
    ["chess", "Chess"],
    ["games", "Board games"],
    ["card-games", "Card games"],
    ["puzzles", "Puzzles & brain teasers"],
    ["video-games", "Video games"],
  ],
  reading: [
    ["fiction", "Fiction"],
    ["nonfiction", "Nonfiction"],
    ["poetry", "Poetry"],
    ["articles", "Articles & essays"],
    ["audiobooks", "Audiobooks"],
  ],
  writing: [
    ["stories", "Stories"],
    ["poems", "Writing poems"],
    ["essays", "Essays & blogging"],
    ["letters", "Letters & cards"],
    ["journaling", "Journaling"],
    ["lettering", "Handwriting & lettering"],
  ],
  creativity: [
    ["drawing", "Drawing"],
    ["painting", "Painting"],
    ["photography", "Photography"],
    ["fiber", "Knitting & sewing"],
    ["papercraft", "Paper crafts"],
    ["making", "Clay & making"],
    ["design", "Design"],
  ],
  cooking: [
    ["recipes", "New recipes"],
    ["baking", "Baking"],
    ["technique", "Kitchen skills"],
    ["meal-prep", "Meal planning & prep"],
    ["healthy", "Healthy eating"],
    ["world-food", "World cuisines"],
  ],
  outdoors: [
    ["hiking", "Hiking"],
    ["exploring", "Parks & exploring"],
    ["gardening", "Gardening & plants"],
    ["nature", "Nature & wildlife"],
    ["sky", "Sky watching"],
    ["water", "On the water"],
  ],
  social: [
    ["friends", "Friends"],
    ["family", "Family"],
    ["community", "Community & volunteering"],
    ["new-people", "Meeting new people"],
    ["kindness", "Small kindnesses"],
  ],
  languages: [
    ["vocab", "Vocabulary"],
    ["speaking", "Speaking"],
    ["lang-listening", "Listening"],
    ["lang-reading", "Reading & grammar"],
  ],
  "life-skills": [
    ["money", "Personal finance"],
    ["organizing", "Organizing"],
    ["cleaning", "Cleaning"],
    ["diy", "DIY & repairs"],
    ["career", "Career"],
    ["planning", "Planning & productivity"],
    ["safety", "Health & safety"],
  ],
};

export const INTERESTS: InterestInfo[] = CATEGORIES.flatMap((c) =>
  INTEREST_NAMES[c.id].map(([id, name]) => ({ id, name, category: c.id })),
);

export const INTEREST_BY_ID: Record<InterestId, InterestInfo> = Object.fromEntries(
  INTERESTS.map((i) => [i.id, i]),
);

export const interestsIn = (category: CategoryId) => INTERESTS.filter((i) => i.category === category);

export interface GearInfo {
  id: GearId;
  name: string;
  group: string;
}

const GEAR_GROUPS: [string, [GearId, string][]][] = [
  [
    "Fitness",
    [
      ["weights", "Dumbbells / weights"],
      ["kettlebell", "Kettlebell"],
      ["resistance-bands", "Resistance bands"],
      ["pull-up-bar", "Pull-up bar"],
      ["jump-rope", "Jump rope"],
      ["yoga-mat", "Yoga mat"],
      ["foam-roller", "Foam roller"],
      ["bike", "Bike"],
      ["ball", "Ball (soccer, basketball…)"],
    ],
  ],
  [
    "Music",
    [
      ["guitar", "Guitar"],
      ["ukulele", "Ukulele"],
      ["keyboard", "Piano / keyboard"],
      ["drum-pad", "Drum pad / sticks"],
    ],
  ],
  [
    "Art & craft",
    [
      ["paints", "Paints"],
      ["yarn", "Yarn & needles / hook"],
      ["sewing-kit", "Sewing kit"],
      ["camera", "Camera"],
    ],
  ],
  [
    "Games",
    [
      ["cards", "Deck of cards"],
      ["chess-set", "Chess set"],
      ["board-games", "Board games"],
      ["jigsaw", "Jigsaw puzzle"],
    ],
  ],
  [
    "Home & outdoors",
    [
      ["computer", "Computer"],
      ["oven", "Oven"],
      ["blender", "Blender"],
      ["garden", "Garden / plants"],
      ["binoculars", "Binoculars"],
      ["fishing-rod", "Fishing rod"],
    ],
  ],
];

export const GEAR: GearInfo[] = GEAR_GROUPS.flatMap(([group, items]) =>
  items.map(([id, name]) => ({ id, name, group })),
);

export const GEAR_GROUP_NAMES = GEAR_GROUPS.map(([g]) => g);

export const GEAR_BY_ID = Object.fromEntries(GEAR.map((g) => [g.id, g])) as Record<GearId, GearInfo>;

export const TIME_OPTIONS = [
  { value: 5, label: "5 min" },
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 hr+" },
] as const;

export const BUDGET_OPTIONS = [
  { value: 0, label: "$0" },
  { value: 1, label: "$10" },
  { value: 2, label: "$20" },
  { value: 3, label: "$50+" },
] as const;

export const ENERGY_OPTIONS = [
  { value: 1, label: "Low" },
  { value: 2, label: "Medium" },
  { value: 3, label: "High" },
] as const;

export const PLACE_OPTIONS = [
  { value: "home", label: "Home" },
  { value: "out", label: "Out" },
  { value: "work", label: "Work" },
] as const;

export const COST_LABEL = ["Free", "≤ $10", "≤ $20", "≤ $50"] as const;
export const ENERGY_LABEL = ["", "Low energy", "Medium energy", "High energy"] as const;

export const SKIP_REASONS = [
  { value: "too-tired", label: "Too tired", hint: "We'll go easier" },
  { value: "no-time", label: "Not enough time", hint: "We'll go shorter" },
  { value: "cant-here", label: "Can't do it here", hint: "We'll skip this one" },
  { value: "too-expensive", label: "Too expensive", hint: "We'll go cheaper" },
  { value: "not-feeling-it", label: "Not feeling it", hint: "We'll try something different" },
  { value: "never", label: "Never suggest this", hint: "Hidden for good (undo in Settings)" },
] as const;
