import type { Category, EventItem } from "@/types"
import { distanceFromOrigin, formatMiles } from "@/lib/geo"
import { addDays, formatShortDate, startOfDay, startOfWeek, toISODate } from "@/lib/dates"

export const photos = {
  park: "https://images.unsplash.com/photo-1785430914219-fb69a1959396?auto=format&fit=crop&w=1200&q=85",
  cafe: "https://images.unsplash.com/photo-1533068442674-af3f592ce2c7?auto=format&fit=crop&w=1200&q=85",
  jazz: "https://images.unsplash.com/photo-1590759723450-1cd421d8fdb9?auto=format&fit=crop&w=1200&q=85",
  bike: "https://images.unsplash.com/photo-1793165533902-dbdf8ea307eb?auto=format&fit=crop&w=1200&q=85",
  city: "https://images.unsplash.com/photo-1767755569525-d62c1e5422e6?auto=format&fit=crop&w=1200&q=85",
  bridge:
    "https://images.unsplash.com/photo-1779812208201-ae631b5f6ba9?auto=format&fit=crop&w=1200&q=85",
  sf: "https://images.unsplash.com/photo-1536644210562-b8adbbb6d2d7?auto=format&fit=crop&w=1200&q=85",
  street:
    "https://images.unsplash.com/photo-1690278289646-7e3a83eb198c?auto=format&fit=crop&w=1200&q=85",
}
type Photo = keyof typeof photos

export const CATEGORY_STYLE: Record<Category, { icon: string; color: string; photo: Photo }> = {
  "Food & Drinks": { icon: "♡", color: "#FFE69A", photo: "sf" },
  Music: { icon: "♫", color: "#C9B6FF", photo: "jazz" },
  Art: { icon: "◌", color: "#FFC5A1", photo: "street" },
  Outdoors: { icon: "✿", color: "#B8E8D0", photo: "park" },
  Nightlife: { icon: "★", color: "#FFB7CE", photo: "bridge" },
  Markets: { icon: "✦", color: "#FFE69A", photo: "cafe" },
  Wellness: { icon: "☁", color: "#BBDFFF", photo: "park" },
  Community: { icon: "♧", color: "#B8E8D0", photo: "street" },
  "Hidden Gems": { icon: "▣", color: "#FFB7CE", photo: "city" },
}

export const categories: ("All" | Category)[] = [
  "All",
  "Food & Drinks",
  "Music",
  "Art",
  "Outdoors",
  "Nightlife",
  "Markets",
  "Wellness",
  "Community",
  "Hidden Gems",
]

export const vibes = [
  "Cozy & Chill ☁",
  "Artsy Adventure ◌",
  "Foodie Day 🍓",
  "Main Character Energy ✦",
  "Outdoorsy 🌿",
  "Surprise Me ⚄",
]

/*
 * Demo dataset. Every event below is FICTIONAL sample content placed at a real
 * San Francisco location (coordinates are approximate). Dates are relative to
 * the current week so the demo always shows upcoming listings:
 *   week 0 = this week, dow 0 = Monday … 6 = Sunday.
 *
 * [id, week, dow, start, minutes, title, category, neighborhood, venue, lat, lng, price, description, photo?]
 */
type Row = [
  number, number, number, string, number, string, Category, string, string,
  number, number, string, string, Photo?,
]

const rows: Row[] = [
  // ── Week 0 ─────────────────────────────────────────────
  [9, 0, 0, "6:30 PM", 90, "Monday Night Bao Club", "Food & Drinks", "Inner Richmond", "Clement Street", 37.7829, -122.4646, "$18", "Fold, steam, and devour pillowy bao with a friendly home-cook host and a table of new friends."],
  [10, 0, 1, "7:00 AM", 60, "Sunrise Stairs Social", "Wellness", "Golden Gate Heights", "16th Avenue Tiled Steps", 37.7563, -122.4733, "Free", "A gentle climb up the mosaic steps, a stretch at the top, and the whole city waking up below you."],
  [11, 0, 1, "7:30 PM", 120, "Tiny Desk Tuesdays", "Music", "Hayes Valley", "Parlor Room (demo venue)", 37.7766, -122.4229, "$12", "Three songwriters, one cozy living-room stage, and a strict no-talking-during-the-ballads rule."],
  [12, 0, 2, "6:00 PM", 120, "Zine Swap & Sip", "Art", "Mission District", "Valencia Street", 37.7613, -122.4216, "Free", "Bring a zine, leave with three. Staplers, stickers, and sparkling lemonade provided."],
  [13, 0, 2, "8:00 PM", 120, "Karaoke in the Tenderloin", "Nightlife", "Tenderloin", "Larkin Street", 37.7842, -122.4176, "$", "Private-room karaoke with a pastel lighting rig and a binder of 9,000 songs. Duets encouraged."],
  [14, 0, 3, "5:30 PM", 90, "Golden Hour Crissy Field Walk", "Outdoors", "Presidio", "Crissy Field", 37.8039, -122.4648, "Free", "An easy flat stroll toward the bridge with a naturalist pointing out shorebirds and sea lions."],
  [15, 0, 3, "7:00 PM", 120, "Pixel Art Night School", "Art", "SoMa", "Yerba Buena Lane", 37.7850, -122.4021, "$22", "Learn to draw tiny 16×16 sprites of SF landmarks. Laptops provided, nostalgia included."],
  [8, 0, 4, "6:00 PM", 180, "Chinatown Night Market", "Nightlife", "Chinatown", "Grant Avenue", 37.7941, -122.4078, "Free", "Lanterns, late-night bites, local artists, and live performances fill the street for one sparkling evening.", "bridge"],
  [6, 0, 4, "7:30 PM", 150, "Indie Film Night at the Roxie", "Hidden Gems", "Mission District", "Roxie Theater", 37.7647, -122.4223, "$15", "Catch a surprising indie double feature, then stay for a casual conversation with local film lovers.", "city"],
  [16, 0, 4, "9:00 PM", 180, "Disco Roller Night", "Nightlife", "SoMa", "Folsom Street (demo rink)", 37.7769, -122.4111, "$20", "Rent pastel skates and glide under a mirror ball to seventies grooves. Wobblers welcome."],
  [2, 0, 5, "11:00 AM", 120, "Matcha & Makers Market", "Markets", "Hayes Valley", "Patricia's Green", 37.7764, -122.4241, "$", "Sip bright matcha while browsing ceramics, prints, tiny treasures, and handmade goods from local makers.", "cafe"],
  [1, 0, 5, "3:00 PM", 150, "Sunset Picnic at Dolores Park", "Outdoors", "Mission District", "Mission Dolores Park", 37.7596, -122.4269, "Free", "Pack a blanket and watch the city glow with a cozy community picnic, acoustic tunes, and spectacular skyline views.", "park"],
  [3, 0, 5, "8:00 PM", 120, "Jazz Night in the Mission", "Music", "Mission District", "Valencia & 20th", 37.7587, -122.4213, "$24", "An intimate evening of modern jazz, warm lights, and neighborly energy in a beloved Mission listening room.", "jazz"],
  [17, 0, 5, "9:00 AM", 90, "Bernal Hill Dog Parade", "Community", "Bernal Heights", "Bernal Heights Park", 37.7432, -122.4142, "Free", "Costumed pups, a tiny marching kazoo band, and the best 360° view in the city."],
  [4, 0, 6, "10:00 AM", 120, "Pottery & Pastries Workshop", "Art", "Inner Richmond", "Clement Street Studio", 37.7835, -122.4610, "$48", "Shape a small keepsake by hand while sharing flaky pastries and tea in a sunlit neighborhood studio.", "street"],
  [7, 0, 6, "11:30 AM", 120, "Ferry Building Food Crawl", "Food & Drinks", "Embarcadero", "Ferry Building", 37.7955, -122.3937, "$$", "Taste your way through iconic stalls and tucked-away counters with a playful self-guided tasting card.", "sf"],
  [5, 0, 6, "1:00 PM", 150, "Golden Gate Park Bike Adventure", "Outdoors", "Golden Gate Park", "JFK Promenade", 37.7712, -122.4655, "$18", "A breezy, beginner-friendly ride through gardens, quiet paths, and the prettiest corners of Golden Gate Park.", "bike"],
  [18, 0, 6, "5:00 PM", 90, "Sound Bath at the Conservatory Lawn", "Wellness", "Golden Gate Park", "Conservatory of Flowers lawn", 37.7720, -122.4602, "$15", "Lie back on the grass while crystal bowls hum and the fog rolls in like a soft blanket."],

  // ── Week 1 ─────────────────────────────────────────────
  [19, 1, 0, "7:00 PM", 90, "Trivia at the Fog Lounge", "Nightlife", "Outer Sunset", "Judah Street", 37.7608, -122.5040, "Free", "Six rounds of very San Francisco trivia. Bonus points for knowing every Muni line by heart."],
  [20, 1, 1, "6:00 PM", 120, "Dumpling Folding Class", "Food & Drinks", "Chinatown", "Waverly Place", 37.7937, -122.4067, "$35", "Learn three classic folds from a grandmother-approved instructor, then eat every single one."],
  [21, 1, 1, "7:30 PM", 90, "Poetry Under String Lights", "Community", "North Beach", "Jack Kerouac Alley", 37.7976, -122.4065, "Free", "An open mic in the city's most literary alley. Sign up with a pencil, leave with a new favorite poet."],
  [22, 1, 2, "12:00 PM", 60, "Lunchtime Salesforce Park Yoga", "Wellness", "SoMa", "Salesforce Park", 37.7897, -122.3966, "Free", "A breezy all-levels flow five stories above the street, surrounded by gardens and city views."],
  [23, 1, 2, "7:00 PM", 120, "Vinyl Listening Party", "Music", "Lower Haight", "Haight Street (demo shop)", 37.7718, -122.4310, "$10", "One perfect album played front to back on a fancy hi-fi. Phones in pockets, ears wide open."],
  [24, 1, 3, "6:00 PM", 120, "Thursday Night Art Walk", "Art", "Union Square", "Geary Street galleries", 37.7870, -122.4080, "Free", "Hop between pocket galleries with a pastel map, free sparkling water, and a few surprise artist talks."],
  [25, 1, 3, "8:30 PM", 120, "Bay Lights Rooftop Social", "Nightlife", "SoMa", "Rincon Hill rooftop (demo)", 37.7869, -122.3925, "$25", "Mocktails, cocktails, and a front-row view of the Bay Bridge twinkling to life."],
  [26, 1, 4, "5:00 PM", 120, "Fort Mason Night Food Trucks", "Food & Drinks", "Marina", "Fort Mason Center", 37.8063, -122.4314, "$$", "A rotating circle of food trucks, picnic tables by the water, and a DJ playing sunset-friendly tunes."],
  [27, 1, 4, "7:00 PM", 120, "Exploratorium After Dark", "Hidden Gems", "Embarcadero", "Pier 15", 37.8017, -122.3973, "$$", "Grown-up science night: fog machines, light tables, and very satisfying experiments."],
  [28, 1, 4, "9:30 PM", 150, "Cumbia on Mission", "Nightlife", "Mission District", "Mission Street", 37.7525, -122.4183, "$15", "A joyful live cumbia band and a dance floor that fills up fast. No experience required, just good shoes."],
  [29, 1, 5, "8:00 AM", 120, "Ocean Beach Cleanup & Coffee", "Community", "Outer Sunset", "Ocean Beach", 37.7594, -122.5107, "Free", "Gloves, buckets, and good company, followed by free pour-overs from a neighborhood café cart."],
  [30, 1, 5, "10:00 AM", 180, "Alemany Flea Hunt", "Markets", "Bernal Heights", "Alemany Boulevard", 37.7380, -122.4110, "Free", "Vintage cameras, mid-century lamps, and one very mysterious taxidermy owl. Haggling encouraged."],
  [31, 1, 5, "1:00 PM", 120, "Mission Mural Walk", "Art", "Mission District", "Balmy Alley", 37.7522, -122.4124, "$20", "A local muralist walks you through the stories behind the Mission's most vibrant alley art."],
  [32, 1, 5, "7:00 PM", 120, "Twin Peaks Stargazing", "Outdoors", "Twin Peaks", "Twin Peaks summit", 37.7544, -122.4477, "Free", "Telescopes, cocoa, and a friendly amateur astronomer — if the fog cooperates, bring layers either way."],
  [33, 1, 6, "10:00 AM", 120, "Japantown Mochi Morning", "Food & Drinks", "Japantown", "Japan Center", 37.7854, -122.4295, "$28", "Pound, shape, and fill your own mochi, then wander the mall for stationery and plushies."],
  [34, 1, 6, "12:00 PM", 120, "Stern Grove Picnic Concert", "Music", "Parkside", "Stern Grove", 37.7357, -122.4774, "Free", "Eucalyptus shade, blankets on the lawn, and a brass band that is somehow both cozy and very loud."],
  [35, 1, 6, "3:00 PM", 120, "Botanical Garden Sketch Club", "Art", "Golden Gate Park", "SF Botanical Garden", 37.7670, -122.4690, "$", "Bring a sketchbook (or borrow one) and draw ferns, magnolias, and very photogenic succulents."],

  // ── Week 2 ─────────────────────────────────────────────
  [36, 2, 0, "6:30 PM", 90, "Run Club: Embarcadero 5K", "Wellness", "Embarcadero", "Ferry Building plaza", 37.7955, -122.3940, "Free", "A chatty, no-drop 5K along the water with a pace group for everyone, ending in stretches by the clock tower."],
  [37, 2, 1, "7:00 PM", 120, "Board Game Café Night", "Community", "Inner Sunset", "Irving Street", 37.7640, -122.4663, "$8", "Hundreds of games, friendly game gurus, and the best grilled cheese ever served on a dice-shaped plate."],
  [38, 2, 2, "6:00 PM", 90, "Natural Wine 101", "Food & Drinks", "NoPa", "Divisadero Street", 37.7770, -122.4380, "$40", "A relaxed tasting of five funky bottles with a sommelier who promises zero snobbery."],
  [39, 2, 2, "8:00 PM", 120, "Indie Pop at the Chapel", "Music", "Mission District", "Valencia Street hall", 37.7605, -122.4212, "$22", "Shimmery guitars, glitter on every cheek, and an encore everyone pretends not to expect."],
  [40, 2, 3, "6:30 PM", 120, "Pressed Flower Workshop", "Art", "Noe Valley", "24th Street", 37.7515, -122.4320, "$38", "Arrange dried blooms into a tiny framed keepsake while the instructor shares wildflower trivia."],
  [41, 2, 3, "8:00 PM", 90, "Comedy in a Laundromat", "Hidden Gems", "Lower Haight", "Haight Street laundromat", 37.7716, -122.4330, "$", "Stand-up between the dryers. Yes, you can do a load during the show."],
  [42, 2, 4, "5:30 PM", 120, "Castro Twilight History Walk", "Community", "Castro", "Harvey Milk Plaza", 37.7626, -122.4352, "$15", "Stories of the neighborhood's activists, artists, and icons, told by a longtime resident guide."],
  [43, 2, 4, "8:00 PM", 180, "Fog City Silent Disco", "Nightlife", "Marina", "Marina Green", 37.8065, -122.4410, "$20", "Three DJ channels, glowing headphones, and a crowd dancing in total silence by the water."],
  [44, 2, 4, "9:00 PM", 120, "Speakeasy Piano Night", "Music", "North Beach", "Columbus Avenue (hidden door)", 37.7988, -122.4075, "$18", "Find the bookshelf door, whisper the password on your ticket, and settle in for ragtime and requests."],
  [45, 2, 5, "9:00 AM", 180, "Lands End Labyrinth Hike", "Outdoors", "Outer Richmond", "Lands End Trail", 37.7802, -122.5110, "Free", "Cypress tunnels, shipwreck lookouts, and the hidden stone labyrinth on the cliffs."],
  [46, 2, 5, "11:00 AM", 180, "Fort Mason Craft Fair", "Markets", "Marina", "Fort Mason Center", 37.8055, -122.4320, "Free", "Over sixty makers selling jewelry, prints, candles, and plush toys you definitely need."],
  [47, 2, 5, "2:00 PM", 120, "Palace of Fine Arts Swan Picnic", "Outdoors", "Marina", "Palace of Fine Arts", 37.8029, -122.4484, "Free", "Snacks by the lagoon, a borrowed croquet set, and the most dramatic rotunda in town."],
  [48, 2, 5, "7:30 PM", 120, "Drag Brunch… at Dinner", "Nightlife", "Castro", "Castro Street", 37.7609, -122.4350, "$45", "All the glamour of a drag brunch, served at a civilized hour with bottomless fries."],
  [49, 2, 6, "10:00 AM", 120, "Spreckels Lake Model Boat Regatta", "Hidden Gems", "Golden Gate Park", "Spreckels Lake", 37.7705, -122.4970, "Free", "Tiny remote-control sailboats race across the lake. Cheer loudly; pick a favorite captain."],
  [50, 2, 6, "11:00 AM", 120, "Dim Sum Crawl", "Food & Drinks", "Outer Richmond", "Geary Boulevard", 37.7805, -122.4800, "$$", "Three beloved dim sum spots, one rolling cart of opinions, and a lot of har gow."],
  [51, 2, 6, "4:00 PM", 90, "Golden Hour Tai Chi", "Wellness", "North Beach", "Washington Square", 37.8008, -122.4100, "Free", "Join a slow, peaceful practice in front of Saints Peter and Paul as the afternoon light turns golden."],

  // ── Week 3 ─────────────────────────────────────────────
  [52, 3, 0, "7:00 PM", 120, "Knit & Natter", "Community", "Glen Park", "Diamond Street", 37.7340, -122.4330, "Free", "Bring your yarn (or learn from scratch) and gossip gently among the coziest crafters in town."],
  [53, 3, 1, "6:30 PM", 90, "Taco Tuesday Taste-Off", "Food & Drinks", "Mission District", "24th Street", 37.7525, -122.4140, "$", "Vote for the neighborhood's best al pastor with a punch card and a very serious scoring sheet."],
  [54, 3, 2, "7:00 PM", 120, "Bluegrass Jam Session", "Music", "Bernal Heights", "Cortland Avenue", 37.7390, -122.4160, "Free", "Fiddles, banjos, and a circle of musicians who'll happily teach you a chord or two."],
  [55, 3, 2, "6:00 PM", 120, "Museum Late Night", "Art", "SoMa", "Third Street museum block", 37.7857, -122.4011, "$$", "Galleries stay open late with DJs, sketching stations, and pop-up talks in front of favorite works."],
  [56, 3, 3, "7:00 AM", 60, "Cold Plunge at Aquatic Park", "Wellness", "Fisherman's Wharf", "Aquatic Park Cove", 37.8070, -122.4230, "Free", "A brave, brisk dip with a friendly swim club. Towels, cheers, and hot cocoa waiting on the sand."],
  [57, 3, 3, "8:00 PM", 120, "Neon Arcade Bar Night", "Nightlife", "Mission District", "Valencia Street arcade (demo)", 37.7650, -122.4220, "$", "Retro cabinets, a pinball tournament, and a leaderboard just begging for your initials."],
  [58, 3, 4, "5:00 PM", 180, "Dogpatch First Friday", "Art", "Dogpatch", "Third & 22nd", 37.7579, -122.3880, "Free", "Warehouse studios swing their doors open for art, snacks, and live screen-printing."],
  [59, 3, 4, "7:30 PM", 120, "Lantern Making Workshop", "Hidden Gems", "Japantown", "Peace Plaza", 37.7852, -122.4300, "$30", "Craft a paper lantern from scratch, then join a tiny glowing procession around the plaza."],
  [60, 3, 4, "9:00 PM", 180, "Synthwave Skate Night", "Nightlife", "Mission Bay", "Mission Bay waterfront (demo)", 37.7700, -122.3880, "$22", "Neon wheels, a synthwave DJ, and a skate rink overlooking the bay."],
  [61, 3, 5, "9:00 AM", 120, "Presidio Forest Bathing", "Wellness", "Presidio", "Presidio Main Post", 37.8000, -122.4580, "$12", "A slow, sensory walk through cypress groves with a guide who'll make you notice every leaf."],
  [62, 3, 5, "10:00 AM", 240, "Treasure Island Flea", "Markets", "Treasure Island", "Treasure Island", 37.8230, -122.3700, "$", "Vintage finds, global street food, and the most underrated skyline view in the Bay."],
  [63, 3, 5, "1:00 PM", 120, "Coit Tower Parrot Watch", "Hidden Gems", "Telegraph Hill", "Greenwich Steps", 37.8024, -122.4058, "Free", "Climb the garden stairs with a birder to spot the famous wild parrots of Telegraph Hill."],
  [64, 3, 5, "8:00 PM", 120, "Bayview Soul Night", "Music", "Bayview", "Third Street", 37.7300, -122.3920, "$15", "A live soul band, a crowd that dances like nobody's watching, and peach cobbler at intermission."],
  [65, 3, 6, "10:00 AM", 180, "Lake Merced Paddle", "Outdoors", "Lake Merced", "Lake Merced boathouse", 37.7270, -122.4930, "$35", "Calm-water kayaking with beginner lessons, quiet coves, and a resident family of ducks."],
  [66, 3, 6, "12:00 PM", 120, "Excelsior Street Food Fair", "Food & Drinks", "Excelsior", "Mission & Geneva", 37.7160, -122.4390, "Free", "A neighborhood block party with pupusas, lumpia, live music, and a bouncy castle for grown-ups."],
  [67, 3, 6, "3:00 PM", 90, "Alamo Square Kite Social", "Community", "Alamo Square", "Alamo Square Park", 37.7764, -122.4346, "Free", "Fly a kite in front of the Painted Ladies. Spare kites and string-untangling help available."],

  // ── Extra variety across weeks ─────────────────────────
  [68, 0, 2, "7:00 AM", 60, "Sunrise Swim at Mission Bay", "Wellness", "Mission Bay", "Mission Bay pool (demo)", 37.7680, -122.3877, "$10", "Laps before work in a heated outdoor pool with a view of the cranes and the bay."],
  [69, 1, 3, "12:00 PM", 60, "Pop-up Bookshop in a Phone Booth", "Hidden Gems", "Russian Hill", "Polk Street", 37.7960, -122.4210, "Free", "A tiny lending library squeezed into a vintage phone booth. Take a book, leave a note."],
  [70, 2, 1, "6:00 PM", 120, "Potrero Hill Supper Club", "Food & Drinks", "Potrero Hill", "18th Street", 37.7613, -122.4010, "$55", "A long-table dinner with strangers who'll be friends by dessert. Seasonal menu, chef's choice."],
  [71, 3, 0, "6:00 PM", 120, "Tenderloin Community Garden Night", "Community", "Tenderloin", "Ellis Street garden", 37.7849, -122.4146, "Free", "Plant herbs, swap seedlings, and share a potluck in one of the city's greenest secret corners."],
  [72, 2, 0, "7:30 PM", 90, "Open Mic Jazz Jam", "Music", "Fillmore", "Fillmore Street", 37.7840, -122.4330, "Free", "Sit in with the house trio or just listen — the Fillmore's jazz spirit, alive on a Monday."],
  // ── Weekend variety for vibe-based planning (all fictional demo events) ──
  [73, 0, 5, "10:00 AM", 120, "Valencia Bookshop Crawl & Cocoa", "Hidden Gems", "Mission District", "Valencia Street bookshops", 37.7570, -122.4210, "Free", "Wander three indie bookshops with a cocoa punch card and a staff-picks scavenger list."],
  [74, 0, 5, "8:30 AM", 60, "Slow Coffee Tasting", "Food & Drinks", "Hayes Valley", "Hayes Street café (demo)", 37.7762, -122.4260, "$12", "Taste three single-origin pour-overs side by side while a barista explains what makes each one sing."],
  [75, 0, 5, "1:00 PM", 120, "Open Studios Saturday", "Art", "Dogpatch", "Minnesota Street studios", 37.7545, -122.3898, "Free", "Peek into working artist studios, chat with painters and printmakers, and leave with a tiny zine."],
  [76, 0, 5, "10:30 AM", 90, "Brunch Club: Mission Edition", "Food & Drinks", "Mission District", "Mission brunch spot (demo)", 37.7599, -122.4148, "$$", "Chilaquiles, guava pastries, and a long table of new brunch buddies."],
  [77, 0, 5, "4:30 PM", 90, "Golden Gate Bridge Sunset Walk", "Outdoors", "Presidio", "Golden Gate Bridge Welcome Center", 37.8078, -122.4750, "Free", "Walk out onto the bridge as the sun drops behind the headlands—bring a jacket and your best camera."],
  [78, 0, 5, "12:30 PM", 60, "Painted Ladies Photo Stroll", "Hidden Gems", "Alamo Square", "Alamo Square Park", 37.7762, -122.4330, "Free", "A photographer's tour of the most famous Victorians in town, with tips for the perfect postcard shot."],
  [79, 0, 5, "8:00 AM", 120, "Mount Sutro Forest Loop", "Outdoors", "Cole Valley", "Mount Sutro trailhead", 37.7580, -122.4570, "Free", "A mossy, foggy loop through eucalyptus groves right in the middle of the city."],
  [80, 0, 6, "9:30 AM", 90, "Café Crossword Club", "Community", "Inner Sunset", "Irving Street café (demo)", 37.7636, -122.4660, "Free", "Team up on the Sunday crossword over lattes and banana bread. Pencils provided, erasers essential."],
  [81, 0, 6, "2:30 PM", 60, "Japanese Tea Garden Tea Hour", "Wellness", "Golden Gate Park", "Japanese Tea Garden", 37.7701, -122.4703, "$12", "Green tea and rice crackers beside koi ponds and a very photogenic drum bridge."],
  [82, 0, 6, "11:00 AM", 120, "Museum Sketch Tour", "Art", "Golden Gate Park", "Music Concourse museum (demo)", 37.7715, -122.4687, "$$", "A guided gallery walk with sketch breaks in front of three favorite pieces."],
  [83, 0, 6, "9:00 AM", 90, "Inner Richmond Bakery Hop", "Food & Drinks", "Inner Richmond", "Clement Street bakeries", 37.7800, -122.4640, "$", "Egg tarts, pineapple buns, and a croissant detour across four neighborhood bakeries."],
  [84, 0, 6, "4:00 PM", 90, "Russian Hill Views & Crooked Street", "Hidden Gems", "Russian Hill", "Lombard Street", 37.8021, -122.4187, "Free", "Hydrangeas, hidden stairways, and sweeping bay views from the top of the crookedest street."],
  [85, 0, 6, "8:30 AM", 120, "Baker Beach Tidepool Walk", "Outdoors", "Presidio", "Baker Beach", 37.7936, -122.4836, "Free", "Low-tide exploring with bridge views. Anemones, crabs, and a very good sea breeze."],
  [86, 1, 5, "3:30 PM", 90, "Fog & Flannel Reading Hour", "Community", "Bernal Heights", "Cortland Avenue bookshop", 37.7395, -122.4155, "Free", "Bring a book, grab a blanket, and read alongside neighbors while the fog rolls over the hill."],
  [87, 1, 5, "5:30 PM", 90, "Latte Art Throwdown", "Food & Drinks", "Hayes Valley", "Hayes Valley café (demo)", 37.7768, -122.4235, "$", "Baristas battle with milk-foam swans and hearts while the crowd votes with stickers."],
  [88, 1, 5, "10:30 AM", 120, "Asian Art Museum Saturday", "Art", "Civic Center", "Civic Center museum", 37.7802, -122.4160, "$$", "A gentle tour through jade, ceramics, and contemporary installations, ending with a hands-on brush lesson."],
  [89, 1, 5, "10:00 AM", 90, "NoPa Brunch & Pastry Flight", "Food & Drinks", "NoPa", "Divisadero Street", 37.7753, -122.4376, "$$", "Ricotta pancakes plus a flight of three mini pastries—because choosing is hard."],
  [90, 1, 5, "2:30 PM", 120, "Cable Car Joyride & Waterfront Treats", "Hidden Gems", "Fisherman's Wharf", "Hyde Street cable car turnaround", 37.8059, -122.4229, "$", "Hang off the side of a cable car (safely!) and end with hot chocolate by the water."],
  [91, 1, 5, "11:30 AM", 120, "Batteries to Bluffs Trail", "Outdoors", "Presidio", "Batteries to Bluffs trailhead", 37.7990, -122.4810, "Free", "Steep, wild, and gorgeous: cliffside stairs down to secret beaches below the bridge."],
  [92, 1, 6, "9:00 AM", 90, "Sunday Pancake Social", "Food & Drinks", "Noe Valley", "24th Street diner (demo)", 37.7510, -122.4330, "$", "Fluffy stacks, a syrup flight, and the coziest booths in Noe Valley."],
  [93, 1, 6, "3:30 PM", 60, "Quiet Hour at the Conservatory", "Wellness", "Golden Gate Park", "Conservatory of Flowers", 37.7720, -122.4602, "$", "A hushed walk through the warm, misty greenhouse—orchids, giant lily pads, and zero phones."],
  [94, 1, 6, "4:00 PM", 120, "Ceramics Pop-up Market", "Markets", "Mission District", "Mission warehouse (demo)", 37.7607, -122.4135, "Free", "Mugs, bud vases, and tiny ceramic frogs from twenty local potters."],
  [95, 1, 6, "4:30 PM", 90, "Sutro Baths Golden Hour", "Outdoors", "Outer Richmond", "Sutro Baths ruins", 37.7804, -122.5138, "Free", "Explore the ocean-side ruins and the little sea cave as the light turns gold."],
  [96, 1, 6, "9:30 AM", 150, "Crissy Field Bike Loop", "Outdoors", "Marina", "Crissy Field", 37.8030, -122.4560, "$18", "Rent a bike and cruise the flat waterfront path toward the bridge, with a pastry stop at the end."],
  [97, 1, 6, "11:00 AM", 90, "Rooftop Brunch with a View", "Food & Drinks", "SoMa", "SoMa rooftop (demo)", 37.7860, -122.4000, "$$$", "Mimosas, skyline views, and a brunch spread worthy of its own photoshoot."],
  [98, 2, 5, "1:00 PM", 60, "Cat Café Cuddle Hour", "Hidden Gems", "Mission District", "Mission cat café (demo)", 37.7640, -122.4215, "$20", "An hour of purring lap cats and oat lattes. Adoptable kitties included."],
  [99, 2, 5, "4:00 PM", 90, "Tea & Tiny Paintings", "Art", "Japantown", "Japantown studio (demo)", 37.7855, -122.4300, "$30", "Paint a palm-sized watercolor while sipping hojicha—perfect for absolute beginners."],
  [100, 2, 5, "12:30 PM", 90, "Yerba Buena Gallery Hop", "Art", "SoMa", "Yerba Buena gardens", 37.7853, -122.4025, "Free", "Four galleries, one walking map, and a free gallery-guide sticker sheet."],
  [101, 2, 5, "8:30 AM", 60, "Dogpatch Croissant Morning", "Food & Drinks", "Dogpatch", "Dogpatch bakery (demo)", 37.7600, -122.3890, "$", "Watch the lamination magic happen, then eat a croissant fresh from the oven."],
  [102, 2, 5, "7:00 AM", 90, "Twin Peaks Sunrise Photo Walk", "Outdoors", "Twin Peaks", "Twin Peaks summit", 37.7544, -122.4477, "Free", "Catch the city glowing pink at dawn with a pro photographer and a thermos of coffee."],
  [103, 2, 5, "5:00 PM", 120, "Wharf Seafood Crawl", "Food & Drinks", "Fisherman's Wharf", "Jefferson Street stalls", 37.8080, -122.4177, "$$", "Clam chowder in a bread bowl, crab cocktails, and sea lion serenades."],
  [104, 2, 6, "1:00 PM", 120, "Slow Sunday Board Games", "Community", "Inner Sunset", "Irving Street game café", 37.7645, -122.4650, "$", "A lazy afternoon of cozy co-op games, grilled cheese, and very competitive cribbage."],
  [105, 2, 6, "2:00 PM", 120, "Legion of Honor Golden Hour", "Art", "Lincoln Park", "Lincoln Park museum", 37.7845, -122.5008, "$$", "Classic paintings, a dramatic courtyard, and a sunset walk along the cliffs afterward."],
  [106, 2, 6, "5:30 PM", 90, "Clement Street Noodle Hunt", "Food & Drinks", "Inner Richmond", "Clement Street", 37.7830, -122.4690, "$$", "Hand-pulled noodles, spicy wontons, and a group vote for the slurpiest bowl."],
  [107, 2, 6, "6:00 PM", 150, "Ocean Beach Bonfire & S'mores", "Outdoors", "Outer Sunset", "Ocean Beach fire rings", 37.7700, -122.5110, "Free", "Toast marshmallows in the fire rings as the waves roll in. Blankets strongly encouraged."],
  [108, 2, 6, "8:30 AM", 120, "Glen Canyon Creek Hike", "Outdoors", "Glen Park", "Glen Canyon Park", 37.7400, -122.4410, "Free", "A rocky canyon trail with a real creek, wildflowers, and the occasional red-tailed hawk."],
  [109, 2, 6, "1:00 PM", 120, "Haight Street Vintage Hunt", "Markets", "Haight-Ashbury", "Haight Street", 37.7700, -122.4470, "$$", "Hunt for the perfect seventies jacket across the Haight's best vintage racks."],
  [110, 3, 5, "3:00 PM", 90, "Fireside Cocoa & Crosswords", "Food & Drinks", "Outer Sunset", "Outer Sunset café (demo)", 37.7630, -122.5000, "$", "A fireplace, a mug of cocoa, and a stack of puzzles. That's the whole plan."],
  [111, 3, 5, "10:30 AM", 120, "Letterpress Card Workshop", "Art", "Mission District", "Mission print shop (demo)", 37.7590, -122.4150, "$40", "Set lead type by hand and print a stack of greeting cards on a vintage press."],
  [112, 3, 5, "8:00 AM", 120, "Ferry Plaza Market Breakfast", "Markets", "Embarcadero", "Ferry Plaza", 37.7955, -122.3935, "Free", "Graze the farmers market stalls—peaches, pastries, and the best breakfast burritos by the bay."],
  [113, 3, 5, "4:30 PM", 90, "Tiled Steps & Ocean Views", "Hidden Gems", "Golden Gate Heights", "16th Avenue Tiled Steps", 37.7563, -122.4733, "Free", "Climb the mosaic stairway and continue to Grandview Park for a 360° sunset."],
  [114, 3, 5, "12:00 PM", 120, "Embarcadero Waterfront Ride", "Outdoors", "Embarcadero", "Embarcadero promenade", 37.7990, -122.3970, "$20", "A breezy bike ride along the piers, past the Bay Bridge and the ballpark."],
  [115, 3, 5, "6:00 PM", 120, "Little Italy Dinner & Gelato", "Food & Drinks", "North Beach", "Columbus Avenue", 37.7990, -122.4085, "$$", "Handmade pasta, a candlelit table, and a gelato stroll under the North Beach lights."],
  [116, 3, 6, "1:30 PM", 90, "Sunday Bookshop & Brew", "Hidden Gems", "Cole Valley", "Cole Street bookshop", 37.7660, -122.4500, "Free", "Browse used paperbacks with a chai in hand in one of the city's sleepiest corners."],
  [117, 3, 6, "11:30 AM", 120, "Museum Sunday Sketch Session", "Art", "SoMa", "Third Street museum", 37.7857, -122.4011, "$$", "Draw from modern masterpieces with a guided prompt card—no talent required."],
  [118, 3, 6, "9:30 AM", 90, "Dim Sum & Dumpling Brunch", "Food & Drinks", "Chinatown", "Stockton Street", 37.7950, -122.4060, "$$", "Push-cart dim sum, soup dumplings, and a pot of jasmine tea for the table."],
  [119, 3, 6, "5:00 PM", 90, "Pier 39 Sea Lions at Sunset", "Hidden Gems", "Fisherman's Wharf", "Pier 39", 37.8087, -122.4098, "Free", "Watch the sea lions bark and flop around as the sky turns cotton-candy pink."],
  [120, 3, 6, "8:00 AM", 120, "Mount Davidson Summit Hike", "Outdoors", "Miraloma Park", "Mount Davidson", 37.7383, -122.4537, "Free", "A short, steep climb through the forest to the highest point in San Francisco."],
  // ── Indoor depth so every vibe still works on rainy weekends (fictional demo events) ──
  [121, 0, 5, "11:00 AM", 90, "Bouldering Basics", "Wellness", "Dogpatch", "Dogpatch climbing gym (demo)", 37.7565, -122.3905, "$25", "Learn to read routes and fall gracefully on squishy mats—rain or shine."],
  [122, 0, 5, "6:30 PM", 120, "Tiki Night in a Hotel Lagoon", "Nightlife", "Nob Hill", "Nob Hill hotel lounge (demo)", 37.7924, -122.4100, "$$", "Indoor thunderstorms, a floating band, and pineapple everything. Very main character."],
  [123, 0, 6, "1:00 PM", 150, "Rainforest Dome & Planetarium", "Hidden Gems", "Golden Gate Park", "Music Concourse science museum", 37.7699, -122.4661, "$$$", "Butterflies in a four-story rainforest, a living roof, and a dreamy planetarium show."],
  [124, 0, 6, "3:30 PM", 90, "Antique Arcade Afternoon", "Hidden Gems", "Fisherman's Wharf", "Pier 45 arcade", 37.8094, -122.4159, "$", "Coin-op fortune tellers and hand-cranked peep shows from a century ago."],
  [125, 1, 5, "9:00 AM", 90, "Aquarium Tunnel Morning", "Hidden Gems", "Fisherman's Wharf", "Pier 39 aquarium", 37.8087, -122.4098, "$$", "Walk through glass tunnels while sharks and rays glide overhead."],
  [126, 1, 5, "7:00 PM", 120, "Sky Lounge Sunset Mocktails", "Nightlife", "Union Square", "Union Square sky lounge (demo)", 37.7880, -122.4100, "$$", "Floor-to-ceiling windows, glittering city lights, and a very photogenic mocktail menu."],
  [127, 1, 6, "2:00 PM", 90, "Indoor Climbing & Smoothies", "Wellness", "Mission District", "Mission climbing gym (demo)", 37.7650, -122.4170, "$25", "Top-rope your first wall, then refuel at the smoothie bar."],
  [128, 1, 6, "12:30 PM", 90, "Grand Hotel High Tea", "Food & Drinks", "Union Square", "Union Square hotel tea room (demo)", 37.7890, -122.4090, "$$$", "Tiered scones, tiny sandwiches, and pinkies-up elegance under a stained-glass dome."],
  [129, 2, 5, "10:00 AM", 120, "Science Museum Nature Lab", "Hidden Gems", "Golden Gate Park", "Music Concourse science museum", 37.7699, -122.4661, "$$$", "Albino alligators, a coral reef, and touchable tide pools—nature, but dry."],
  [130, 2, 5, "2:30 PM", 90, "Beat Poetry Bookstore Tour", "Art", "North Beach", "Columbus Avenue bookstore", 37.7976, -122.4065, "$15", "Climb the creaky stairs of a legendary bookstore and hear the stories of the Beats."],
  [131, 2, 6, "11:00 AM", 90, "Bouldering Social", "Wellness", "SoMa", "SoMa climbing gym (demo)", 37.7740, -122.4060, "$25", "Friendly problems, chalky high-fives, and a post-climb pretzel."],
  [132, 2, 6, "4:00 PM", 150, "Movie Palace Sing-Along", "Music", "Castro", "Castro Street movie palace", 37.7620, -122.4348, "$20", "A sing-along screening with a live organist and a very enthusiastic crowd."],
  [133, 3, 5, "9:30 AM", 120, "Tinkering Studio Morning", "Hidden Gems", "Embarcadero", "Pier 15", 37.8017, -122.3973, "$$", "Build marble runs and wind sculptures in a hands-on maker studio."],
  [134, 3, 5, "5:30 PM", 90, "Hilltop Sky Bar Views", "Nightlife", "Nob Hill", "Nob Hill sky bar (demo)", 37.7915, -122.4100, "$$", "A 19th-floor lounge with 360° views—the bridges light up right on cue."],
  [135, 3, 6, "10:30 AM", 90, "Indoor Rock Climbing Intro", "Wellness", "Dogpatch", "Dogpatch climbing gym (demo)", 37.7565, -122.3905, "$25", "A beginner class with harness, shoes, and a patient coach included."],
  [136, 3, 6, "1:00 PM", 120, "Cozy Cinema Matinee", "Hidden Gems", "Mission District", "Valencia Street cinema", 37.7647, -122.4223, "$15", "A classic double feature with blankets, popcorn, and a very old cinema cat."],
  [137, 0, 5, "2:00 PM", 120, "Watercolor & Tea Afternoon", "Art", "Hayes Valley", "Hayes Valley studio (demo)", 37.7760, -122.4250, "$35", "Paint a little SF skyline in watercolor while sipping jasmine tea."],
  [138, 0, 5, "3:30 PM", 60, "Glasshouse Rainforest Walk", "Wellness", "Golden Gate Park", "Conservatory of Flowers", 37.7720, -122.4602, "$", "Humid, green, and blissfully dry: giant ferns and orchids under a glass dome."],
  [139, 0, 6, "4:00 PM", 90, "Indoor Surf Session", "Wellness", "SoMa", "SoMa surf simulator (demo)", 37.7750, -122.4040, "$40", "Catch an endless wave on a surf simulator—wetsuits provided, sharks not included."],
  [140, 1, 5, "1:00 PM", 120, "Stained Glass Mini Workshop", "Art", "Mission District", "Mission glass studio (demo)", 37.7620, -122.4180, "$45", "Cut, foil, and solder a tiny suncatcher to hang in your window."],
  [141, 1, 5, "6:00 PM", 90, "Climbing Night & Pizza", "Wellness", "Dogpatch", "Dogpatch climbing gym (demo)", 37.7565, -122.3905, "$25", "An after-dark climbing session that ends, as all good climbs do, with pizza."],
  [142, 1, 6, "11:00 AM", 120, "Printmaking Open Studio", "Art", "Dogpatch", "Dogpatch print studio (demo)", 37.7550, -122.3895, "$30", "Carve a linocut stamp and print a set of postcards to mail to friends."],
  [143, 1, 6, "4:00 PM", 90, "Jellyfish Gallery Visit", "Hidden Gems", "Fisherman's Wharf", "Pier 39 aquarium", 37.8087, -122.4098, "$$", "Glowing moon jellies drifting in the dark—oddly the most calming thing in the city."],
  [144, 2, 5, "7:00 PM", 90, "Bouldering After Dark", "Wellness", "SoMa", "SoMa climbing gym (demo)", 37.7740, -122.4060, "$25", "Late-night climbing with a DJ, chalk clouds, and new friends."],
  [145, 2, 6, "10:00 AM", 120, "Knitting & Cocoa Corner", "Community", "Noe Valley", "24th Street yarn shop", 37.7515, -122.4320, "Free", "Learn a scarf stitch with cocoa in hand in the coziest yarn shop around."],
  [146, 2, 6, "1:30 PM", 120, "Exploratorium Sunday Lab", "Hidden Gems", "Embarcadero", "Pier 15", 37.8017, -122.3973, "$$", "Fog bridges, wave tanks, and a tactile dome—the outdoors, reimagined indoors."],
  [147, 3, 5, "1:00 PM", 90, "Holiday Cookie Decorating", "Food & Drinks", "Bernal Heights", "Cortland Avenue bakery", 37.7390, -122.4160, "$25", "Ice a tray of gingerbread SF landmarks and take them home in a cute box."],
  [148, 3, 5, "3:00 PM", 90, "Holiday Climbing Jam", "Wellness", "Mission District", "Mission climbing gym (demo)", 37.7650, -122.4170, "$25", "Festive routes, ugly-sweater bonus points, and hot cider at the top."],
  [149, 3, 6, "3:00 PM", 120, "Ramen Pop-up & Zine Fair", "Food & Drinks", "Mission District", "Mission community hall (demo)", 37.7610, -122.4190, "$$", "Slurp limited-edition ramen while browsing tables of handmade zines."],
  [150, 3, 6, "6:00 PM", 90, "Indoor Ice Rink Spin", "Hidden Gems", "SoMa", "Yerba Buena ice rink", 37.7840, -122.4020, "$20", "Twirl (or wobble) around the indoor rink under twinkly lights."],
  [151, 2, 6, "10:00 AM", 120, "Pottery Wheel Drop-in", "Art", "Mission District", "Mission clay studio (demo)", 37.7605, -122.4150, "$40", "Get your hands muddy on the wheel and throw a (slightly wobbly) bowl."],
]

export type Setting = EventItem["setting"]
export type VibeKey = "cozy" | "artsy" | "foodie" | "main" | "outdoorsy"

const DEFAULT_SETTING: Record<Category, Setting> = {
  "Food & Drinks": "indoor",
  Music: "indoor",
  Art: "indoor",
  Outdoors: "outdoor",
  Nightlife: "indoor",
  Markets: "outdoor",
  Wellness: "indoor",
  Community: "indoor",
  "Hidden Gems": "indoor",
}
const ids = (...n: number[]) => n
/** Where each event happens, when it differs from its category default. */
const SETTING_OVERRIDES: Record<Setting, number[]> = {
  outdoor: ids(8, 10, 17, 18, 21, 22, 26, 29, 31, 34, 35, 36, 42, 43, 49, 51, 56, 61, 63, 66, 67, 78, 81, 84, 90, 113, 119),
  indoor: ids(46, 94, 109),
}
/** Hand-tagged vibe fits (in addition to category-based affinity). */
const VIBE_TAGS: Record<VibeKey, number[]> = {
  cozy: ids(2, 4, 11, 18, 33, 37, 40, 52, 59, 73, 74, 80, 81, 83, 86, 87, 92, 93, 98, 99, 104, 110, 116, 124, 128, 130, 136, 137, 138, 140, 145, 147),
  artsy: ids(4, 12, 15, 24, 31, 35, 40, 46, 55, 58, 59, 75, 82, 88, 94, 99, 100, 105, 109, 111, 117, 130, 133, 137, 140, 142, 146, 149, 151),
  foodie: ids(2, 7, 9, 20, 26, 33, 38, 50, 53, 66, 70, 74, 76, 83, 87, 89, 92, 97, 101, 103, 106, 112, 115, 118, 128, 147, 149),
  main: ids(1, 3, 6, 8, 16, 25, 27, 32, 43, 44, 47, 48, 60, 63, 77, 78, 84, 90, 95, 97, 102, 105, 107, 113, 115, 119, 122, 123, 124, 125, 126, 128, 130, 132, 134, 136, 139, 143, 150),
  outdoorsy: ids(1, 5, 10, 14, 17, 29, 32, 45, 47, 49, 61, 65, 67, 77, 79, 85, 91, 95, 96, 102, 107, 108, 114, 120, 121, 123, 125, 127, 129, 131, 133, 135, 138, 139, 141, 143, 144, 146, 148, 150),
}
const settingOf = (id: number, category: Category): Setting =>
  SETTING_OVERRIDES.outdoor.includes(id)
    ? "outdoor"
    : SETTING_OVERRIDES.indoor.includes(id)
      ? "indoor"
      : DEFAULT_SETTING[category]
const vibesOf = (id: number) =>
  (Object.keys(VIBE_TAGS) as VibeKey[]).filter((k) => VIBE_TAGS[k].includes(id))

const priceLevelOf = (price: string): EventItem["priceLevel"] => {
  if (/free/i.test(price)) return 0
  const dollars = price.match(/^\$+$/)
  if (dollars) return Math.min(dollars[0].length, 3) as 1 | 2 | 3
  const n = Number(price.replace(/[^0-9.]/g, ""))
  return n <= 15 ? 1 : n <= 40 ? 2 : 3
}

/** Build the dataset relative to the week containing `today`. */
export function buildEvents(today = new Date()): EventItem[] {
  const week0 = startOfWeek(startOfDay(today))
  return rows
    .map((r) => {
      const [id, week, dow, time, durationMins, title, category, neighborhood, venue, lat, lng, price, description, photo] = r
      const day = addDays(week0, week * 7 + dow)
      const style = CATEGORY_STYLE[category]
      const ev = {
        id,
        title,
        dateISO: toISODate(day),
        date: formatShortDate(day),
        time,
        durationMins,
        neighborhood,
        venue,
        price,
        priceLevel: priceLevelOf(price),
        category,
        icon: style.icon,
        color: style.color,
        image: photos[photo ?? style.photo],
        description,
        lat,
        lng,
        setting: settingOf(id, category),
        vibes: vibesOf(id),
      }
      return { ...ev, distance: `${formatMiles(distanceFromOrigin(ev))} away` }
    })
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO) || toMinutes(a.time) - toMinutes(b.time))
}

function toMinutes(t: string) {
  const m = t.match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/i)
  if (!m) return 0
  return ((Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m[2])
}

/** All demo events, including ones earlier this week. */
export const events: EventItem[] = buildEvents()

const todayISO = toISODate(new Date())
/** Demo events from today onward. */
export const upcomingEvents = events.filter((e) => e.dateISO >= todayISO)

export const eventById = (id: number) => events.find((e) => e.id === id)

export const neighborhoods = [...new Set(events.map((e) => e.neighborhood))].sort()
