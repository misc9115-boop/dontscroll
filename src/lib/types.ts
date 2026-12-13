export type CategoryId =
  | "fitness"
  | "mindfulness"
  | "music"
  | "learning"
  | "games"
  | "reading"
  | "writing"
  | "creativity"
  | "cooking"
  | "outdoors"
  | "social"
  | "languages"
  | "life-skills"
  | "self-care"
  | "pets"
  | "projects";

/** A specific interest inside a category, e.g. "running" or "guitar". */
export type InterestId = string;

export type GearId =
  // fitness
  | "weights"
  | "kettlebell"
  | "resistance-bands"
  | "pull-up-bar"
  | "jump-rope"
  | "yoga-mat"
  | "foam-roller"
  | "bike"
  | "ball"
  | "racket"
  | "skates"
  // music
  | "guitar"
  | "ukulele"
  | "keyboard"
  | "drum-pad"
  | "strings"
  | "wind"
  // art & craft
  | "paints"
  | "yarn"
  | "sewing-kit"
  | "camera"
  | "sewing-machine"
  | "drawing-tablet"
  // games
  | "cards"
  | "chess-set"
  | "board-games"
  | "jigsaw"
  | "puzzle-cube"
  // home & outdoors
  | "computer"
  | "oven"
  | "blender"
  | "garden"
  | "binoculars"
  | "fishing-rod"
  | "tools"
  | "grill"
  | "camping-gear"
  | "car"
  // pets
  | "dog"
  | "cat";

export type Place = "home" | "out" | "work";

/** 0 = free, 1 = up to $10, 2 = up to $20, 3 = up to $50 */
export type CostLevel = 0 | 1 | 2 | 3;

/** 1 = low, 2 = medium, 3 = high */
export type EnergyLevel = 1 | 2 | 3;

export type TimeOfDay = "morning" | "afternoon" | "evening" | "night";

export interface Activity {
  id: string;
  name: string;
  category: CategoryId;
  /** Interests this activity counts toward. The first one is its main interest. */
  interests: InterestId[];
  minMinutes: number;
  maxMinutes: number;
  cost: CostLevel;
  energy: EnergyLevel;
  places: Place[];
  howTo: string;
  gear?: GearId[];
  /** Happens outside: skipped in bad weather. */
  outdoor?: boolean;
  /** "day" = needs daylight, "dark" = needs it to be dark (e.g. stargazing). */
  light?: "day" | "dark";
  /** Not suggested between 10pm and 7am (calls, singing, visiting). */
  avoidLateNight?: boolean;
  /** Needs winter conditions (sledding, skiing). Snowfall doesn't count as bad weather for these. */
  winter?: boolean;
}

export type InterestKind = "goal" | "hobby";

export interface InterestChoice {
  id: InterestId;
  kind: InterestKind;
}

export interface Profile {
  interests: InterestChoice[];
  gear: GearId[];
  /** Activities the user said "never suggest this" to. */
  blocked: string[];
  /**
   * 2 = the gear list includes computer and oven. Older profiles didn't have
   * those, and activities that need them were shown to everyone.
   */
  gearVersion?: number;
}

export type TimeOption = 5 | 15 | 30 | 60;
export type BudgetOption = 0 | 1 | 2 | 3;

export interface CheckIn {
  minutes: TimeOption;
  budget: BudgetOption;
  energy: EnergyLevel;
  place: Place;
  /** Gear the user owns but doesn't have with them right now. */
  away?: GearId[];
}

export interface Weather {
  temperatureC: number;
  code: number;
  isDay: boolean;
  fetchedAt: number;
}

export interface Conditions {
  now: Date;
  /** null when location/weather is unavailable */
  weather: Weather | null;
}

export type SkipReason =
  | "too-tired"
  | "no-time"
  | "cant-here"
  | "too-expensive"
  | "not-feeling-it"
  | "never";

export interface SuggestionEvent {
  id: string;
  activityId: string;
  category: CategoryId;
  outcome: "accepted" | "skipped";
  skipReason: SkipReason | null;
  context: CheckIn & { timeOfDay: TimeOfDay; weatherCode: number | null };
  createdAt: string;
}

export interface Completion {
  id: string;
  activityId: string;
  category: CategoryId;
  minutes: number | null;
  note: string | null;
  completedAt: string;
}
