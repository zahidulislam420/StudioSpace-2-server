require("dotenv").config();

const { closeDB, connectDB, getStudiosCollection } = require("../config/db");

const DEMO_OWNER_EMAIL = "host@studiospace.demo";
const DEMO_OWNER_NAME = "StudioSpace Demo Host";

const unsplashUrl = (photoId) =>
  `https://images.unsplash.com/${photoId}?w=1200&q=80`;

const makeReviews = (entries) =>
  entries.map(([userName, rating, comment], index) => ({
    userName,
    rating,
    comment,
    createdAt: new Date(Date.now() - (index + 2) * 86400000),
  }));

const studioData = [
  {
    title: "North Loop Daylight Studio",
    category: "Photo Studio",
    hourlyRate: 95,
    securityDeposit: 250,
    maxCapacity: 8,
    location: "Minneapolis, MN",
    image: "photo-1516035069371-29a1b244cc32",
    gallery: [
      "photo-1497366754035-f200968a6e72",
      "photo-1497366811353-6870744d04b2",
      "photo-1513364776144-60967b0f800f",
    ],
    amenities: ["North-facing windows", "C-stands", "Paper backdrops", "Makeup station", "Client lounge"],
    overview:
      "A bright, flexible loft with soft northern light and clean white walls. The layout works beautifully for portraits, product shoots, and small creative teams.",
    rating: 4.8,
    reviewCount: 63,
    reviews: makeReviews([
      ["Maya R.", 5, "The window light stayed gorgeous all afternoon. The host had every stand and backdrop ready when we arrived."],
      ["Elliot P.", 4.7, "Plenty of room for our small crew, and the loading instructions were clear. We would book it again."],
    ]),
  },
  {
    title: "Golden Hour Loft",
    category: "Photo Studio",
    hourlyRate: 125,
    securityDeposit: 400,
    maxCapacity: 10,
    location: "Brooklyn, NY",
    image: "photo-1497366216548-37526070297c",
    gallery: [
      "photo-1511818966892-d7d671e672a2",
      "photo-1497366811353-6870744d04b2",
      "photo-1497366754035-f200968a6e72",
    ],
    amenities: ["West-facing windows", "Rolling backdrop system", "Freight elevator", "Steamer", "Wi-Fi", "Changing area"],
    overview:
      "This sun-washed industrial loft catches warm evening light across its exposed brick and polished floors. It is an easy fit for fashion editorials, lookbooks, and lifestyle campaigns.",
    rating: 4.9,
    reviewCount: 88,
    reviews: makeReviews([
      ["Tara L.", 5, "The golden light was every bit as good as the photos. Our whole team loved the space and the quick elevator access."],
      ["Noah B.", 4.8, "Beautiful set options and very easy load-in. The changing area made a long shoot much more comfortable."],
    ]),
  },
  {
    title: "Desert Frame Studio",
    category: "Photo Studio",
    hourlyRate: 75,
    securityDeposit: 150,
    maxCapacity: 6,
    location: "Phoenix, AZ",
    image: "photo-1513364776144-60967b0f800f",
    gallery: [
      "photo-1516035069371-29a1b244cc32",
      "photo-1497366754035-f200968a6e72",
      "photo-1452860606245-08befc0ff44b",
    ],
    amenities: ["Adjustable LED panels", "Neutral canvas backdrop", "Tripods", "Prop shelf", "Ground-floor access"],
    overview:
      "A compact, climate-controlled studio with a calm palette and adaptable lighting for stills or short-form video. Its ground-floor entrance makes bringing in equipment straightforward.",
    rating: 4.6,
    reviewCount: 41,
    reviews: makeReviews([
      ["Jules C.", 4.6, "A tidy and practical space for our product session. The LED panels were simple to adjust and gave us consistent results."],
      ["Priya S.", 4.7, "Easy parking and a smooth check-in. We got several distinct looks without having to move locations."],
    ]),
  },
  {
    title: "Harborlight Cyclorama Stage",
    category: "Sound Stage",
    hourlyRate: 220,
    securityDeposit: 800,
    maxCapacity: 30,
    location: "Los Angeles, CA",
    image: "photo-1506157786151-b8491531f063",
    gallery: [
      "photo-1492684223066-81342ee5ff30",
      "photo-1501386761578-eac5c94b800a",
      "photo-1497366216548-37526070297c",
    ],
    amenities: ["Large white cyclorama", "Grid lighting", "Sound-treated walls", "Production office", "Dressing room", "Loading bay"],
    overview:
      "A full-scale production stage with a broad white cyc and overhead grid for controlled lighting setups. The production office and loading bay keep larger commercial shoots moving efficiently.",
    rating: 4.9,
    reviewCount: 97,
    reviews: makeReviews([
      ["Andre W.", 5, "The cyc was spotless and the grid saved us hours. Crew parking and load-in were both well organized."],
      ["Lena F.", 4.9, "Excellent stage for a product campaign with a sizeable crew. The production office was a real bonus."],
    ]),
  },
  {
    title: "Cedarline Production Stage",
    category: "Sound Stage",
    hourlyRate: 175,
    securityDeposit: 600,
    maxCapacity: 24,
    location: "Atlanta, GA",
    image: "photo-1492684223066-81342ee5ff30",
    gallery: [
      "photo-1501386761578-eac5c94b800a",
      "photo-1506157786151-b8491531f063",
      "photo-1497366754035-f200968a6e72",
    ],
    amenities: ["Blackout curtains", "Acoustic treatment", "Lighting truss", "Green room", "Makeup mirrors", "Equipment cart"],
    overview:
      "A quiet, blacked-out stage designed for interviews, tabletop work, and controlled set builds. A separate green room gives talent and crew a comfortable place to reset between takes.",
    rating: 4.7,
    reviewCount: 52,
    reviews: makeReviews([
      ["Camille D.", 4.8, "The blackout setup made lighting a breeze, and we never had outside noise interrupt the interview."],
      ["Marcus H.", 4.6, "Good stage dimensions and a very helpful equipment cart. The green room was clean and comfortable."],
    ]),
  },
  {
    title: "Signal House Podcast Room A",
    category: "Podcast Room",
    hourlyRate: 55,
    securityDeposit: 100,
    maxCapacity: 4,
    location: "Chicago, IL",
    image: "photo-1590602847861-f357a9332bbc",
    gallery: [
      "photo-1478737270239-2f02b77fc618",
      "photo-1598488035139-bdbb2231ce04",
      "photo-1497366216548-37526070297c",
    ],
    amenities: ["Four broadcast microphones", "Audio interface", "Headphones", "Acoustic panels", "Guest monitor", "Tea and coffee"],
    overview:
      "A cozy, sound-treated room with a warm on-camera look and a ready-to-record desk layout. The setup suits interview shows, remote guest sessions, and branded podcasts.",
    rating: 4.8,
    reviewCount: 76,
    reviews: makeReviews([
      ["Sophie K.", 4.9, "We plugged in and recorded within minutes. The room sounded clean, and the headphones were comfortable for a full session."],
      ["Devon M.", 4.7, "Great atmosphere for a two-host interview. The team answered our setup questions before we arrived."],
    ]),
  },
  {
    title: "The Quiet Booth",
    category: "Podcast Room",
    hourlyRate: 40,
    securityDeposit: 75,
    maxCapacity: 3,
    location: "Austin, TX",
    image: "photo-1478737270239-2f02b77fc618",
    gallery: [
      "photo-1590602847861-f357a9332bbc",
      "photo-1598488035139-bdbb2231ce04",
      "photo-1497366811353-6870744d04b2",
    ],
    amenities: ["Two dynamic microphones", "Compact mixer", "Acoustic booth", "Ring light", "USB recording interface"],
    overview:
      "A small, thoughtfully treated recording room for conversational podcasts and voice work. Its simple controls make it approachable for first-time hosts as well as regular creators.",
    rating: 4.5,
    reviewCount: 34,
    reviews: makeReviews([
      ["Rae T.", 4.5, "Perfect for our two-person show and much quieter than recording at home. The mixer was easy to use."],
      ["Owen G.", 4.6, "A comfortable little booth with clear instructions and reliable audio. We finished our session right on schedule."],
    ]),
  },
  {
    title: "Blue Note Rehearsal Suite",
    category: "Music Suite",
    hourlyRate: 65,
    securityDeposit: 150,
    maxCapacity: 6,
    location: "Nashville, TN",
    image: "photo-1598488035139-bdbb2231ce04",
    gallery: [
      "photo-1516280440614-37939bbacd81",
      "photo-1511379938547-c1f69419868d",
      "photo-1506157786151-b8491531f063",
    ],
    amenities: ["Upright piano", "Drum kit", "Bass amplifier", "Guitar amplifier", "Vocal microphones", "Instrument stands"],
    overview:
      "A welcoming rehearsal suite with a balanced room sound and a useful backline for bands and songwriters. There is enough space to work through arrangements without feeling crowded.",
    rating: 4.7,
    reviewCount: 59,
    reviews: makeReviews([
      ["Evan R.", 4.8, "The piano was in tune and the drum kit sounded great. We had everything we needed for a productive writing afternoon."],
      ["Nia J.", 4.6, "Easy booking and a solid backline. The room has a warm sound that made rehearsal feel relaxed."],
    ]),
  },
  {
    title: "Echo Park Tracking Room",
    category: "Music Suite",
    hourlyRate: 145,
    securityDeposit: 350,
    maxCapacity: 8,
    location: "Los Angeles, CA",
    image: "photo-1511379938547-c1f69419868d",
    gallery: [
      "photo-1598488035139-bdbb2231ce04",
      "photo-1516280440614-37939bbacd81",
      "photo-1478737270239-2f02b77fc618",
    ],
    amenities: ["Isolation booth", "Analog console", "Nearfield monitors", "Vocal microphones", "Keyboard", "Lounge area", "Engineer desk"],
    overview:
      "A characterful tracking room that pairs an intimate vocal booth with a carefully maintained control area. It is well suited to vocals, overdubs, and small ensemble sessions.",
    rating: 4.9,
    reviewCount: 82,
    reviews: makeReviews([
      ["Kai N.", 5, "The booth was quiet and the monitors translated beautifully. We captured keeper vocals on the first pass."],
      ["Bella A.", 4.8, "A lovely room with thoughtful gear and clear communication from the host. The lounge made breaks easy."],
    ]),
  },
  {
    title: "Clay & Color Workshop",
    category: "Art Workshop",
    hourlyRate: 45,
    securityDeposit: 100,
    maxCapacity: 12,
    location: "Portland, OR",
    image: "photo-1452860606245-08befc0ff44b",
    gallery: [
      "photo-1513364776144-60967b0f800f",
      "photo-1455390582262-044cdead277a",
      "photo-1497366754035-f200968a6e72",
    ],
    amenities: ["Six worktables", "Utility sink", "Drying racks", "Aprons", "Natural light", "Storage cubbies"],
    overview:
      "A colorful, light-filled workshop with room for hands-on classes and collaborative projects. The utility sink and drying racks make messy work easy to manage.",
    rating: 4.8,
    reviewCount: 68,
    reviews: makeReviews([
      ["Harper V.", 4.9, "Hosted a small printmaking class here and the tables were ideal. Everyone appreciated the bright, relaxed feel."],
      ["Luis E.", 4.7, "The sink and drying racks made cleanup painless. We had a great afternoon workshop with plenty of space."],
    ]),
  },
  {
    title: "Foundry Table Studio",
    category: "Art Workshop",
    hourlyRate: 35,
    securityDeposit: 80,
    maxCapacity: 10,
    location: "Detroit, MI",
    image: "photo-1513364776144-60967b0f800f",
    gallery: [
      "photo-1452860606245-08befc0ff44b",
      "photo-1497366811353-6870744d04b2",
      "photo-1455390582262-044cdead277a",
    ],
    amenities: ["Communal workbench", "Task lighting", "Lockable supply cabinet", "Projector", "Utility sink"],
    overview:
      "A practical maker space with sturdy work surfaces and flexible seating for small creative groups. The projector is handy for demonstrations, critiques, and planning sessions.",
    rating: 4.4,
    reviewCount: 29,
    reviews: makeReviews([
      ["Amir Q.", 4.4, "A dependable spot for our community craft night. The long workbench kept everyone connected while we worked."],
      ["June W.", 4.5, "We used the projector for a drawing workshop and the setup was straightforward. Good value and easy to reach."],
    ]),
  },
  {
    title: "Atelier Nine Print Room",
    category: "Art Workshop",
    hourlyRate: 60,
    securityDeposit: 125,
    maxCapacity: 8,
    location: "Philadelphia, PA",
    image: "photo-1455390582262-044cdead277a",
    gallery: [
      "photo-1513364776144-60967b0f800f",
      "photo-1452860606245-08befc0ff44b",
      "photo-1497366754035-f200968a6e72",
    ],
    amenities: ["Etching press", "Cutting mats", "Flat files", "Washout sink", "Drying line", "Worktable"],
    overview:
      "An intimate print room equipped for small edition projects, demonstrations, and focused studio practice. Flat files and a drying line help keep works-in-progress organized.",
    rating: 4.6,
    reviewCount: 37,
    reviews: makeReviews([
      ["Sana P.", 4.7, "The press was in excellent shape and the room was thoughtfully arranged. It made our small print run feel effortless."],
      ["Theo D.", 4.5, "A calm, well-equipped space with a useful washout sink. The host gave us a clear orientation before we started."],
    ]),
  },
];

const studios = studioData.map((studio) => {
  const { image, gallery, ...details } = studio;
  const now = new Date();

  return {
    ...details,
    image: unsplashUrl(image),
    gallery: gallery.map(unsplashUrl),
    ownerEmail: DEMO_OWNER_EMAIL,
    ownerName: DEMO_OWNER_NAME,
    ownerPhoto: "",
    createdAt: now,
    updatedAt: now,
  };
});

const seed = async () => {
  try {
    await connectDB();
    const collection = getStudiosCollection();
    await collection.deleteMany({ ownerEmail: DEMO_OWNER_EMAIL });
    const result = await collection.insertMany(studios);
    console.log(`Seeded ${result.insertedCount} demo studios`);
  } finally {
    await closeDB();
  }
};

if (require.main === module) {
  seed().catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  });
}

module.exports = { seed, studios };
