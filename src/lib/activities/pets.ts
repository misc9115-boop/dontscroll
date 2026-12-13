import { DAY, type Extras, NOT_LATE, OUT, OUT_DAY, type Rows, with_ } from "./helpers";

const DOG: Extras = { gear: ["dog"] };
const CAT: Extras = { gear: ["cat"] };

/** Pet & animal activities, grouped by main interest. */
const rows: Rows = {
  dog: [
    ["dog-settle-mat", "Practice settle on a mat", 10, 10, 0, 1, "h", "Reward your dog for lying calmly on a mat or towel. Start with a few seconds and build to a few minutes.", DOG],
    ["dog-new-trick", "Teach a new trick", 10, 15, 0, 2, "h", "Pick one trick like touch or spin. Do five-minute sessions with small treats and stop while it's still going well.", DOG],
    ["dog-hide-treats", "Hide the treats", 10, 15, 0, 2, "h", "Hide 10 treats around a room while your dog waits, then let them search. Make it harder each round.", DOG],
    ["dog-towel-puzzle", "Make a puzzle toy", 10, 15, 0, 1, "h", "Roll treats into an old towel or put them in a muffin tin under tennis balls. Let your dog work them out.", DOG],
    ["dog-brush-check", "Brush and check your dog", 10, 20, 0, 1, "h", "Brush your dog's coat, then check ears, paws, and teeth. Note anything new to mention at the next vet visit.", DOG],
    ["dog-fetch-tug", "Fetch or tug", 15, 20, 0, 3, "ho", "Play fetch or tug for 15 minutes in a yard or park. End with a calm drop it and a treat.", with_(OUT, DOG)],
    ["dog-sniff-walk", "Sniff walk", 20, 40, 0, 1, "o", "Walk your dog on a long lead and let them stop and sniff as long as they like. Go at their pace.", with_(OUT, DOG)],
    ["dog-new-route", "New walk route", 30, 60, 0, 2, "o", "Take your dog somewhere they've never been and explore a new route together.", with_(OUT, DOG)],
    ["dog-park-visit", "Dog park trip", 30, 60, 0, 3, "o", "Take your dog to an off-leash park. Watch the first few minutes to make sure the play stays friendly.", with_(OUT_DAY, DOG)],
    ["dog-self-wash", "Self-service dog wash", 30, 45, 2, 2, "o", "Take your dog to a self-service dog wash. They supply the tub, shampoo, and dryer; bring towels and treats.", with_(NOT_LATE, DOG)],
    ["dog-training-class", "Dog training class", 45, 60, 3, 2, "o", "Book a first session of a local obedience or agility class. Bring small treats and a dog that skipped its last meal.", with_(NOT_LATE, DOG)],
    ["dog-jog-together", "Jog with your dog", 20, 30, 0, 3, "o", "Jog an easy route with your dog on a short lead, letting them sniff during a walking warm-up first. Skip it on hot days and bring water.", with_(OUT, DOG, { also: ["running"] })],
    ["dog-hilly-hike", "Hilly hike with your dog", 90, 180, 0, 3, "o", "Take your dog on a hilly trail that allows dogs. Carry water and a bowl for both of you, and keep them leashed where signs say so.", with_(OUT_DAY, DOG, { also: ["hiking"] })],
  ],
  cat: [
    ["cat-slow-blink-sit", "Quiet time with your cat", 10, 15, 0, 1, "h", "Sit in your cat's favorite room with no phone and let them come to you. Slow-blink when they look at you.", CAT],
    ["cat-wand-play", "Wand toy play", 10, 15, 0, 2, "h", "Move a wand toy like prey: hide it, twitch it, let it run. End with a catch and then a treat or meal.", CAT],
    ["cat-target-training", "Target-train your cat", 5, 10, 0, 1, "h", "Hold out a pen cap and give a treat each time your cat sniffs or touches it. Three short sessions and most cats get it.", CAT],
    ["cat-brush-check", "Brush and check your cat", 10, 15, 0, 1, "h", "Brush slowly with the grain, then check ears, teeth, and claws. Stop as soon as your cat gets restless.", CAT],
    ["cat-food-puzzle", "Make a food puzzle", 10, 15, 0, 1, "h", "Cut holes in a cardboard tube or small box, put dry food or treats inside, and let your cat paw them out.", CAT],
    ["cat-box-fort", "Build a box fort", 15, 30, 0, 1, "h", "Tape a few boxes together and cut doorways between them. Drop a treat inside to start the exploring.", CAT],
    ["cat-enrichment-corner", "Set up a cat corner", 30, 60, 0, 2, "h", "Clear a corner and add a scratching post, a hiding spot, and a high perch. Swap toys in and out each week.", CAT],
    ["cat-litter-deep-clean", "Deep-clean the litter box", 20, 45, 0, 2, "h", "Empty the box, scrub it with hot water and unscented soap, dry it fully, and refill. Avoid strong-smelling cleaners.", CAT],
    ["cat-grass-pot", "Grow cat grass", 10, 15, 1, 1, "h", "Plant a pot of cat grass seeds, water it, and keep it on a sunny sill. It's usually ready in about a week.", CAT],
    ["cat-window-bird-feeder", "Bird TV for your cat", 20, 30, 2, 1, "h", "Hang a small bird feeder outside a window and put a shelf or chair there for your cat to watch from.", CAT],
    ["cat-harness-training", "Harness training", 10, 15, 2, 1, "h", "Get a cat harness and let your cat wear it indoors for a few minutes with treats. Build up over a week before trying outside.", CAT],
    ["cat-vigorous-wand-session", "Vigorous wand-toy session", 15, 20, 0, 3, "h", "Drag a wand toy across the floor, over furniture, and up walls, moving around the room yourself so your cat sprints and leaps. Wind down slowly and finish with food.", CAT],
    ["cat-rescue-cleaning-shift", "Cat rescue cleaning shift", 120, 180, 0, 3, "o", "Sign up for a volunteer shift at a cat rescue: scrubbing pens, hauling litter and laundry, then time socializing the cats.", NOT_LATE],
    ["cat-agility-course", "Cat agility course", 15, 20, 0, 2, "h", "Set up chairs, boxes, and a broom handle across two books, then lead your cat through with a wand toy, moving quickly yourself. Change the course every few rounds.", CAT],
  ],
  animals: [
    ["learn-local-animal-tracks", "Learn five animal tracks", 15, 20, 0, 1, "hw", "Look up the tracks of five animals that live near you, then look for them on your next walk."],
    ["fostering-look-into", "Look into fostering", 15, 20, 0, 1, "hw", "Read your local shelter's foster page and list what you'd need: space, time, and landlord permission. Email them one question."],
    ["offer-to-pet-sit", "Offer to pet-sit", 5, 10, 0, 1, "hw", "Message a friend or neighbor with a pet and offer to walk or feed it next time they're away.", NOT_LATE],
    ["watch-one-animal", "Watch one animal", 10, 15, 0, 1, "ho", "Find a bird, squirrel, or insect and watch only it for 10 minutes. Write down three things it did.", OUT],
    ["wildlife-water-dish", "Put out water for wildlife", 10, 15, 0, 1, "h", "Set a shallow dish of water with a stone in it outside for birds and insects. Change the water every few days.", OUT],
    ["insect-hotel-build", "Build an insect hotel", 30, 60, 0, 2, "ho", "Pack a tin can or small box with hollow stems, pinecones, and twigs. Hang it in a sheltered spot facing the sun.", OUT],
    ["wildlife-documentary", "Watch a wildlife documentary", 45, 60, 0, 1, "h", "Pick one episode of a nature series and watch it with your phone in another room. Tell someone one thing you learned."],
    ["shelter-volunteer-shift", "Animal shelter volunteering", 60, 180, 0, 2, "o", "Contact a local animal shelter about dog-walking or cat-socializing shifts and book their next volunteer orientation.", NOT_LATE],
    ["shelter-wishlist-dropoff", "Shelter supply drop-off", 30, 45, 2, 1, "o", "Check your local shelter's wish list, buy two or three items like towels or treats, and drop them off.", NOT_LATE],
    ["garden-bird-feeder", "Put up a bird feeder", 15, 30, 2, 1, "ho", "Buy a feeder and seed and hang it where you can see it from a window and cats can't reach it.", OUT],
    ["cat-cafe-visit", "Visit a cat café", 45, 60, 2, 1, "o", "Book a slot at a cat café, order a drink, and sit quietly so the cats come to you. Many are up for adoption.", NOT_LATE],
    ["zoo-aquarium-visit", "Zoo or aquarium visit", 120, 240, 3, 2, "o", "Spend a few hours at a zoo or aquarium. Pick three animals and stay at each for 10 minutes to watch what they do.", DAY],
    ["animals-shelter-dog-jog", "Run with a shelter dog", 30, 60, 0, 3, "o", "Ask your local shelter if they run a dog-jogging program. After the orientation, take a shelter dog on an easy run.", with_(OUT_DAY, NOT_LATE, { also: ["running"] })],
    ["animals-farm-sanctuary-day", "Farm sanctuary work day", 180, 300, 0, 3, "o", "Volunteer for a day at a farm animal sanctuary: mucking out stalls, hauling hay and water, and mending fences. Wear boots and work gloves.", with_(OUT_DAY, NOT_LATE)],
  ],
};

export default rows;
