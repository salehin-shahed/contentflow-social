"use strict";
/* ContentFlow demo data — all businesses, people and numbers are fictional. */

const PRESETS = [
  {
    id: "dental", label: "Dental clinic", name: "Bright Smile Dental", city: "Austin",
    audience: "busy families and professionals", followers: 4200, accent: "#0e7490",
    services: ["Invisalign clear aligners", "Teeth whitening", "Dental implants", "Family check-ups", "Emergency dental care"],
    proof: "a patient who finished Invisalign in 7 months", offer: "free smile consultation this month",
    tags: ["#Dentist", "#SmileMakeover", "#Invisalign", "#HealthySmile", "#DentalCare"]
  },
  {
    id: "cleaning", label: "Cleaning company", name: "BrightClean Homes", city: "Denver",
    audience: "busy homeowners and landlords", followers: 3100, accent: "#15803d",
    services: ["Deep home cleaning", "Move-out cleaning", "Recurring weekly cleans", "Kitchen degreasing", "Bathroom sanitising"],
    proof: "a move-out clean that passed inspection first time", offer: "20% off your first deep clean",
    tags: ["#HouseCleaning", "#DeepClean", "#CleanHome", "#MoveOutClean", "#HomeCare"]
  },
  {
    id: "salon", label: "Hair & beauty salon", name: "Lumière Salon", city: "Chicago",
    audience: "women who want low-maintenance, healthy hair", followers: 6800, accent: "#be185d",
    services: ["Balayage colour", "Keratin smoothing", "Precision haircuts", "Bridal styling", "Scalp treatments"],
    proof: "a balayage transformation with zero bleach damage", offer: "free gloss treatment with any colour service",
    tags: ["#HairSalon", "#Balayage", "#HealthyHair", "#HairTransformation", "#SalonLife"]
  },
  {
    id: "plumbing", label: "Plumbing company", name: "RapidFlow Plumbing", city: "Phoenix",
    audience: "homeowners who hate surprise repair bills", followers: 2400, accent: "#b45309",
    services: ["Leak detection", "Water heater installation", "Drain clearing", "Bathroom plumbing", "Emergency call-outs"],
    proof: "a hidden leak found and fixed the same day", offer: "free plumbing health check with any repair",
    tags: ["#Plumber", "#HomeRepair", "#LeakDetection", "#LocalPlumber", "#HomeMaintenance"]
  }
];

const PILLARS = [
  { id: "educate", label: "Educate", color: "#2563eb", weight: 3,
    ideas: ["3 mistakes people make with {service}", "What {service} actually costs — and why", "{service}: myth vs fact", "How often do you really need {service}?", "5 signs you need {service} soon"] },
  { id: "proof", label: "Proof", color: "#16a34a", weight: 3,
    ideas: ["Before & after: {service}", "Real result: {proof}", "What a happy customer said about {service}", "This week's {service} transformation", "From problem to sorted: {service} story"] },
  { id: "offer", label: "Offer", color: "#dc2626", weight: 2,
    ideas: ["Limited spots: {offer}", "{service} — book before the diary fills", "New here? Start with {offer}", "This month only: {offer}", "Your reminder: {offer}"] },
  { id: "behind", label: "Behind the scenes", color: "#9333ea", weight: 2,
    ideas: ["A day in the life at {name}", "Meet the team behind {service}", "How we prepare for {service}", "Tools we trust for {service}", "What quality control looks like at {name}"] },
  { id: "community", label: "Community", color: "#ea580c", weight: 2,
    ideas: ["{city} neighbours: what's your biggest question about {service}?", "This or that? Tell us in the comments", "Shout-out to our {city} community", "Poll: when do you prefer appointments?", "Tag someone in {city} who needs this"] },
  { id: "faq", label: "FAQ", color: "#0891b2", weight: 2,
    ideas: ["You asked: does {service} hurt / take long / cost much?", "FAQ: how do I book {service}?", "FAQ: what should I do before {service}?", "FAQ: how long does {service} last?", "FAQ: is {service} right for me?"] }
];

const FORMATS = [
  { id: "reel", label: "Reel / short video", reach: 2.4 },
  { id: "carousel", label: "Carousel", reach: 1.6 },
  { id: "photo", label: "Photo post", reach: 1.0 },
  { id: "story", label: "Story", reach: 0.7 },
  { id: "live", label: "Live Q&A", reach: 1.3 },
  { id: "text", label: "Text post", reach: 0.8 }
];

/* Format rotation per pillar — video-led for proof/behind, saveable for educate/faq. */
const PILLAR_FORMATS = {
  educate: ["carousel", "reel", "carousel", "photo"],
  proof: ["reel", "photo", "reel", "carousel"],
  offer: ["photo", "story", "reel", "photo"],
  behind: ["reel", "story", "reel", "photo"],
  community: ["photo", "story", "text", "reel"],
  faq: ["carousel", "reel", "text", "carousel"]
};

const PLATFORMS = ["Facebook", "Instagram", "TikTok", "LinkedIn"];

/* Suggested local posting times (demo guidance, labelled as such in the UI). */
const BEST_TIMES = {
  Facebook:  ["09:00", "13:00", "19:00"],
  Instagram: ["11:00", "18:00", "20:00"],
  TikTok:    ["12:00", "19:00", "21:00"],
  LinkedIn:  ["08:00", "12:00", "17:00"]
};

const GOALS = {
  bookings:  { label: "More bookings", cta: "Tap the link in our bio to book your spot — the diary fills fast." },
  leads:     { label: "More enquiries", cta: "Send us a message with the word READY and we will reply with details and prices." },
  trust:     { label: "Trust & authority", cta: "Save this post for later, and share it with someone who needs it." },
  followers: { label: "Grow followers", cta: "Follow us for a useful tip like this every week." }
};

const HOOKS = [
  "Stop scrolling — this could save you money.",
  "Nobody tells you this about {service}.",
  "We see this mistake every single week.",
  "Here is what actually works.",
  "Before you book anything, read this.",
  "This took us years to learn. Here it is in 30 seconds."
];

const CAPTION_BODIES = {
  educate: "Most {audience} get {service} wrong in the same three ways. Fix these first and everything gets easier, cheaper and longer-lasting. Questions? Drop them below and we will answer every one.",
  proof: "Real work, real result. This is {proof} — no filters, no stock photos, just the standard we bring to every job in {city}. Your result could be next.",
  offer: "Good news for {city}: {offer}. We open a limited number of spots so quality never slips. When they are gone, they are gone.",
  behind: "This is what goes on before you ever see the finished result. Careful prep, honest advice and a team that genuinely likes the work — that is the {name} way.",
  community: "We built {name} for the people of {city}, and your answers shape what we post next. Tell us honestly in the comments — we read every reply.",
  faq: "It is the question we hear most about {service}, so here is the straight answer with no jargon. Still unsure? Message us and a real human will help."
};

const STATUSES = ["Idea", "Drafted", "Scheduled", "Published"];
