import { DAY, NOT_LATE, OUT_DAY, type Rows } from "./helpers";

/** Side project activities, grouped by main interest. */
const rows: Rows = {
  "side-hustle": [
    ["hustle-skills-list", "List skills people pay for", 10, 15, 0, 1, "how", "Write 10 things friends or coworkers ask you for help with. Circle two you could charge for."],
    ["hustle-one-line-offer", "Write a one-line offer", 10, 15, 0, 1, "how", "Fill in: I help [who] with [what] for [price]. Write three versions and keep the clearest."],
    ["hustle-weekly-hours", "Find your real hours", 10, 15, 0, 1, "hw", "Look at your week and block out the hours you could actually give a side project. Three is fine."],
    ["hustle-price-research", "Check what others charge", 15, 30, 0, 1, "hw", "Find 5 people offering the same service locally or online. Note their prices and what's included."],
    ["hustle-message-client", "Message one possible client", 15, 20, 0, 2, "hw", "Send a short, plain message to one person who might need your skill. Offer a small first job.", NOT_LATE],
    ["hustle-tax-basics", "Learn the tax basics", 20, 30, 0, 1, "hw", "Read your tax office's guide to side income. Write down what you'd need to track from day one."],
    ["hustle-portfolio-page", "Make a one-page portfolio", 45, 90, 0, 2, "h", "Put three examples of your work, a short bio and a starting price on one free web page.", { gear: ["computer"] }],
    ["hustle-flyers", "Put up flyers", 45, 60, 1, 2, "o", "Print 10 flyers for your service and pin them on boards at a library, café or laundromat.", DAY],
    ["hustle-business-cards", "Order simple business cards", 30, 45, 2, 1, "h", "Design a plain card with your name, service and contact details. Order a small batch of 50.", { gear: ["computer"] }],
    ["hustle-coworking-day", "Spend a day on it at a coworking space", 120, 240, 3, 2, "o", "Buy a day pass and spend it only on your side project. Write three goals before you sit down.", DAY],
  ],
  selling: [
    ["selling-pick-five", "Pick 5 things to sell", 10, 15, 0, 2, "h", "Walk through your home and pull out five things you don't use that are in good shape."],
    ["selling-sold-prices", "Check sold prices", 10, 15, 0, 1, "hw", "Search a marketplace site for items like yours and filter to sold listings. Note the real range, not asking prices."],
    ["selling-write-listing", "Write an honest listing", 10, 15, 0, 1, "hw", "Put brand, size and condition in the title. Describe any flaws plainly and price from what similar items sold for."],
    ["selling-bundle-lots", "Bundle small items", 10, 15, 0, 1, "h", "Group low-value items into lots, like 5 books on one topic. Bundles sell faster than singles."],
    ["selling-refresh-listings", "Refresh old listings", 10, 15, 0, 1, "hw", "Drop the price 10% on anything unsold after two weeks and retake the first photo."],
    ["selling-item-photos", "Photograph items to sell", 20, 30, 0, 2, "h", "Use window light and a plain background. Take 4 photos per item: front, back, a detail and any flaw.", DAY],
    ["selling-shipping-kit", "Set up a shipping kit", 20, 30, 1, 1, "ho", "Buy padded mailers and tape. Keep them in one box with a list of postage rates so you can ship the same day."],
    ["selling-thrift-flip", "Find one item to resell", 45, 90, 2, 2, "o", "Visit a thrift store with a $20 limit. Check sold prices on your phone before you buy anything.", NOT_LATE],
    ["selling-make-batch", "Make a small batch to sell", 60, 120, 2, 2, "h", "Make 5 of one simple thing you're good at. Work out the cost per item and price at about three times that."],
    ["selling-market-stall", "Rent a market stall", 180, 300, 3, 3, "o", "Book a table at a flea market or yard sale day. Price everything the night before and bring small change.", OUT_DAY],
  ],
  content: [
    ["content-reply-comments", "Reply to comments", 5, 10, 0, 1, "how", "Answer every comment on your last three posts. Note any question that could become its own post."],
    ["content-idea-list", "List 20 post ideas", 10, 15, 0, 1, "how", "Write down 20 ideas from questions people ask you. Don't judge them yet."],
    ["content-study-creator", "Study a creator you like", 15, 20, 0, 1, "hw", "Pick three of their best posts. Write down how each one opens and how long it runs."],
    ["content-script-short", "Script a 60-second video", 15, 20, 0, 1, "hw", "One hook line, one point, one example, one ending. Read it aloud and cut whatever drags."],
    ["content-film-takes", "Film one short video", 30, 45, 0, 2, "h", "Stand facing a window for light. Do three takes and keep the best one.", DAY],
    ["content-photo-set", "Shoot a photo set", 30, 60, 0, 2, "ho", "Pick one subject and take 20 photos from different angles. Choose the best 5 for one post."],
    ["content-edit-short", "Edit a short video", 30, 60, 0, 1, "h", "Cut the pauses, add captions, and get it under a minute.", { gear: ["computer"] }],
    ["content-batch-week", "Batch a week of posts", 60, 120, 0, 2, "h", "Write captions and make visuals for five posts in one sitting, then schedule them.", { gear: ["computer"] }],
    ["content-clip-mic", "Get a clip-on mic", 30, 45, 2, 1, "ho", "Buy a basic clip-on microphone. Record the same 30 seconds with and without it and compare."],
    ["content-light-setup", "Set up a simple light", 20, 30, 3, 1, "h", "Buy a small LED panel. Place it at 45 degrees to your face and test three heights on camera."],
  ],
  building: [
    ["build-one-sentence", "Define the project in one sentence", 5, 10, 0, 1, "how", "Who is it for, what does it do, and how will you know it worked? One sentence."],
    ["build-progress-log", "Write a progress log", 5, 10, 0, 1, "hw", "Write what you did since last time, what's blocking you, and the next small step."],
    ["build-smallest-version", "Cut it to the smallest version", 15, 20, 0, 1, "hw", "List every feature you want, then cross out all but the one you'd ship first."],
    ["build-paper-sketch", "Sketch it on paper", 15, 20, 0, 1, "how", "Draw the main screens or parts of your project with a pen. Rough boxes are enough."],
    ["build-talk-to-user", "Talk to a possible user", 20, 30, 0, 2, "how", "Ask one person how they deal with the problem today. Listen more than you pitch.", NOT_LATE],
    ["build-focus-session", "One focused build session", 45, 90, 0, 2, "hw", "Pick one task, set a 45-minute timer, and work only on that. Write the next step before you stop.", { gear: ["computer"] }],
    ["build-landing-page", "Make a landing page", 45, 90, 0, 2, "h", "One page: what it is, who it's for, and an email signup. Use a free site builder.", { gear: ["computer"] }],
    ["build-first-newsletter", "Send a first newsletter issue", 45, 60, 0, 1, "h", "Write 300 words on your topic and send it to whoever signed up, even if it's five people.", { gear: ["computer"] }],
    ["build-cafe-session", "Work on it at a café", 60, 120, 1, 2, "o", "Take your laptop or notebook to a café, buy a drink, and finish two tasks without checking your phone."],
    ["build-domain-name", "Buy a domain name", 15, 20, 2, 1, "hw", "Search a few names, pick one that's short and easy to spell, and register it for a year.", { gear: ["computer"] }],
    ["build-prototype-parts", "Buy parts for a rough prototype", 60, 120, 3, 2, "ho", "Buy the cheapest materials that let you make a working version of your physical product. Build it ugly first."],
  ],
};

export default rows;
