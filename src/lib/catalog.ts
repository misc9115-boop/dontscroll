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
  { id: "self-care", name: "Self-care & Style" },
  { id: "pets", name: "Pets & Animals" },
  { id: "projects", name: "Side Projects" },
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
    ["pilates", "Pilates"],
    ["mobility", "Stretching & mobility"],
    ["cycling", "Cycling"],
    ["swimming", "Swimming"],
    ["climbing", "Climbing"],
    ["hiit", "Cardio & HIIT"],
    ["dance", "Dance"],
    ["sports", "Ball sports"],
    ["racket-sports", "Racket sports"],
    ["martial-arts", "Martial arts & boxing"],
    ["skating", "Skating & skateboarding"],
    ["golf", "Golf & disc golf"],
  ],
  mindfulness: [
    ["meditation", "Meditation"],
    ["breathwork", "Breathwork"],
    ["reflection", "Reflection"],
    ["gratitude", "Gratitude"],
    ["unplugging", "Unplugging"],
    ["relaxation", "Relaxation"],
    ["tai-chi", "Tai chi & qigong"],
    ["mindful-nature", "Time in nature"],
  ],
  music: [
    ["guitar", "Guitar & ukulele"],
    ["piano", "Piano"],
    ["singing", "Singing"],
    ["music-theory", "Theory & ear training"],
    ["drums", "Drums & rhythm"],
    ["strings", "Violin & strings"],
    ["wind", "Wind instruments"],
    ["production", "Music production & DJing"],
    ["songwriting", "Songwriting"],
    ["listening", "Listening & discovery"],
  ],
  learning: [
    ["coding", "Coding"],
    ["science", "Science"],
    ["math", "Math"],
    ["history", "History & culture"],
    ["psychology", "Psychology"],
    ["philosophy", "Philosophy"],
    ["economics", "Economics & business"],
    ["geography", "Geography & maps"],
    ["tech", "Tech & AI"],
    ["art-history", "Art & film appreciation"],
    ["memory", "Study skills & memory"],
    ["courses", "Courses & talks"],
  ],
  games: [
    ["chess", "Chess"],
    ["games", "Board games"],
    ["card-games", "Card games"],
    ["puzzles", "Puzzles & brain teasers"],
    ["video-games", "Video games"],
    ["trivia", "Trivia & quizzes"],
    ["tabletop-rpg", "Tabletop role-playing"],
    ["cubing", "Speedcubing"],
    ["game-design", "Making games"],
  ],
  reading: [
    ["fiction", "Fiction"],
    ["sci-fi", "Sci-fi & fantasy"],
    ["mystery", "Mystery & thrillers"],
    ["nonfiction", "Nonfiction"],
    ["comics", "Comics & graphic novels"],
    ["poetry", "Poetry"],
    ["articles", "Articles & essays"],
    ["audiobooks", "Audiobooks"],
    ["book-club", "Book clubs"],
  ],
  writing: [
    ["stories", "Stories"],
    ["poems", "Writing poems"],
    ["essays", "Essays & blogging"],
    ["memoir", "Memoir & life stories"],
    ["screenwriting", "Scripts & screenwriting"],
    ["worldbuilding", "Worldbuilding"],
    ["comedy", "Comedy writing"],
    ["letters", "Letters & cards"],
    ["journaling", "Journaling"],
    ["lettering", "Handwriting & lettering"],
  ],
  creativity: [
    ["drawing", "Drawing"],
    ["painting", "Painting"],
    ["digital-art", "Digital art"],
    ["photography", "Photography"],
    ["video", "Video making"],
    ["fiber", "Knitting & crochet"],
    ["sewing", "Sewing & fashion"],
    ["papercraft", "Paper crafts"],
    ["making", "Clay & making"],
    ["woodworking", "Woodworking"],
    ["jewelry", "Jewelry & beading"],
    ["decor", "Home decor"],
    ["design", "Design"],
  ],
  cooking: [
    ["recipes", "New recipes"],
    ["baking", "Baking"],
    ["technique", "Kitchen skills"],
    ["meal-prep", "Meal planning & prep"],
    ["healthy", "Healthy eating"],
    ["plant-based", "Plant-based cooking"],
    ["world-food", "World cuisines"],
    ["grilling", "Grilling & BBQ"],
    ["coffee-tea", "Coffee & tea"],
    ["fermenting", "Fermenting & preserving"],
  ],
  outdoors: [
    ["hiking", "Hiking"],
    ["exploring", "Parks & exploring"],
    ["day-trips", "Day trips"],
    ["camping", "Camping"],
    ["gardening", "Gardening & plants"],
    ["nature", "Nature & wildlife"],
    ["sky", "Sky watching"],
    ["water", "On the water"],
    ["snow", "Snow sports"],
  ],
  social: [
    ["friends", "Friends"],
    ["family", "Family"],
    ["relationships", "Partner & dating"],
    ["hosting", "Hosting & get-togethers"],
    ["community", "Community & volunteering"],
    ["new-people", "Meeting new people"],
    ["kindness", "Small kindnesses"],
  ],
  languages: [
    ["vocab", "Vocabulary"],
    ["speaking", "Speaking"],
    ["lang-listening", "Listening"],
    ["lang-reading", "Reading & grammar"],
    ["lang-writing", "Writing"],
    ["sign-language", "Sign language"],
    ["culture", "Culture & travel prep"],
  ],
  "life-skills": [
    ["money", "Personal finance"],
    ["investing", "Investing basics"],
    ["organizing", "Organizing"],
    ["cleaning", "Cleaning"],
    ["diy", "DIY & repairs"],
    ["car", "Car care"],
    ["career", "Career"],
    ["public-speaking", "Public speaking"],
    ["tech-skills", "Computer skills"],
    ["planning", "Planning & productivity"],
    ["safety", "Health & safety"],
  ],
  "self-care": [
    ["skincare", "Skincare"],
    ["grooming", "Hair & grooming"],
    ["style", "Style & clothes"],
    ["sleep", "Better sleep"],
    ["posture", "Posture & body care"],
  ],
  pets: [
    ["dog", "Dog"],
    ["cat", "Cat"],
    ["animals", "Animals & wildlife"],
  ],
  projects: [
    ["side-hustle", "Side hustle"],
    ["selling", "Selling & reselling"],
    ["content", "Content creation"],
    ["building", "Building a project"],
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
      ["racket", "Racket (tennis, pickleball…)"],
      ["skates", "Skates / skateboard"],
    ],
  ],
  [
    "Music",
    [
      ["guitar", "Guitar"],
      ["ukulele", "Ukulele"],
      ["keyboard", "Piano / keyboard"],
      ["drum-pad", "Drum pad / sticks"],
      ["strings", "Violin / cello"],
      ["wind", "Wind instrument"],
    ],
  ],
  [
    "Art & craft",
    [
      ["paints", "Paints"],
      ["yarn", "Yarn & needles / hook"],
      ["sewing-kit", "Sewing kit"],
      ["camera", "Camera"],
      ["sewing-machine", "Sewing machine"],
      ["drawing-tablet", "Drawing tablet"],
    ],
  ],
  [
    "Games",
    [
      ["cards", "Deck of cards"],
      ["chess-set", "Chess set"],
      ["board-games", "Board games"],
      ["jigsaw", "Jigsaw puzzle"],
      ["puzzle-cube", "Puzzle cube"],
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
      ["tools", "Basic tools"],
      ["grill", "Grill"],
      ["camping-gear", "Tent & camping gear"],
      ["car", "Car"],
    ],
  ],
  [
    "Pets",
    [
      ["dog", "Dog"],
      ["cat", "Cat"],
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
