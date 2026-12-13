import { INTEREST_BY_ID } from "./catalog";
import type { Activity, CostLevel, EnergyLevel, InterestId, Place } from "./types";

type Extras = Pick<Activity, "gear" | "outdoor" | "light" | "avoidLateNight"> & {
  /** Other interests this activity also counts toward. */
  also?: InterestId[];
};
/** [id, name, minMinutes, maxMinutes, cost, energy, places (h=home o=out w=work), howTo, extras?] */
type Row = [string, string, number, number, CostLevel, EnergyLevel, string, string, Extras?];

const PLACE_CODES: Record<string, Place> = { h: "home", o: "out", w: "work" };

const OUT: Extras = { outdoor: true };
const OUT_DAY: Extras = { outdoor: true, light: "day" };
const DAY: Extras = { light: "day" };
const NOT_LATE: Extras = { avoidLateNight: true };
const with_ = (...parts: Extras[]): Extras => Object.assign({}, ...parts);

/** Activities grouped by their main interest. */
const ROWS: Record<InterestId, Row[]> = {
  // ───────────── Fitness ─────────────
  running: [
    ["easy-run", "Easy run", 20, 45, 0, 3, "ho", "Run at a pace where you could hold a conversation. Walking breaks are allowed.", OUT],
    ["run-intervals", "Run intervals", 20, 30, 0, 3, "o", "Warm up 5 minutes, then 1 minute hard / 2 minutes easy, six times. Cool down.", OUT],
    ["run-walk", "Run/walk session", 20, 30, 0, 2, "ho", "Alternate 1 minute running with 2 minutes walking. Good for building up.", OUT],
    ["running-drills", "Running form drills", 10, 15, 0, 3, "ho", "High knees, butt kicks, A-skips, then four 20-second strides.", OUT],
    ["5k-time-trial", "5K time trial", 30, 45, 0, 3, "o", "Run 5K as evenly as you can and write down your time to beat next month.", OUT],
  ],
  walking: [
    ["brisk-walk", "Brisk walk", 15, 45, 0, 2, "how", "Walk fast enough that talking is slightly hard. Phone stays in your pocket.", OUT],
    ["lunch-walk", "Lunch-break walk", 15, 30, 0, 1, "w", "Leave the building and walk a loop before you eat.", OUT],
    ["hill-walk", "Hill walk", 30, 60, 0, 2, "o", "Find the steepest street or hill nearby and walk it a few times.", OUT_DAY],
    ["walk-and-talk", "Walk-and-talk call", 20, 45, 0, 1, "ho", "Call a friend or family member and walk the whole time you talk.", with_(OUT, NOT_LATE, { also: ["friends", "family"] })],
  ],
  strength: [
    ["dumbbell-session", "Dumbbell strength session", 20, 60, 0, 3, "h", "Goblet squats, rows, presses, deadlifts. 3 sets of 8–12 each.", { gear: ["weights"] }],
    ["band-workout", "Resistance band workout", 15, 40, 0, 2, "h", "Band rows, pull-aparts, squats, and presses. 3 sets of 15.", { gear: ["resistance-bands"] }],
    ["carries-lunges", "Carries & lunges", 15, 20, 0, 3, "h", "Hold heavy weights and walk 30 steps, then 10 lunges each leg. Four rounds.", { gear: ["weights"] }],
    ["lift-form", "Learn one lift properly", 15, 20, 0, 2, "h", "Watch a form guide for the squat or deadlift and practice with a light weight.", { gear: ["weights"] }],
    ["gym-pass", "Gym day-pass workout", 45, 90, 2, 3, "o", "Get a day pass and try a machine or class you've never used.", DAY],
    ["kettlebell-swings", "Kettlebell swings", 10, 15, 0, 3, "h", "Hinge at the hips and snap them forward. 10 sets of 10 with rest between.", { gear: ["kettlebell"] }],
    ["kettlebell-flow", "Kettlebell full-body", 20, 40, 0, 3, "h", "Goblet squats, swings, rows, and presses. 3 rounds of 10 each.", { gear: ["kettlebell"] }],
  ],
  calisthenics: [
    ["pushup-ladder", "Push-up ladder", 5, 10, 0, 3, "h", "Do 1 push-up, rest a breath, then 2, then 3… up to 10 or until your form breaks. Knees down is fine."],
    ["bodyweight-circuit", "Bodyweight circuit", 15, 30, 0, 3, "h", "Squats, lunges, push-ups, plank. 40 seconds on, 20 seconds off, 3 rounds."],
    ["plank-challenge", "Core: plank challenge", 5, 10, 0, 2, "h", "Front plank, side planks, hollow hold. 3 rounds of 30 seconds each."],
    ["pullup-practice", "Pull-up practice", 5, 10, 0, 3, "h", "Five sets of as many clean reps as you can. Slow negatives if you can't do one yet.", { gear: ["pull-up-bar"], also: ["climbing"] }],
    ["handstand-practice", "Handstand practice", 10, 15, 0, 3, "h", "Wall-facing handstand holds: 5 attempts of up to 30 seconds. Shoulders stacked."],
    ["calisthenics-session", "Full bodyweight session", 30, 50, 0, 3, "h", "Push-ups, squats, lunges, glute bridges, and planks. Five rounds with 90 seconds of rest between rounds."],
  ],
  yoga: [
    ["yoga-flow", "Beginner yoga flow", 15, 45, 0, 2, "h", "Sun salutations, warrior I & II, downward dog, finish with child's pose."],
    ["restorative-yoga", "Restorative yoga", 15, 45, 0, 1, "h", "Long, supported holds: legs up the wall, supine twist, reclined butterfly.", { also: ["relaxation"] }],
    ["morning-yoga", "Five-pose wake-up", 10, 10, 0, 2, "h", "Cat-cow, downward dog, low lunge both sides, forward fold. Slow breaths."],
    ["balance-poses", "Balance poses", 10, 10, 0, 1, "hw", "Tree, warrior III, and eagle. Hold each 30 seconds per side, eyes on one spot."],
    ["yoga-class", "Drop-in yoga class", 60, 75, 2, 2, "o", "Find a beginner-friendly drop-in class nearby."],
    ["mat-pilates", "Mat Pilates", 15, 45, 0, 2, "h", "The hundred, roll-ups, single-leg stretches, and side kicks. Slow and controlled.", { gear: ["yoga-mat"] }],
  ],
  mobility: [
    ["full-stretch", "Full-body stretch", 10, 15, 0, 1, "hw", "Hold each stretch 30 seconds: hamstrings, hips, chest, shoulders, neck."],
    ["desk-mobility", "Desk mobility break", 5, 5, 0, 1, "hw", "Neck rolls, shoulder circles, standing hip-flexor stretch, wrist stretches."],
    ["hip-mobility", "Hip mobility routine", 10, 15, 0, 1, "h", "90/90 switches, pigeon pose, deep squat hold. Move slowly."],
    ["bedtime-stretch", "Bedtime stretch", 10, 10, 0, 1, "h", "Gentle forward fold, figure-four, and a lying twist. Lights low."],
    ["joint-prep", "Ankle & wrist care", 5, 10, 0, 1, "hw", "Ankle circles, calf raises, wrist circles, and finger stretches. Two rounds."],
    ["foam-roll", "Foam roll", 10, 15, 0, 1, "h", "Calves, quads, upper back, and glutes. Slow passes, pause on tight spots.", { gear: ["foam-roller"] }],
    ["long-stretch", "Long stretch session", 30, 45, 0, 1, "h", "Five minutes each on hips, hamstrings, spine, shoulders, ankles, and neck. Breathe slowly through every hold."],
  ],
  cycling: [
    ["bike-ride", "Bike ride", 20, 90, 0, 2, "ho", "Ride a loop you haven't done before. Helmet on.", { gear: ["bike"], outdoor: true }],
    ["bike-errand", "Bike to an errand", 15, 45, 0, 2, "ho", "Next errand within a few miles: go by bike instead.", { gear: ["bike"], outdoor: true }],
    ["bike-new-route", "Bike a new route", 30, 90, 0, 2, "o", "Plan a route to somewhere you've never ridden and go.", { gear: ["bike"], outdoor: true, light: "day" }],
    ["fix-flat", "Learn to fix a flat", 20, 30, 0, 1, "h", "Take your wheel off, remove the tube, patch or swap it, and put it back.", { gear: ["bike"], also: ["diy"] }],
    ["bike-share", "Bike-share ride", 20, 45, 1, 2, "o", "Grab a shared bike and ride somewhere you'd usually drive or bus.", OUT],
  ],
  swimming: [
    ["swim-laps", "Swim laps", 30, 60, 1, 3, "o", "At a public pool: alternate one easy length with one faster length.", DAY],
    ["swim-drills", "Swim technique drills", 30, 45, 1, 2, "o", "Kick sets with a board, then catch-up drill and side breathing.", DAY],
    ["open-water-swim", "Lake or beach swim", 30, 60, 0, 3, "o", "Swim parallel to the shore where there's a lifeguard. Never alone.", with_(OUT_DAY, { also: ["water"] })],
    ["water-aerobics", "Water aerobics class", 45, 60, 2, 2, "o", "Low-impact and fun. Many public pools run drop-in sessions.", DAY],
  ],
  climbing: [
    ["bouldering", "Bouldering session", 60, 120, 3, 3, "o", "Rent shoes at a climbing gym and work the beginner problems."],
    ["dead-hangs", "Dead hangs", 5, 10, 0, 2, "h", "Hang from a bar for 20–40 seconds, five times. Builds grip for climbing.", { gear: ["pull-up-bar"] }],
    ["climb-technique", "Study climbing technique", 15, 20, 0, 1, "how", "Watch a video on footwork or flagging and note three things to try."],
    ["top-rope-intro", "Intro to top-rope class", 90, 120, 3, 2, "o", "Book a beginner class at a climbing gym. They teach you to belay."],
  ],
  hiit: [
    ["jump-rope", "Jump rope intervals", 10, 15, 0, 3, "ho", "30 seconds jumping, 30 seconds rest. Aim for 10 rounds.", { gear: ["jump-rope"] }],
    ["stair-climbs", "Stair climbs", 10, 15, 0, 3, "how", "Find a staircase and do 10 climbs up, walking back down."],
    ["tabata", "Tabata", 5, 10, 0, 3, "h", "20 seconds all-out, 10 seconds rest, 8 rounds: burpees, mountain climbers, squats."],
    ["shadowboxing", "Shadowboxing rounds", 10, 15, 0, 3, "h", "Three 3-minute rounds of jab-cross-hook combos with light footwork."],
    ["cardio-video", "Follow a full cardio workout", 30, 45, 0, 3, "h", "Pick a free 30–45 minute cardio workout video and do the whole thing. Modify moves as needed."],
  ],

  dance: [
    ["dance-workout", "Dance workout", 15, 45, 0, 3, "h", "Put on a playlist you love and keep moving until it ends.", NOT_LATE],
    ["dance-break", "Two-song dance break", 5, 10, 0, 2, "hw", "Two songs, full volume if you can, move however you want."],
    ["learn-choreo", "Learn a short routine", 20, 60, 0, 3, "h", "Pick a beginner dance tutorial and learn the first 8-count section until it's smooth.", NOT_LATE],
    ["partner-basic", "Learn a partner-dance basic", 15, 20, 0, 2, "h", "Salsa, swing, or two-step: learn the basic step solo, counting out loud."],
    ["dance-class", "Drop-in dance class", 60, 90, 2, 3, "o", "Find a beginner drop-in class: hip-hop, salsa, contemporary, anything."],
    ["social-dance", "Go to a social dance night", 60, 180, 1, 2, "o", "Many swing and salsa nights start with a free beginner lesson."],
  ],
  sports: [
    ["shoot-hoops", "Shoot hoops", 20, 45, 0, 2, "o", "Find a court. 10 shots from five spots, then free throws until you make five in a row.", with_(OUT_DAY, { gear: ["ball"] })],
    ["keepy-uppy", "Ball juggling", 10, 15, 0, 2, "ho", "Keep a ball off the ground with your feet. Beat your record.", with_(OUT, { gear: ["ball"] })],
    ["wall-passes", "Wall passes", 15, 20, 0, 2, "o", "Kick or throw against a wall, alternating left and right, 50 each.", with_(OUT, { gear: ["ball"] })],
    ["pickup-game", "Join a pickup game", 45, 90, 0, 3, "o", "Head to a park or court where people play and ask to join.", OUT_DAY],
    ["ball-skills", "Learn one ball skill", 15, 20, 0, 2, "ho", "A crossover dribble, a step-over, or a spiral throw. Watch a tutorial, then drill it.", with_(OUT, { gear: ["ball"] })],
    ["rec-league", "Look up a rec league", 15, 15, 0, 1, "how", "Find a beginner-friendly local league or drop-in and sign up for the next session."],
  ],

  // ───────────── Mindfulness ─────────────
  meditation: [
    ["guided-meditation", "Guided meditation", 10, 20, 0, 1, "how", "Sit comfortably, close your eyes, and follow a guided track, or count breaths to 10 and restart."],
    ["body-scan", "Body scan", 10, 15, 0, 1, "hw", "Slowly move attention from your toes to the top of your head, noticing without judging."],
    ["loving-kindness", "Loving-kindness meditation", 10, 10, 0, 1, "how", "Silently wish well to yourself, someone you love, a stranger, and someone difficult."],
    ["mindful-walk", "Walking meditation", 15, 30, 0, 1, "ho", "Walk slowly. Notice five things you see, four you hear, three you feel.", OUT],
    ["focus-meditation", "One-point focus", 10, 10, 0, 1, "h", "Rest your eyes on a single object, like a candle flame or a plant, for ten minutes."],
    ["long-sit", "Long meditation sit", 30, 45, 0, 1, "h", "Set a timer for 30 minutes. Follow your breath and come back each time you drift. Longer than usual is the point."],
  ],
  breathwork: [
    ["box-breathing", "Box breathing", 5, 5, 0, 1, "how", "Breathe in 4, hold 4, out 4, hold 4. Repeat for five minutes."],
    ["478-breathing", "4-7-8 breathing", 5, 5, 0, 1, "how", "In through the nose for 4, hold for 7, out through the mouth for 8. Four cycles, twice."],
    ["breath-counting", "Breath counting", 10, 10, 0, 1, "hw", "Count each exhale from 1 to 10, then start over. If you lose count, start at 1."],
    ["cold-finish", "Cold-shower finish", 5, 5, 0, 2, "h", "End your shower with 30–60 seconds of cold water. Breathe slowly through it."],
  ],
  reflection: [
    ["journal-checkin", "Journal check-in", 10, 20, 0, 1, "hw", "Answer: How do I feel? What do I need? What's one thing I'll do about it?", { also: ["journaling"] }],
    ["weekly-reflection", "Weekly reflection", 20, 45, 0, 1, "h", "What went well this week? What didn't? What will you change next week?"],
    ["brain-dump", "Brain dump", 10, 10, 0, 1, "hw", "Write every open loop in your head on paper. Circle the one that matters most.", { also: ["planning"] }],
    ["future-letter", "Letter to future you", 15, 20, 0, 1, "h", "Write to yourself one year from now. Seal it and set a reminder."],
    ["values-check", "Values check-in", 15, 15, 0, 1, "how", "List your top five values. For each, write one way you lived it this week, or didn't."],
    ["life-checkin", "Life check-in", 30, 60, 0, 1, "h", "Rate how things are going in work, health, people, money, and fun from 1 to 10. Pick the lowest and write one change you'll make."],
  ],
  gratitude: [
    ["gratitude-three", "Three good things", 5, 5, 0, 1, "how", "Write down three things that went well today and why."],
    ["gratitude-walk", "Gratitude walk", 15, 20, 0, 1, "ho", "Walk and name one thing you're grateful for at every corner.", OUT],
    ["savor-moment", "Savor a small moment", 5, 5, 0, 1, "how", "Make a drink or step outside and give it your full attention for five minutes."],
    ["appreciation-text", "Send an appreciation message", 5, 5, 0, 1, "how", "Tell someone one specific thing you appreciate about them.", { also: ["kindness"] }],
  ],
  unplugging: [
    ["tea-ritual", "Phone-free tea ritual", 15, 15, 0, 1, "h", "Make tea or coffee slowly and drink it with no screen in sight."],
    ["five-senses", "Sit outside: five senses", 10, 10, 0, 1, "how", "Sit somewhere outside and name what each of your senses is picking up.", OUT],
    ["phone-away-hour", "Phone in another room", 60, 60, 0, 1, "h", "Put your phone in another room for an hour and do anything else."],
    ["do-nothing", "Do nothing for 10 minutes", 10, 10, 0, 1, "how", "Sit or lie down. No phone, no book, no music. Let your mind wander."],
    ["tech-free-evening", "Plan a tech-free evening", 10, 10, 0, 1, "how", "Pick a night this week, decide what you'll do instead, and tell someone."],
  ],
  relaxation: [
    ["muscle-relax", "Progressive muscle relaxation", 10, 15, 0, 1, "h", "Tense each muscle group for 5 seconds, then release, from feet to face."],
    ["warm-bath", "Screen-free bath", 20, 30, 0, 1, "h", "Warm water, low light, no phone. A book is allowed."],
    ["calm-music", "Lie down with calm music", 15, 15, 0, 1, "h", "Pick one slow album side or playlist and just listen, eyes closed."],
    ["neck-massage", "Neck & shoulder self-massage", 5, 10, 0, 1, "hw", "Knead the tops of your shoulders, then slow circles at the base of your skull."],
    ["slow-reset", "Slow reset hour", 45, 60, 0, 1, "h", "Phone in another room. Shower or bath, tea, soft music, and something slow to read."],
  ],

  // ───────────── Music ─────────────
  guitar: [
    ["guitar-chords", "Practice chord changes", 10, 20, 0, 1, "h", "Pick two chords that trip you up and switch between them for 1 minute at a time.", { gear: ["guitar"], avoidLateNight: true }],
    ["guitar-song", "Learn a new song on guitar", 30, 60, 0, 1, "h", "Choose a song you love. Learn the verse chords first, then the chorus.", { gear: ["guitar"], avoidLateNight: true }],
    ["guitar-scales", "Guitar scale drills", 10, 15, 0, 1, "h", "Pentatonic or major scale with a metronome. Speed up 5 bpm once it's clean.", { gear: ["guitar"] }],
    ["strumming", "Strumming patterns", 10, 15, 0, 1, "h", "Learn two new strumming patterns and play each over a simple progression.", { gear: ["guitar"], avoidLateNight: true }],
    ["fingerpicking", "Fingerpicking pattern", 15, 20, 0, 1, "h", "Learn a Travis-style pattern slowly over one chord, then two.", { gear: ["guitar"] }],
    ["guitar-playalong", "Play along with a recording", 20, 45, 0, 1, "h", "Put on a song you know and play along start to finish without stopping.", { gear: ["guitar"], avoidLateNight: true }],
    ["ukulele-chords", "Ukulele: four chords", 10, 15, 0, 1, "h", "C, G, Am, F. Switch between them slowly, then play any song that uses all four.", { gear: ["ukulele"] }],
    ["ukulele-song", "Learn a song on ukulele", 20, 45, 0, 1, "h", "Pick an easy song and learn it start to finish.", with_(NOT_LATE, { gear: ["ukulele"] })],
  ],
  piano: [
    ["piano-scales", "Piano scales & arpeggios", 10, 15, 0, 1, "h", "Two scales, hands together, slow and even, with a metronome.", { gear: ["keyboard"] }],
    ["piano-piece", "Work on a piano piece", 20, 45, 0, 1, "h", "Loop the hardest 4 bars slowly before playing the whole piece.", { gear: ["keyboard"], avoidLateNight: true }],
    ["sight-reading", "Sight-reading practice", 15, 20, 0, 1, "h", "Play through simple pieces you've never seen. Don't stop for mistakes.", { gear: ["keyboard"] }],
    ["inversions", "Learn chord inversions", 15, 15, 0, 1, "h", "Play C, F, and G in all three inversions, then move between them smoothly.", { gear: ["keyboard"] }],
    ["piano-by-ear", "Play a tune by ear", 20, 45, 0, 1, "h", "Pick a simple melody you know, like a birthday song, and find it on the keys.", { gear: ["keyboard"], also: ["music-theory"] }],
    ["piano-improv", "Improvise over a bass pattern", 15, 15, 0, 1, "h", "Loop a simple left-hand pattern and make up a right-hand melody over it.", { gear: ["keyboard"], also: ["songwriting"] }],
  ],
  singing: [
    ["vocal-warmups", "Vocal warm-ups & a song", 10, 20, 0, 2, "h", "Lip trills, sirens, scales on 'ah', then sing one song all the way through.", NOT_LATE],
    ["harmony", "Learn a harmony part", 20, 45, 0, 1, "h", "Pick a song with clear harmonies and learn the second voice by ear.", NOT_LATE],
    ["record-voice", "Record yourself & listen back", 15, 20, 0, 1, "h", "Record one song, listen once, and note one thing to fix next time.", NOT_LATE],
    ["breath-support", "Breath support exercises", 10, 10, 0, 1, "h", "Hiss out slowly for as long as you can, then sustain notes on one breath."],
    ["karaoke", "Karaoke night", 60, 120, 2, 2, "o", "Get a few people together and pick a song slightly outside your comfort zone."],
    ["learn-song-sing", "Learn a whole song to sing", 30, 45, 0, 1, "h", "Pick a song in your range. Learn it verse by verse until you can sing it without the lyrics.", NOT_LATE],
  ],
  "music-theory": [
    ["ear-training", "Ear training drills", 10, 15, 0, 1, "how", "Practice naming intervals or chords on a free ear-training site."],
    ["music-theory", "Music theory lesson", 15, 45, 0, 1, "how", "Learn one concept, like intervals, keys, or chord building, and write a short summary."],
    ["rhythm-practice", "Rhythm practice", 5, 10, 0, 1, "hw", "Tap or clap along to a metronome: quarters, eighths, triplets, then mix them."],
    ["transcribe", "Transcribe a song by ear", 20, 60, 0, 1, "h", "Work out the melody or bass line of a song you know, one phrase at a time."],
    ["analyze-song", "Analyze a song's chords", 15, 20, 0, 1, "how", "Look up the chords to a favorite song and figure out why the chorus feels the way it does."],
    ["theory-chapter", "Work through a theory chapter", 30, 60, 0, 1, "how", "Pick a free online theory course and complete one full chapter, including the exercises."],
  ],
  drums: [
    ["pad-rudiments", "Drum rudiments", 10, 15, 0, 1, "h", "Single strokes, doubles, and paradiddles on the pad with a metronome. Speed up 5 bpm when clean.", { gear: ["drum-pad"] }],
    ["drum-playalong", "Drum along to a song", 15, 45, 0, 2, "h", "Pick a song with a simple beat and keep time on the pad all the way through.", with_(NOT_LATE, { gear: ["drum-pad"] })],
    ["body-percussion", "Body percussion", 5, 10, 0, 2, "hw", "Clap, snap, and stomp a four-beat pattern. Add one sound each round."],
    ["drum-circle", "Find a drum circle", 60, 120, 0, 2, "o", "Many parks and community centers host free drum circles. Just show up.", NOT_LATE],
    ["groove-listening", "Listen for the drums", 15, 20, 0, 1, "how", "Play three songs and only follow the drums. Count along and tap the kick and snare."],
    ["drum-practice-hour", "Full drum practice", 30, 60, 0, 2, "h", "Warm up with rudiments, work on one groove slowly, then play along with three songs.", with_(NOT_LATE, { gear: ["drum-pad"] })],
  ],
  songwriting: [
    ["write-melody", "Write a short melody", 20, 40, 0, 1, "h", "Hum or play an 8-bar melody and record it in your voice memos."],
    ["write-lyrics", "Write a verse of lyrics", 15, 45, 0, 1, "how", "Pick a feeling from today and write four lines about it. Rhymes optional."],
    ["chord-loop", "Write a chord progression", 20, 20, 0, 1, "h", "Pick four chords, loop them, and hum over the top until something sticks."],
    ["make-beat", "Make a beat", 30, 60, 0, 1, "h", "Open a free browser music maker and build a 4-bar drum loop with a bass line.", { gear: ["computer"] }],
  ],
  listening: [
    ["album-listen", "Listen to a full album", 30, 60, 0, 1, "how", "Start to finish, nothing else going on. Note your favorite moment."],
    ["new-genre", "Explore a new genre", 20, 30, 0, 1, "how", "Pick a genre you know nothing about and listen to its three most famous tracks."],
    ["album-story", "Read the story behind an album", 15, 20, 0, 1, "how", "Read how a favorite album was made, then listen to one track with fresh ears."],
    ["playlist-friend", "Make a playlist for a friend", 20, 20, 0, 1, "how", "Ten songs you think they'd love. Send it with one line about why.", { also: ["friends"] }],
    ["live-music", "Catch live music", 60, 180, 2, 2, "o", "Find a local show, open mic, or busker and actually listen."],
  ],

  // ───────────── Learning ─────────────
  coding: [
    ["coding-challenge", "Solve a coding challenge", 20, 45, 0, 1, "hw", "Pick an easy problem on a practice site and solve it without looking up the answer.", { gear: ["computer"] }],
    ["tiny-webpage", "Build a tiny web page", 30, 60, 0, 1, "hw", "Make a one-page site about something you like, using just HTML and CSS.", { gear: ["computer"] }],
    ["code-concept", "Learn one programming concept", 20, 45, 0, 1, "hw", "Recursion, loops, APIs: pick one, read a beginner guide, and write a small example.", { gear: ["computer"] }],
    ["read-code", "Read someone else's code", 20, 20, 0, 1, "hw", "Open a small open-source project and figure out what one file does.", { gear: ["computer"] }],
    ["typing-practice", "Typing practice", 10, 10, 0, 1, "hw", "10 minutes of touch-typing drills. Accuracy first, speed second.", { gear: ["computer"] }],
  ],
  science: [
    ["new-concept", "Learn one science or math idea", 15, 30, 0, 1, "how", "Pick one concept, watch a short explainer, then try a practice problem."],
    ["home-experiment", "Do a kitchen science experiment", 20, 45, 0, 1, "h", "Grow crystals, test what dissolves fastest, or make a simple circuit."],
    ["mental-math", "Mental math drills", 10, 10, 0, 1, "how", "Practice multiplying two-digit numbers in your head. Time yourself."],
    ["explainer-summary", "Watch an explainer & summarize it", 15, 15, 0, 1, "how", "Watch one short science explainer and write a three-sentence summary."],
  ],
  history: [
    ["documentary", "Watch a documentary", 45, 90, 0, 1, "h", "Pick a documentary and write down three things you didn't know."],
    ["wiki-dive", "Wikipedia deep dive", 15, 45, 0, 1, "how", "Start from a random article, follow links, write a three-line summary at the end."],
    ["museum", "Visit a museum", 60, 180, 2, 2, "o", "Pick one wing and look closely at fewer things instead of rushing.", DAY],
    ["local-history", "Learn where you live", 20, 45, 0, 1, "how", "Look up how your town or street got its name and one thing that happened there."],
    ["on-this-day", "On this day in history", 15, 15, 0, 1, "how", "Look up what happened on today's date and read about one event properly."],
  ],
  memory: [
    ["memory-palace", "Build a memory palace", 15, 20, 0, 1, "how", "Memorize a list, like countries or elements, by placing items around a room you know."],
    ["flashcards", "Review flashcards", 10, 15, 0, 1, "how", "Clear your due cards in a spaced-repetition deck, or make 10 new ones.", { also: ["vocab"] }],
    ["teach-back", "Explain it like I'm five", 15, 15, 0, 1, "how", "Write a simple explanation of something you learned recently. Gaps show you what to relearn."],
    ["memorize-poem", "Memorize a short poem", 15, 20, 0, 1, "how", "Learn a short poem two lines at a time until you can say it without looking.", { also: ["poetry"] }],
    ["study-session", "Focused study session", 45, 60, 0, 1, "hw", "Two 25-minute blocks on something you're learning, with a short break between. End by writing down everything you remember."],
  ],
  courses: [
    ["course-lesson", "One online course lesson", 20, 60, 0, 1, "hw", "Do one lesson of a free course on something you've been curious about."],
    ["talk-notes", "Watch a talk and take notes", 15, 20, 0, 1, "how", "Watch one talk and pause to note the main idea in a sentence."],
    ["podcast-notes", "Educational podcast + notes", 20, 45, 0, 1, "how", "Listen to one episode and jot down the best idea from it."],
    ["local-workshop", "Take a local class or workshop", 60, 180, 3, 2, "o", "Find a one-off class nearby: woodworking, photography, improv, anything new."],
    ["free-lecture", "Go to a free lecture", 60, 90, 0, 1, "o", "Libraries, colleges, and bookstores often host free talks. Find one this week."],
  ],

  // ───────────── Games & Puzzles ─────────────
  chess: [
    ["chess-puzzles", "Chess tactics puzzles", 10, 20, 0, 1, "how", "Solve 10 tactics puzzles. Look for checks, captures, and threats first."],
    ["rapid-game", "Play a rapid game", 15, 45, 0, 1, "how", "Play one 10-minute game and review your biggest mistake afterward."],
    ["chess-opening", "Study one opening", 20, 20, 0, 1, "how", "Learn the first five moves of one opening and why each move is played."],
    ["classic-game", "Replay a classic game", 20, 45, 0, 1, "how", "Play through a famous game move by move and guess the next move before you look."],
    ["chess-otb", "Play chess on a real board", 30, 90, 0, 1, "h", "Set up the board with someone, play slowly, and talk through one move each of you regret afterward.", with_(NOT_LATE, { gear: ["chess-set"] })],
    ["chess-endgame", "Learn one endgame", 15, 20, 0, 1, "how", "King and rook against king: learn the box method and checkmate a computer in under 20 moves."],
  ],
  games: [
    ["board-game", "Play a board game", 30, 90, 0, 1, "h", "Grab whoever's around and play a game. No screens.", { gear: ["board-games"] }],
    ["solo-board-game", "Play a board game solo", 30, 90, 0, 1, "h", "Many games have a solo mode. Look up the rules for one you own and play a round.", { gear: ["board-games"] }],
    ["teach-game", "Teach someone a game", 30, 90, 0, 1, "h", "Pick a game you know well and teach it to someone who's never played.", with_(NOT_LATE, { gear: ["board-games"], also: ["friends"] })],
    ["board-game-cafe", "Go to a board game café", 60, 180, 1, 2, "o", "Pay the table fee, ask staff to recommend something new, and play.", NOT_LATE],
    ["paper-games", "Pen-and-paper game", 10, 20, 0, 1, "hw", "Dots and boxes, battleships, or categories. All you need is paper and one other person."],
    ["game-night-invite", "Invite people to a game night", 10, 10, 0, 1, "how", "Text three people and set a date this week."],
  ],
  "card-games": [
    ["learn-card-game", "Learn a new card game", 20, 45, 0, 1, "h", "Look up the rules to a classic card game and teach it to someone.", { gear: ["cards"] }],
    ["solitaire", "Play solitaire with real cards", 10, 30, 0, 1, "h", "Deal out a game of solitaire. Try a variant you don't know, like Golf or Spider.", { gear: ["cards"] }],
    ["card-trick", "Learn a card trick", 15, 20, 0, 1, "h", "Learn one simple trick from a tutorial and practice it until you can do it without looking.", { gear: ["cards"] }],
    ["two-player-cards", "Two-player card game", 15, 45, 0, 1, "h", "Gin rummy, cribbage, or speed. Play best of three.", { gear: ["cards"] }],
    ["card-shuffle", "Learn the riffle shuffle", 10, 10, 0, 1, "hw", "Practice the riffle and bridge until the cards stop spraying everywhere.", { gear: ["cards"] }],
    ["card-strategy", "Study card game strategy", 15, 20, 0, 1, "how", "Pick a card game you play and read one strategy guide. Try it next game."],
    ["card-game-night", "Card game session", 45, 90, 0, 1, "h", "Get a few people together and play a few rounds of a classic card game.", with_(NOT_LATE, { gear: ["cards"], also: ["friends"] })],
  ],
  puzzles: [
    ["jigsaw", "Work on a jigsaw puzzle", 20, 90, 0, 1, "h", "Edges first, then sort by color. Put on music, not a show.", { gear: ["jigsaw"] }],
    ["crossword", "Do a crossword", 10, 30, 0, 1, "how", "A daily crossword with a pen. Monday-level puzzles are the easiest."],
    ["sudoku", "Solve a sudoku", 10, 20, 0, 1, "how", "Pick one level harder than you usually do. No guessing."],
    ["logic-grid", "Solve a logic puzzle", 15, 45, 0, 1, "how", "A logic-grid or nonogram puzzle. Work it out on paper."],
    ["riddles", "Solve five riddles", 5, 10, 0, 1, "how", "Find a list of classic riddles and give each one a real try before checking."],
    ["make-puzzle", "Make a puzzle for someone", 20, 45, 0, 1, "hw", "Write a small crossword, word search, or riddle hunt for a friend.", { also: ["friends"] }],
  ],
  "video-games": [
    ["strategy-game", "Play a strategy or puzzle game", 30, 90, 0, 1, "h", "Pick a game that makes you think, like a puzzle or strategy game, and play one focused session."],
    ["coop-game", "Play a co-op game with someone", 30, 90, 0, 1, "h", "Play together, on the same couch or online. Voice chat on.", with_(NOT_LATE, { also: ["friends"] })],
    ["indie-game", "Try a well-reviewed indie game", 30, 90, 2, 1, "h", "Pick a short, highly rated indie game and play the first hour."],
    ["beat-level", "Beat the level you're stuck on", 20, 60, 0, 2, "h", "Watch how someone else does it if you need to, then do it yourself."],
    ["rhythm-game", "Play a rhythm or dance game", 15, 45, 0, 2, "h", "Rhythm games are good for timing and reflexes. Go one difficulty up."],
  ],

  // ───────────── Reading ─────────────
  fiction: [
    ["read-20-pages", "Read 20 pages", 20, 45, 0, 1, "how", "Pick up your current book and read 20 pages, no phone nearby.", { also: ["nonfiction"] }],
    ["read-10-min", "Read for 10 minutes", 10, 10, 0, 1, "how", "Set a 10-minute timer and read.", { also: ["nonfiction"] }],
    ["finish-chapter", "Finish a chapter", 30, 60, 0, 1, "how", "Read to the end of your chapter, then the next one if you're hooked.", { also: ["nonfiction"] }],
    ["short-story", "Read a short story", 20, 45, 0, 1, "how", "Read one complete short story in a single sitting."],
    ["start-classic", "Start a classic", 30, 60, 0, 1, "h", "Open a classic you've always meant to read and get through the first chapter."],
    ["reread-favorite", "Re-read an old favorite", 30, 60, 0, 1, "h", "Pick up a book you loved years ago and see how it reads now."],
    ["park-reading", "Read in a park", 30, 60, 0, 1, "o", "Take your book outside and find a bench or a patch of grass.", with_(OUT_DAY, { also: ["nonfiction"] })],
    ["bookstore", "Browse a bookstore", 30, 60, 2, 1, "o", "Wander a bookstore and pick one book based on its first page.", with_(DAY, { also: ["nonfiction"] })],
    ["library-browse", "Browse the library", 30, 90, 0, 1, "o", "Wander a section you never visit and take one book home.", with_(DAY, { also: ["nonfiction"] })],
  ],
  nonfiction: [
    ["book-notes", "Write notes on your current book", 15, 20, 0, 1, "how", "Summarize what you've read so far and the one idea you want to remember."],
    ["highlights", "Re-read your highlights", 10, 10, 0, 1, "how", "Go back through highlights or notes from a book you've finished."],
    ["biography-chapter", "Read a biography chapter", 20, 30, 0, 1, "how", "Read one chapter of someone's life story and note one decision they made."],
    ["apply-idea", "Try one idea from a book", 15, 15, 0, 1, "how", "Pick one piece of advice from a book you've read and actually do it today."],
    ["library-holds", "Put books on hold", 10, 10, 0, 1, "how", "Put three books you've been meaning to read on hold at your library.", { also: ["fiction"] }],
    ["nonfiction-hour", "Read nonfiction for an hour", 45, 60, 0, 1, "how", "Read a nonfiction book you've been meaning to get to. Note the one idea worth remembering."],
  ],
  poetry: [
    ["poems-aloud", "Read poems aloud", 10, 10, 0, 1, "h", "Read three poems out loud. Reread your favorite slowly."],
    ["poetry-collection", "Read a poetry collection", 30, 45, 0, 1, "how", "Read one poet's short collection front to back in one go."],
    ["copy-poem", "Copy out a poem by hand", 10, 10, 0, 1, "how", "Copying slowly makes you notice every word choice.", { also: ["lettering"] }],
    ["poem-a-day", "Find today's poem", 5, 5, 0, 1, "how", "Read a poem-a-day site's poem for today, twice."],
  ],
  articles: [
    ["longform", "Read one long article properly", 15, 45, 0, 1, "how", "Pick one long-form article and read it all the way through without skimming."],
    ["classic-essay", "Read a classic essay", 20, 30, 0, 1, "how", "Read one essay by a writer you've heard of but never read."],
    ["slow-news", "Slow news", 20, 20, 0, 1, "how", "Pick one news story and read it from three different sources."],
    ["research-paper", "Read a research paper intro", 20, 45, 0, 1, "hw", "Find a paper on something you're curious about and read the abstract and introduction."],
    ["reading-list", "Clear your saved-articles list", 30, 60, 0, 1, "how", "Open the articles you saved for later. Read the best three and delete the rest."],
  ],
  audiobooks: [
    ["audiobook-walk", "Audiobook walk", 20, 60, 0, 2, "ho", "Put on an audiobook and walk until the chapter ends.", OUT],
    ["audiobook-chores", "Audiobook while you tidy", 20, 60, 0, 1, "h", "Listen to a chapter while you clean or cook."],
    ["audiobook-eyes-closed", "Listen with your eyes closed", 15, 30, 0, 1, "h", "Lie down and listen to one chapter with your eyes closed."],
    ["audiobook-commute", "Audiobook on the go", 15, 45, 0, 1, "o", "Swap your usual scrolling on the bus or train for a chapter."],
  ],

  // ───────────── Writing ─────────────
  stories: [
    ["story-prompt", "Short story from a prompt", 20, 45, 0, 1, "how", "Prompt: 'The last person in town to own a phone.' Write a one-page story."],
    ["write-500", "Write 500 words", 30, 60, 0, 1, "hw", "Pick any topic or project and get 500 words down. Quality doesn't matter yet.", { also: ["essays"] }],
    ["hundred-word-story", "Write a 100-word story", 10, 15, 0, 1, "how", "A complete story in exactly 100 words. Count them."],
    ["overheard-scene", "Write a scene from overheard talk", 15, 20, 0, 1, "o", "Listen for one line of real conversation and build a short scene around it."],
    ["outline-story", "Outline a story idea", 20, 20, 0, 1, "how", "Who wants what, what's in the way, how it ends. One paragraph each."],
  ],
  poems: [
    ["haiku", "Write three haiku", 5, 10, 0, 1, "how", "5-7-5 syllables. Write about something you can see right now."],
    ["poem-today", "Write a poem about today", 15, 20, 0, 1, "how", "Pick one small moment from today and write a short poem about it."],
    ["blackout-poetry", "Blackout poetry", 15, 20, 0, 1, "h", "Take a printed page and black out words until a poem is left."],
    ["rewrite-poem", "Rewrite a famous poem", 20, 20, 0, 1, "how", "Take a well-known poem and rewrite it about your own life."],
    ["poem-series", "Write a short poem series", 30, 45, 0, 1, "how", "Write three short poems on one theme, like a place, a season, or a person."],
  ],
  essays: [
    ["blog-draft", "Draft a blog post", 30, 60, 0, 1, "hw", "Write about something you know well or just learned. Rough draft only."],
    ["edit-piece", "Edit something you wrote", 20, 30, 0, 1, "hw", "Cut 20% of the words from an old piece without losing the meaning."],
    ["write-review", "Write a review", 15, 20, 0, 1, "how", "Review the last thing you watched or read. What worked and what didn't?"],
    ["idea-list", "List 10 ideas", 10, 10, 0, 1, "how", "Ten ideas on one topic: business ideas, gift ideas, story ideas. Bad ones count."],
  ],
  letters: [
    ["letter-friend", "Write a letter to a friend", 20, 45, 0, 1, "h", "A real letter: what's going on with you and what you remember about them.", { also: ["friends"] }],
    ["postcard", "Write and mail a postcard", 15, 15, 1, 1, "ho", "Buy a postcard, write something kind, and send it."],
    ["thank-you-note", "Handwritten thank-you note", 10, 15, 0, 1, "hw", "Thank someone on paper for something specific they did.", { also: ["kindness"] }],
    ["early-birthday-card", "Write a birthday card early", 10, 10, 0, 1, "h", "Whose birthday is next? Write the card now so it's ready."],
  ],
  journaling: [
    ["morning-pages", "Free-write three pages", 20, 30, 0, 1, "h", "Write three pages by hand of whatever comes to mind. Don't stop or edit."],
    ["describe-place", "Describe where you are", 10, 15, 0, 1, "how", "Describe your surroundings using all five senses in one paragraph."],
    ["memory-detail", "Write down a memory", 15, 20, 0, 1, "how", "Pick a memory from childhood and write it with as much detail as you can."],
    ["one-line-journal", "One line a day", 5, 5, 0, 1, "how", "Write one sentence about today in a notebook you keep just for this."],
    ["deep-journal", "Long journal session", 30, 45, 0, 1, "h", "Write without stopping about one question: what do I want the next year to look like?"],
  ],
  lettering: [
    ["handwriting", "Handwriting practice", 15, 20, 0, 1, "h", "Fill a page with slow, deliberate letters. Copy a quote you like."],
    ["brush-lettering", "Brush lettering", 15, 20, 0, 1, "h", "With a brush pen or marker: thin upstrokes, thick downstrokes. One word, many times."],
    ["lettered-quote", "Hand-letter a quote", 20, 45, 0, 1, "h", "Lay out a short quote in mixed lettering styles, then ink it."],
    ["new-alphabet", "Learn a new alphabet style", 15, 15, 0, 1, "h", "Copy a full alphabet in a style you've never tried, like italic or blackletter."],
  ],

  // ───────────── Art & Craft ─────────────
  drawing: [
    ["sketch-object", "Sketch an object near you", 10, 30, 0, 1, "hw", "Draw a mug, shoe, or plant. Look at it more than at the paper."],
    ["gesture-drawing", "Gesture drawing", 15, 30, 0, 1, "h", "Use timed reference poses online and draw each in 30–60 seconds."],
    ["zentangle", "Pattern doodling", 10, 15, 0, 1, "hw", "Divide a square into sections and fill each with a repeating pattern."],
    ["urban-sketch", "Urban sketching", 30, 60, 0, 1, "o", "Sit somewhere public and sketch a building or street scene.", OUT_DAY],
    ["upside-down-drawing", "Draw from a photo upside down", 15, 20, 0, 1, "h", "Turn a photo upside down and copy it. You'll draw what you see, not what you think."],
    ["hand-studies", "Draw your hand five ways", 15, 15, 0, 1, "how", "Five quick sketches of your own hand in different poses."],
    ["detailed-drawing", "Detailed drawing from a photo", 45, 90, 0, 1, "h", "Pick a photo you like and draw it carefully. Get the big shapes first, then shading, then details."],
  ],
  painting: [
    ["watercolor", "Watercolor session", 30, 60, 0, 1, "h", "Paint a simple landscape: sky wash, horizon, one tree.", { gear: ["paints"] }],
    ["color-study", "Color study", 30, 45, 0, 1, "h", "Paint the same simple object three times in three different color schemes.", { gear: ["paints"] }],
    ["paint-along", "Paint along with a tutorial", 45, 60, 0, 1, "h", "Follow a beginner painting video start to finish.", { gear: ["paints"] }],
    ["mixing-chart", "Make a color-mixing chart", 20, 45, 0, 1, "h", "Mix every pair of your paints in a grid so you know what you can make.", { gear: ["paints"] }],
    ["new-supply", "Try a new art supply", 45, 60, 2, 1, "o", "Buy something new, like charcoal, ink, or gouache, and fill a test page.", with_(DAY, { also: ["drawing"] })],
    ["paint-class", "Painting class", 90, 150, 3, 1, "o", "Book a one-off beginner painting class nearby."],
  ],
  photography: [
    ["photo-walk", "Photo walk with a theme", 20, 60, 0, 2, "o", "Pick a theme, like red things, shadows, or circles, and take 20 photos of it.", OUT_DAY],
    ["one-room-photos", "Ten photos in one room", 15, 15, 0, 1, "h", "Take ten interesting photos without leaving the room you're in."],
    ["golden-hour", "Golden-hour photos", 20, 30, 0, 1, "o", "Go out in the hour before sunset and shoot whatever the light hits.", OUT_DAY],
    ["edit-photos", "Edit your best five photos", 15, 45, 0, 1, "hw", "Pick five recent photos and edit each one: crop, straighten, adjust light."],
    ["composition-rule", "Learn one composition rule", 15, 15, 0, 1, "how", "Leading lines, rule of thirds, framing: learn one and take five photos using it."],
    ["manual-mode", "Shoot in manual mode", 20, 30, 0, 1, "ho", "Set aperture, shutter, and ISO yourself for 20 shots. Note which settings worked.", { gear: ["camera"] }],
    ["one-subject", "One subject, 20 ways", 15, 30, 0, 1, "ho", "Pick one object and photograph it from 20 different angles and distances.", { gear: ["camera"] }],
    ["photo-series", "Shoot a mini photo series", 45, 60, 0, 1, "ho", "Pick a theme, take 50 photos around it, and choose the best five to edit and keep."],
  ],
  fiber: [
    ["knit-crochet", "Knit or crochet a few rows", 20, 60, 0, 1, "h", "Work on your current project, or start a simple dishcloth.", { gear: ["yarn"] }],
    ["new-stitch", "Learn a new stitch", 15, 20, 0, 1, "h", "Learn one new knit or crochet stitch and make a small swatch.", { gear: ["yarn"] }],
    ["start-scarf", "Start a scarf", 30, 60, 0, 1, "h", "Cast on and get a few inches done. Simple stitches only.", { gear: ["yarn"] }],
    ["embroidery", "Embroider a small design", 30, 45, 1, 1, "h", "Draw a simple shape on fabric and stitch over it with backstitch.", { gear: ["sewing-kit"] }],
    ["mend-clothes", "Mend a piece of clothing", 10, 20, 0, 1, "h", "Sew on a button or fix a small tear.", { also: ["diy"], gear: ["sewing-kit"] }],
  ],
  papercraft: [
    ["origami", "Fold three origami models", 15, 20, 0, 1, "hw", "A crane, a frog, and a box. Any square paper works."],
    ["collage", "Make a collage", 30, 60, 0, 1, "h", "Cut images from old magazines or mail and build a scene on one page."],
    ["popup-card", "Make a pop-up card", 20, 30, 0, 1, "h", "Fold, cut two slits, and build a simple pop-up for someone's next birthday."],
    ["bind-notebook", "Bind a tiny notebook", 30, 60, 0, 1, "h", "Fold paper into a booklet and stitch the spine with needle and thread."],
  ],
  making: [
    ["clay-sculpt", "Sculpt with air-dry clay", 30, 60, 1, 1, "h", "Make a small dish, animal, or figure and let it dry overnight."],
    ["pottery-class", "Drop-in pottery class", 90, 180, 3, 2, "o", "Book a beginner wheel-throwing session."],
    ["soap-carving", "Carve a bar of soap", 20, 30, 0, 1, "h", "Use a butter knife or spoon to carve a simple animal from a bar of soap."],
    ["cardboard-build", "Build something from cardboard", 30, 60, 0, 1, "h", "A phone stand, a box with a lid, a tiny house. Use what's in the recycling."],
  ],
  design: [
    ["redesign", "Redesign something on paper", 20, 30, 0, 1, "hw", "Redesign a logo, poster, or app screen you think is ugly."],
    ["event-poster", "Design a poster for a made-up event", 20, 30, 0, 1, "hw", "Invent an event and design its poster. Limit yourself to two fonts and two colors."],
    ["mood-board", "Make a mood board", 20, 45, 0, 1, "hw", "Collect images, colors, and type for a room, outfit, or project you're dreaming about."],
    ["design-tool", "Learn a free design tool", 30, 60, 0, 1, "hw", "Open a free design app and recreate a simple poster or business card.", { gear: ["computer"] }],
  ],

  // ───────────── Cooking ─────────────
  recipes: [
    ["new-recipe", "Cook a new recipe", 45, 90, 2, 2, "h", "Pick a recipe that uses one technique you've never tried."],
    ["new-spice", "Cook with a new spice", 30, 45, 1, 1, "h", "Pick a spice you've never used and make a simple dish built around it."],
    ["fridge-challenge", "Fridge clear-out meal", 30, 45, 0, 1, "h", "Make a full meal using only what's already in your fridge and pantry."],
    ["restaurant-copy", "Recreate a restaurant dish", 45, 90, 2, 2, "h", "Pick a dish you always order out and try making it at home."],
  ],
  baking: [
    ["bake", "Bake something", 60, 180, 1, 2, "h", "Muffins, bread, or cookies. Follow the recipe exactly the first time.", { gear: ["oven"] }],
    ["no-knead-bread", "Start a no-knead loaf", 10, 15, 1, 1, "h", "Mix flour, water, salt, and yeast. Leave it overnight and bake tomorrow.", { gear: ["oven"] }],
    ["pancakes", "Pancakes from scratch", 20, 30, 0, 1, "h", "No mix: flour, eggs, milk, baking powder. Get the first one right."],
    ["bread-scratch", "Bake bread from scratch", 120, 180, 1, 2, "h", "A simple sandwich loaf: knead, rise, shape, rise, bake.", { gear: ["oven"] }],
  ],
  technique: [
    ["knife-skills", "Knife skills practice", 15, 20, 0, 1, "h", "Dice an onion, julienne a carrot, mince garlic. Slow and safe."],
    ["eggs-three-ways", "Master eggs three ways", 20, 30, 0, 1, "h", "Scrambled (soft), fried (crispy edge), and boiled (jammy yolk)."],
    ["mother-sauce", "Learn a classic sauce", 30, 45, 1, 1, "h", "Make a béchamel or a simple tomato sauce from scratch."],
    ["perfect-rice", "Cook perfect rice", 20, 30, 0, 1, "h", "Rinse it, measure the water, don't lift the lid. Note what worked."],
    ["proper-sear", "Learn to sear properly", 20, 30, 1, 1, "h", "Hot pan, dry surface, don't move it. Practice on tofu, chicken, or mushrooms."],
    ["pantry-dinner", "Cook dinner from scratch", 45, 60, 0, 2, "h", "Make a full dinner from what you have, using one technique you want to practice: searing, roasting, or a pan sauce."],
  ],
  "meal-prep": [
    ["meal-prep", "Meal prep for two days", 60, 120, 2, 2, "h", "Cook one grain, one protein, and two vegetables. Box them up."],
    ["plan-meals", "Plan this week's meals", 15, 20, 0, 1, "how", "Plan five dinners and write the shopping list."],
    ["batch-soup", "Batch-cook a soup", 45, 60, 1, 1, "h", "Make a big pot of soup and freeze half in portions."],
    ["pack-lunch", "Pack tomorrow's lunch", 10, 15, 0, 1, "h", "Make tomorrow's lunch tonight so you don't have to buy one."],
  ],
  healthy: [
    ["snack-scratch", "Make a healthy snack from scratch", 10, 15, 0, 1, "h", "Hummus, energy balls, or veggie sticks with a homemade dip."],
    ["smoothie", "Invent a smoothie", 10, 10, 0, 1, "h", "One fruit, one green, one protein, one liquid. Name your creation.", { gear: ["blender"] }],
    ["big-salad", "Build a big salad", 15, 20, 1, 1, "h", "Greens, a grain, a protein, something crunchy, and a homemade dressing."],
    ["overnight-oats", "Make overnight oats", 5, 10, 0, 1, "h", "Oats, milk, yogurt, fruit in a jar. Breakfast is done."],
    ["farmers-market", "Visit a farmers market", 30, 60, 2, 2, "o", "Buy one vegetable you've never cooked before.", OUT_DAY],
    ["snack-prep", "Prep healthy snacks for the week", 45, 60, 1, 1, "h", "Wash and chop vegetables, portion nuts and fruit, and make one dip. Everything into containers."],
  ],
  "world-food": [
    ["new-cuisine", "Cook a dish from a new country", 45, 90, 2, 2, "h", "Pick a country whose food you've never cooked and make one classic dish."],
    ["dumplings", "Make dumplings", 60, 90, 1, 1, "h", "Mix a filling, fold 20 dumplings, and pan-fry or steam them."],
    ["cuisine-research", "Pick next week's cuisine", 15, 15, 0, 1, "how", "Choose a country, read about what people there eat every day, and pick one dish to cook."],
    ["international-grocery", "Explore an international grocery", 30, 60, 2, 1, "o", "Buy three ingredients you've never seen and look up how to use them.", DAY],
    ["cooking-class", "Take a cooking class", 120, 180, 3, 2, "o", "Find a local one-off class: pasta, dumplings, curries.", { also: ["technique"] }],
  ],

  // ───────────── Outdoors ─────────────
  hiking: [
    ["short-hike", "Short hike", 60, 180, 0, 3, "o", "Pick a nearby trail. Bring water and tell someone where you're going.", OUT_DAY],
    ["new-trail", "Hike a trail you haven't done", 90, 180, 0, 3, "o", "Look up a trail within an hour of you that you've never walked.", OUT_DAY],
    ["viewpoint-hike", "Hike to a viewpoint", 60, 120, 0, 3, "o", "Pick a trail that ends at a view and eat a snack at the top.", OUT_DAY],
    ["plan-hike", "Plan a weekend hike", 20, 30, 0, 1, "how", "Choose the trail, check the weather and the route, and invite someone."],
  ],
  exploring: [
    ["new-park", "Explore a new park", 30, 90, 0, 2, "o", "Go to a park you've never visited and walk its full loop.", OUT_DAY],
    ["new-street", "Walk a street you've never walked", 20, 45, 0, 2, "o", "Head in a direction you never go and explore.", with_(OUT, { also: ["walking"] })],
    ["picnic", "Picnic lunch", 45, 90, 1, 1, "o", "Pack simple food and eat outside, ideally with someone.", OUT_DAY],
    ["geocaching", "Go geocaching", 30, 90, 0, 2, "o", "Find a nearby cache on a geocaching map and go hunt for it.", OUT_DAY],
  ],
  gardening: [
    ["gardening", "Tend the garden", 15, 60, 0, 2, "h", "Weed, water, deadhead, or plant something.", with_(OUT_DAY, { gear: ["garden"] })],
    ["plant-seeds", "Plant something from seed", 15, 20, 1, 1, "h", "Herbs, beans, or flowers in a pot. Label it with today's date."],
    ["repot-plant", "Repot a houseplant", 15, 15, 1, 1, "h", "Move a root-bound plant into a pot one size bigger, with fresh soil."],
    ["herb-pot", "Start a windowsill herb pot", 15, 20, 1, 1, "h", "Basil, mint, or chives in a pot by your sunniest window."],
    ["botanical-garden", "Visit a botanical garden", 60, 120, 2, 1, "o", "Walk slowly and read the labels on five plants you don't know.", OUT_DAY],
  ],
  nature: [
    ["birdwatching", "Birdwatching", 20, 45, 0, 1, "ho", "Sit still for 10 minutes and try to identify three birds.", OUT_DAY],
    ["plant-id", "Identify five plants or trees", 20, 30, 0, 1, "o", "Use a plant ID app or guide and learn the names of five things growing near you.", OUT_DAY],
    ["insect-hunt", "Find five insects", 20, 30, 0, 1, "ho", "Look under leaves and logs. Photograph them and look up what they are.", OUT_DAY],
    ["nature-reserve", "Visit a nature reserve", 60, 120, 0, 2, "o", "Find the nearest reserve or wetland and walk its trail quietly.", OUT_DAY],
    ["litter-walk", "Litter pick-up walk", 20, 30, 0, 2, "o", "Bring a bag and gloves and clean up one block or stretch of path.", with_(OUT_DAY, { also: ["community"] })],
    ["binocular-birding", "Birding with binoculars", 30, 60, 0, 1, "o", "Go to a park or the water and find five birds. Note their size, colors, and calls.", with_(OUT_DAY, { gear: ["binoculars"] })],
  ],
  sky: [
    ["sunset", "Watch the sunset", 20, 30, 0, 1, "ho", "Find a spot with a view west. Stay until the colors fade.", OUT_DAY],
    ["stargazing", "Go stargazing", 20, 60, 0, 1, "ho", "Get away from bright lights, give your eyes 15 minutes to adjust, find one constellation.", { outdoor: true, light: "dark" }],
    ["cloud-watch", "Lie down and cloud-watch", 10, 15, 0, 1, "ho", "Lie on the grass and watch the sky. That's it.", OUT_DAY],
    ["spot-planet", "Spot a planet or the space station", 15, 20, 0, 1, "ho", "Look up what's visible tonight and go find it.", { outdoor: true, light: "dark" }],
    ["moon-watch", "Moon-gazing", 10, 15, 0, 1, "ho", "Look at the moon for ten minutes. Binoculars if you have them.", { outdoor: true, light: "dark" }],
  ],
  water: [
    ["kayak", "Rent a kayak or paddleboard", 90, 180, 3, 3, "o", "Find a rental by a lake or calm river. Wear the life jacket.", OUT_DAY],
    ["skip-stones", "Skip stones", 15, 30, 0, 1, "o", "Find a lake or river, collect flat stones, and beat your record.", OUT_DAY],
    ["fishing", "Go fishing", 60, 180, 1, 1, "o", "Find a public spot that doesn't need a boat. Check local license rules.", with_(OUT_DAY, { gear: ["fishing-rod"] })],
    ["waterside-walk", "Walk along the water", 20, 45, 0, 1, "o", "Find the nearest river, lake, or coast and walk beside it.", OUT_DAY],
  ],

  // ───────────── People ─────────────
  friends: [
    ["call-friend", "Call a friend (not text)", 15, 45, 0, 1, "how", "Call someone you haven't talked to in a while. Ask a real question.", NOT_LATE],
    ["coffee-friend", "Grab coffee with someone", 30, 60, 1, 1, "o", "Invite a friend or coworker for a quick coffee.", NOT_LATE],
    ["reconnect", "Reconnect with an old friend", 10, 20, 0, 1, "how", "Message someone from years ago with a memory you share."],
    ["plan-potluck", "Plan a potluck", 20, 20, 0, 1, "how", "Pick a date, invite five people, and ask everyone to bring one dish."],
    ["plan-hangout", "Plan a hangout", 10, 10, 0, 1, "how", "Pick a day this week and invite someone to do something specific."],
  ],
  family: [
    ["call-family", "Call a family member", 15, 45, 0, 1, "how", "Call a parent, sibling, or grandparent just to catch up.", NOT_LATE],
    ["cook-for-someone", "Cook for someone", 60, 90, 2, 2, "h", "Invite someone over and make them a meal.", { also: ["friends"] }],
    ["old-photos", "Look through old photos together", 20, 45, 0, 1, "h", "Pull out old photos with family and ask for the stories behind them."],
    ["family-story", "Ask a relative about their past", 15, 45, 0, 1, "how", "Ask an older relative about their childhood. Write down one story.", NOT_LATE],
  ],
  community: [
    ["volunteer", "Volunteer for a few hours", 120, 180, 0, 2, "o", "Food bank, animal shelter, or community garden. Many take walk-ins.", DAY],
    ["meet-neighbor", "Introduce yourself to a neighbor", 5, 10, 0, 2, "ho", "Knock or say hi in the hallway. Learn one thing about them.", with_(NOT_LATE, { also: ["new-people"] })],
    ["donate-bag", "Donate a bag of things", 20, 30, 0, 1, "h", "Fill one bag with clothes or items you don't use and drop it at a donation spot.", { also: ["organizing"] }],
    ["local-event", "Go to a local event", 60, 120, 1, 2, "o", "A market, a library talk, a town meeting. Check your local listings."],
  ],
  "new-people": [
    ["local-meetup", "Go to a local meetup or club", 60, 180, 1, 2, "o", "Find a run club, book club, or hobby meetup and show up."],
    ["coworker-chat", "Real conversation with a coworker", 10, 15, 0, 1, "w", "Ask a coworker about something that isn't work."],
    ["join-club", "Sign up for a club or class", 15, 15, 0, 1, "how", "Find one group that meets regularly around something you like and sign up."],
    ["cafe-chat", "Strike up a conversation", 10, 20, 1, 2, "o", "At a café or shop, ask someone a genuine question. Small is fine.", NOT_LATE],
  ],
  kindness: [
    ["small-favor", "Do a small favor unasked", 10, 20, 0, 1, "how", "Take out a neighbor's bin, bring a coworker a coffee, wash someone's dish."],
    ["good-review", "Leave a good review for a local business", 5, 5, 0, 1, "how", "Write a specific, kind review for a small place you like."],
    ["compliment", "Give a specific compliment", 5, 5, 0, 1, "how", "Tell someone exactly what they did well. Specific beats general."],
    ["mentor-help", "Help someone learn something", 15, 45, 0, 1, "how", "Answer a beginner's question online or show someone a skill you have."],
    ["help-someone-hour", "Spend an hour helping someone", 45, 60, 0, 2, "ho", "Offer to help a friend, neighbor, or relative with a task they've been putting off.", NOT_LATE],
  ],

  // ───────────── Languages ─────────────
  vocab: [
    ["lang-vocab", "Learn 10 new words", 10, 10, 0, 1, "how", "Pick 10 words you'd actually use and write a sentence with each."],
    ["lang-labels", "Label things around your home", 10, 10, 0, 1, "h", "Stick notes with the word in your target language on 10 objects."],
    ["lang-phrases", "Learn 5 everyday phrases", 10, 10, 0, 1, "how", "Ordering food, asking directions, small talk. Say each one out loud 10 times."],
    ["lang-lesson", "Do a language lesson", 10, 45, 0, 1, "how", "Do one lesson in a course or app. Say every answer out loud.", { also: ["lang-reading"] }],
    ["vocab-deep", "Long vocabulary session", 30, 45, 0, 1, "how", "Learn 20 new words on one topic, then write a sentence with each one."],
  ],
  speaking: [
    ["lang-shadowing", "Shadowing practice", 10, 15, 0, 2, "h", "Play a short clip of native speech and repeat it right after, matching the rhythm."],
    ["lang-exchange", "Language exchange call", 30, 60, 0, 2, "h", "Find a partner on a language-exchange site and split the time between both languages.", NOT_LATE],
    ["lang-tutor", "Book a session with a tutor", 30, 60, 2, 2, "h", "Book one conversation session with an online tutor.", NOT_LATE],
    ["lang-order", "Order food in your target language", 30, 60, 2, 2, "o", "Visit a restaurant where you can order in the language you're learning."],
    ["lang-self-talk", "Narrate your day out loud", 10, 10, 0, 1, "h", "Describe what you're doing in your target language. Look up words you're missing."],
  ],
  "lang-listening": [
    ["lang-podcast", "Target-language podcast", 15, 45, 0, 1, "how", "Listen to a learner podcast episode. Replay any part you missed."],
    ["lang-show", "Watch a show in your target language", 30, 60, 0, 1, "h", "Use target-language subtitles. Pause to write down one new phrase."],
    ["lang-song", "Learn a song in your target language", 20, 30, 0, 1, "h", "Read the lyrics and translation, then sing along."],
    ["lang-radio", "Listen to target-language radio", 15, 30, 0, 1, "how", "Stream a radio station from a country that speaks it. Catch what you can."],
  ],
  "lang-reading": [
    ["lang-journal", "Write 5 sentences in your target language", 10, 30, 0, 1, "how", "Describe your day in five simple sentences."],
    ["lang-read", "Read something in your target language", 15, 45, 0, 1, "how", "A children's book, a graded reader, or one short news article."],
    ["lang-grammar", "Study one grammar point", 15, 20, 0, 1, "how", "Learn one rule and write five example sentences using it."],
    ["lang-translate", "Translate a short paragraph", 15, 20, 0, 1, "how", "Translate a paragraph from your language into the one you're learning, then check it."],
  ],

  // ───────────── Life Skills ─────────────
  money: [
    ["budget-review", "Review your budget", 15, 45, 0, 1, "hw", "Check this month's spending against your plan. Find one thing to cut."],
    ["finance-concept", "Learn one personal-finance idea", 15, 20, 0, 1, "how", "Compound interest, index funds, credit scores: pick one and learn it properly."],
    ["cancel-subscription", "Cancel one unused subscription", 10, 10, 0, 1, "how", "Go through your subscriptions and cancel one you don't use."],
    ["auto-savings", "Set up automatic savings", 15, 15, 0, 1, "how", "Set a small automatic transfer to savings on payday."],
    ["price-compare", "Shop around one regular bill", 15, 20, 0, 1, "hw", "Phone, internet, or insurance: compare prices and see if you're overpaying."],
    ["money-hour", "Money hour", 45, 60, 0, 1, "h", "Check every account, list your subscriptions, and set one savings goal with a monthly amount."],
  ],
  organizing: [
    ["tidy-drawer", "Tidy one drawer or shelf", 10, 15, 0, 1, "h", "Empty it completely, toss what you don't need, put the rest back neatly."],
    ["declutter-10", "Declutter 10 items", 15, 15, 0, 2, "h", "Find 10 things to donate, sell, or throw away."],
    ["inbox-cleanup", "15-minute inbox cleanup", 15, 15, 0, 1, "hw", "Unsubscribe from five lists and archive everything older than a month."],
    ["digital-files", "Organize your digital files", 20, 45, 0, 1, "hw", "Clear your desktop and downloads folder into a few clear folders."],
    ["declutter-room", "Declutter one room", 45, 90, 0, 2, "h", "Go clockwise around one room. Every item gets kept, moved, donated, or thrown out."],
  ],
  cleaning: [
    ["deep-clean", "Deep-clean one area", 20, 60, 0, 2, "h", "Pick one spot, like the oven, the grout, or under the bed, and make it spotless."],
    ["speed-clean", "10-minute speed clean", 10, 10, 0, 2, "h", "Timer on. Clean as much of one room as you can before it goes off."],
    ["wash-windows", "Wash the windows", 20, 30, 0, 2, "h", "Inside and out where you can reach. Newspaper or a microfiber cloth for no streaks."],
    ["fridge-clean", "Clean out the fridge", 20, 20, 0, 1, "h", "Toss anything expired, wipe the shelves, and group what's left."],
  ],
  diy: [
    ["fix-something", "Fix one broken thing", 20, 90, 0, 2, "h", "That squeaky door, loose handle, or broken zipper. Look up a guide and fix it."],
    ["maintenance", "Learn a basic maintenance skill", 20, 60, 0, 2, "h", "Check tire pressure, bleed a radiator, or reset a tripped breaker."],
    ["learn-tool", "Learn a tool you own", 20, 20, 0, 1, "h", "Pick a tool you've never really used, like a drill or a level, and practice on scrap."],
    ["hang-picture", "Hang a picture properly", 15, 20, 0, 1, "h", "Measure, find the stud or use the right anchor, and get it level."],
  ],
  career: [
    ["update-resume", "Update your résumé", 30, 60, 0, 1, "hw", "Add your recent wins while you still remember the details."],
    ["shortcuts", "Learn 5 keyboard shortcuts", 10, 10, 0, 1, "hw", "Learn five shortcuts for an app you use daily and use each three times."],
    ["job-skill", "Learn one skill for your job", 20, 45, 0, 1, "hw", "Spreadsheet formulas, a writing technique, a tool feature: learn one and use it today."],
    ["reach-out", "Message someone in your field", 10, 15, 0, 1, "hw", "Send a short, genuine note to someone whose work you admire."],
    ["portfolio", "Update your portfolio or profile", 20, 60, 0, 1, "hw", "Add your latest project and rewrite your summary."],
  ],
  planning: [
    ["plan-week", "Plan your week", 15, 20, 0, 1, "how", "List your top three priorities for the week and block time for them."],
    ["goal-review", "Review your goals", 15, 20, 0, 1, "how", "Are you still working toward what you want? Adjust one goal."],
    ["plan-tomorrow", "Plan tomorrow tonight", 10, 10, 0, 1, "how", "Write tomorrow's three most important tasks before you go to bed."],
    ["avoided-task", "15 minutes on the task you're avoiding", 15, 15, 0, 1, "hw", "Set a timer and just start. You can stop when it rings."],
    ["plan-month", "Plan the month ahead", 30, 45, 0, 1, "hw", "Put birthdays, deadlines, and trips on the calendar. Pick one goal for the month and block time for it."],
  ],
  safety: [
    ["first-aid", "Learn a first-aid skill", 15, 20, 0, 1, "how", "Learn how to treat a burn or a sprain, or how CPR works."],
    ["emergency-kit", "Make an emergency kit list", 15, 20, 0, 1, "h", "Water, flashlight, meds, documents. Check what you have and list what's missing."],
    ["book-checkup", "Book a checkup you've put off", 10, 10, 0, 1, "how", "Dentist, doctor, eyes. Book it now while you're thinking about it.", NOT_LATE],
    ["choking-help", "Learn what to do if someone chokes", 10, 10, 0, 1, "how", "Watch an official guide on back blows and abdominal thrusts and walk through the steps."],
    ["online-first-aid", "Take a free first-aid course", 45, 60, 0, 1, "h", "Many official first-aid organizations have free online modules. Finish one."],
  ],
};

function toActivity(interest: InterestId, row: Row): Activity {
  const [id, name, minMinutes, maxMinutes, cost, energy, places, howTo, extras] = row;
  const { also, ...rest } = extras ?? {};
  return {
    id,
    name,
    category: INTEREST_BY_ID[interest].category,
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

export const ACTIVITIES: Activity[] = Object.entries(ROWS).flatMap(([interest, rows]) =>
  rows.map((row) => toActivity(interest, row)),
);

export const ACTIVITY_BY_ID: Record<string, Activity> = Object.fromEntries(
  ACTIVITIES.map((a) => [a.id, a]),
);
