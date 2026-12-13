import type { CategoryId, GearId } from "./types";

export interface CategoryInfo {
  id: CategoryId;
  name: string;
  emoji: string;
  blurb: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: "fitness", name: "Fitness", emoji: "💪", blurb: "Strength, cardio, mobility" },
  { id: "mindfulness", name: "Mindfulness", emoji: "🧘", blurb: "Calm, focus, reflection" },
  { id: "music", name: "Music", emoji: "🎸", blurb: "Play, practice, listen" },
  { id: "learning", name: "Learning", emoji: "🧠", blurb: "Courses, concepts, curiosity" },
  { id: "reading", name: "Reading", emoji: "📚", blurb: "Books, articles, poetry" },
  { id: "writing", name: "Writing", emoji: "✍️", blurb: "Journaling, stories, drafts" },
  { id: "creativity", name: "Art & Craft", emoji: "🎨", blurb: "Drawing, painting, making" },
  { id: "cooking", name: "Cooking", emoji: "🍳", blurb: "Recipes, techniques, baking" },
  { id: "outdoors", name: "Outdoors", emoji: "🌲", blurb: "Nature, parks, fresh air" },
  { id: "social", name: "Social", emoji: "🤝", blurb: "Friends, family, community" },
  { id: "languages", name: "Languages", emoji: "🗣️", blurb: "Learning a new language" },
  { id: "life-skills", name: "Life Skills", emoji: "🛠️", blurb: "Money, home, organizing" },
];

export const CATEGORY_BY_ID = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, CategoryInfo>;

export interface GearInfo {
  id: GearId;
  name: string;
}

export const GEAR: GearInfo[] = [
  { id: "guitar", name: "Guitar" },
  { id: "keyboard", name: "Piano / keyboard" },
  { id: "weights", name: "Dumbbells / weights" },
  { id: "resistance-bands", name: "Resistance bands" },
  { id: "pull-up-bar", name: "Pull-up bar" },
  { id: "jump-rope", name: "Jump rope" },
  { id: "bike", name: "Bike" },
  { id: "paints", name: "Paints" },
  { id: "yarn", name: "Yarn & needles / hook" },
];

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
  { value: "not-feeling-it", label: "Not feeling it", hint: "We'll try another category" },
  { value: "never", label: "Never suggest this", hint: "Hidden for good (undo in Settings)" },
] as const;
