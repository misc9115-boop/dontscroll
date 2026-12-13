import { INTEREST_BY_ID } from "../catalog";
import type { Activity, CategoryId, InterestId, Place } from "../types";
import type { Row, Rows } from "./helpers";
import cooking from "./cooking";
import creativity from "./creativity";
import fitness from "./fitness";
import games from "./games";
import languages from "./languages";
import learning from "./learning";
import lifeSkills from "./life-skills";
import mindfulness from "./mindfulness";
import music from "./music";
import outdoors from "./outdoors";
import pets from "./pets";
import projects from "./projects";
import reading from "./reading";
import selfCare from "./self-care";
import social from "./social";
import writing from "./writing";

/** One file per category; each groups its rows by main interest. */
const BY_CATEGORY: Record<CategoryId, Rows> = {
  fitness,
  mindfulness,
  music,
  learning,
  games,
  reading,
  writing,
  creativity,
  cooking,
  outdoors,
  social,
  languages,
  "life-skills": lifeSkills,
  "self-care": selfCare,
  pets,
  projects,
};

const PLACE_CODES: Record<string, Place> = { h: "home", o: "out", w: "work" };

function toActivity(interest: InterestId, row: Row): Activity {
  const [id, name, minMinutes, maxMinutes, cost, energy, places, howTo, extras] = row;
  const { also, ...rest } = extras ?? {};
  const info = INTEREST_BY_ID[interest];
  if (!info) throw new Error(`Activity ${id} uses unknown interest ${interest}`);
  return {
    id,
    name,
    category: info.category,
    interests: [interest, ...(also ?? [])],
    minMinutes,
    maxMinutes,
    cost,
    energy,
    places: places.split("").map((c) => PLACE_CODES[c]),
    howTo,
    ...rest,
  };
}

export const ACTIVITIES: Activity[] = Object.values(BY_CATEGORY).flatMap((rows) =>
  Object.entries(rows).flatMap(([interest, list]) => list.map((row) => toActivity(interest, row))),
);

export const ACTIVITY_BY_ID: Record<string, Activity> = Object.fromEntries(
  ACTIVITIES.map((a) => [a.id, a]),
);
