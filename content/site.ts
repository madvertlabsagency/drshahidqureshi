/**
 * GCE Batch 10, single source of editable funnel content.
 *
 * CMS-ready: every value here can be moved to a headless CMS (Sanity, Contentful, Strapi…)
 * without touching components. Any value set to `null` is UNCONFIRMED: it renders as a
 * visible yellow placeholder in development and is hidden in production builds, so
 * placeholder content can never go live as genuine evidence.
 */

export type PathwayId = "discover" | "develop" | "transform";

export interface Pathway {
  id: PathwayId;
  name: string;
  weeks: number;
  tagline: string;
  /** Fee in PKR excluding tax. null = not yet approved. */
  feePKR: number | null;
  feeUSD?: number;
  taxNote: string;
  featured?: boolean;
  features: (string | null)[];
}

export interface Testimonial {
  name: string | null;
  role: string | null;
  country: string | null;
  quote: string | null;
  photo?: string;
}

export interface VideoItem {
  youtubeId: string;
  title: string;
  label: string;
}

export interface WallClip {
  id: string;
  /** Google Drive file id (public link) */
  drive: string;
  name: string;
  role: string;
  quote: string;
  featured?: boolean;
  shape: "wide" | "tall";
}

/** One language version of the main VSL. Fill youtubeId (unlisted YouTube) OR mp4 (direct CDN URL). Never commit video files. */
export interface VslSource {
  youtubeId: string | null;
  mp4: string | null;
}

export const site = {
  brand: {
    school: "Dr. Shahid Qureshi",
    tagline: "Promoting Purpose Driven Entrepreneurship",
    program: "Global Certificate in Entrepreneurship",
    batch: "Batch 10",
  },

  contact: {
    whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923232924611",
    phoneDisplay: "+92 323 2924611",
    email: "info@drshahidqureshi.com" as string | null,
    city: "Karachi, Pakistan",
  },

  /** Bank account for funnel B (/b/pay). null = not yet provided: the pay page shows a WhatsApp fallback instead. */
  bank: {
    bankName: "Meezan Bank" as string | null,
    accountTitle: "DSQ Business Consulting" as string | null,
    accountNumber: "99200110631460" as string | null,
    iban: "PK95 MEZN 0099 2001 1063 1460" as string | null,
    swift: "UNILPKKA" as string | null, // for international transfers
    branch: "Malir Cantt Branch, Karachi, Pakistan" as string | null,
    /** Shown as the payment reference; the buyer's full name is put in front. */
    referenceSuffix: "Entrepreneurship Program",
  },

  /** Only set a deadline once it is confirmed, urgency copy appears only when this is set. */
  enrollment: {
    open: true,
    commencementDate: "Saturday, 9 January 2027" as string | null, // from the official Batch 10 banner
    registrationDeadline: "2026-12-30" as string | null, // ISO date, e.g. "2027-01-06"
    /** Shown in the top bar, popup and pay page. */
    admissionsClose: "30 December 2026" as string | null,
    seats: null as number | null,
  },

  logistics: {
    format: "Live Online",
    schedule: "Every Saturday",
    morning: "9:00 to 11:00 AM",
    evening: "7:00 to 9:00 PM",
    timeZone: null as string | null, // e.g. "PKT (GMT+5)"
    language: null as string | null,
  },

  stats: {
    participants: 1000,
    batches: 9,
    countries: 28,
    cities: 57,
    yearsTeaching: 20,
    trained: 10000,
    internationalVisitors: 200,
  },

  videos: {
    /** Main VSL (5:27), Urdu with English captions + English captioned version. */
    vsl: {
      title: "Business Without Money? Yes, It's Possible.",
      label: "Dr. Shahid's personal invitation to GCE Batch 10",
      duration: "5:27",
      defaultLang: "ur" as "ur" | "en",
      sources: {
        ur: { youtubeId: "Bo7g6Fq--rY", mp4: null } as VslSource,
        en: { youtubeId: null, mp4: null } as VslSource,
      },
    },
    podcasts: [
      { youtubeId: "QOBrZEC6meI", title: "Why Mindset, Not Money, Is the Real Starting Capital", label: "Podcast · Dr. Shahid Qureshi" },
      { youtubeId: "vU6QQ97yPFg", title: "People Are the Purpose. Business Is the Tool.", label: "Podcast · Dr. Shahid Qureshi" },
    ] as VideoItem[],
    /**
     * Video wall. Clips are cut from the team's own Drive folder and hosted in Google Drive
     * ("DSQ Funnel Clips (website)", must be shared as Anyone with the link: Viewer).
     * Quotes are short English renderings of what each person actually says in the clip.
     */
    wall: [
      { id: "t-kfc", drive: "1fSJGOKpvH9xB05mlfYQeuln-IwCi9j6P", name: "Humayun Sajid", role: "Chief Operating Officer, KFC Pakistan", quote: "It could be a life changing program for sure. You are in very, very safe hands.", featured: true, shape: "wide" },
      { id: "t-salman", drive: "1woJWxlS0WL0wq6qqQfhNvJCseBnAHNc1", name: "Salman Sheikh", role: "GCE participant", quote: "Your effectuation theory changed my life five or six years ago. I used it to improve the business I already had.", shape: "tall" },
      { id: "t-farooq", drive: "18OjGh_xUCGskq1vgAeFrQrPuQ6XVZGt2", name: "Muhammad Farooq", role: "GCE participant, Germany", quote: "Alhamdulillah, I believe my life has changed a lot. Above all, our trust in Allah grew stronger.", shape: "tall" },
      { id: "t-javed", drive: "14H9T06-JLsaNDEIYRv03cqAKOgtlskxI", name: "Dr. Javed Iqbal", role: "On Dr. Shahid's way of teaching", quote: "Allah gave him the ability to build a system of learning that brings out the creativity conventional education suppresses.", shape: "wide" },
      { id: "t-rashid", drive: "1-RWtvW16eASVY2_vdl243aFHwpW8x8Jl", name: "Rashid Mehmood", role: "GCE participant", quote: "A very thought provoking course. It pushes you to think outside the box.", shape: "tall" },
      { id: "t-umair", drive: "1sgmibVcLunTQlTgPA2gY6_9RKalPAnZf", name: "Muhammad Umair", role: "GCE participant", quote: "I thought entrepreneurship only meant making money. I learned it is in line with the Islamic way of life.", shape: "tall" },
      { id: "t-voices", drive: "1AcFaWVYoDeHf0A_m_pcQNolKpb3aN_yi", name: "Voices from the class", role: "GCE participants, live session", quote: "Would you recommend Dr. Shahid? InshaAllah, absolutely. A hundred percent.", shape: "tall" },
      { id: "t-gcie", drive: "1j921vfserIzptl5QvaEYFvLjLwKlvtcj", name: "GCE participant", role: "Alumna", quote: "Business without money? Yes, it's possible. You don't need money, and you don't need to look outside for support.", shape: "tall" },
      { id: "t-effect", drive: "1gjpqkd6gYg13NaA5M9Vj8HYsmVy-ZXSb", name: "GCE participant", role: "Alumnus", quote: "Effectuation is the most important core theory in this course. Its principles together help businesses grow.", shape: "tall" },
    ] as WallClip[],
    /** Dr. Shahid's own clips (podcasts, TV, class). Same hosting as the wall. */
    sirClips: [
      { id: "s-tariq", drive: "12xv28F17LDICazp8LKa3aXvE_sEq6JnM", name: "Podcast with Mufti Tariq Masood", role: "Dr. Shahid Qureshi", quote: "Ninety nine percent of education is about this: helping something that is already moving, move further.", shape: "wide" },
      { id: "s-tv", drive: "1JWQMC4OY0Xbf8rbdIKKL6UnaVukn3-58", name: "TV interview", role: "Dr. Shahid Qureshi", quote: "An entrepreneurial mindset and business demand action. It is the name of action and creativity.", shape: "wide" },
      { id: "s-baithak", drive: "1i3lYE3NxhDGdlQpWb_xIRgHjamwe3oh_", name: "Meri Baithak podcast", role: "Dr. Shahid Qureshi", quote: "We are told work begins once resources arrive. Resources are scattered all around you. You need the eye to see them.", shape: "wide" },
      { id: "s-javed", drive: "1F_N7jZaPFA-ftk-AsHAHmBobyfcTjlLR", name: "In conversation with Dr. Javed Iqbal", role: "Dr. Shahid Qureshi", quote: "My bachelors, masters and PhD taught the reverse. They ask for resources. They ask for funding.", shape: "wide" },
      { id: "s-bird", drive: "1ObX63iCcKefiTow38QY6JSixSkUqOBuw", name: "Bird in Hand", role: "Dr. Shahid Qureshi", quote: "Everyone you meet brings their own bird in hand with them.", shape: "wide" },
      { id: "s-shoro", drive: "1D7F5ytJDKRpT-JefmPY9CTtbTl_pftU6", name: "Learning is for anybody", role: "Dr. Shahid Qureshi", quote: "These schools and colleges are meant for anybody. We have to move towards lifelong learning.", shape: "wide" },
      { id: "g-nano-c", drive: "10eMMsPD0J23UWsDvjDYWRmPV7Z25TMxR", name: "Classroom highlights", role: "GCE class", quote: "Moments from a live GCE class.", shape: "wide" },
      { id: "g-nano-d", drive: "1vDGL6tkMle8D0229WVzl4J7UhLjSmlTL", name: "Inside a GCE class", role: "Class highlights", quote: "Teaching, discussion and participants presenting their ideas.", shape: "tall" },
    ] as WallClip[],
    /** Student video testimonials, add YouTube IDs once approved. */
    testimonials: [] as (VideoItem & { role: string })[],
  },

  pathways: [
    {
      id: "discover",
      name: "Discover",
      weeks: 8,
      tagline: "Build the entrepreneurial mindset and core frameworks.",
      feePKR: 40000,
      taxNote: "+ GST",
      /** Shown to international buyers next to the PKR fee. */
      feeUSD: 145,
      features: ["Live Saturday sessions with Dr. Shahid", "Entrepreneurial Mindset & Effectuation", "Bonuses 01 & 02", "GCE Certificate"],
    },
    {
      id: "develop",
      name: "Develop",
      weeks: 12,
      tagline: "Develop practical entrepreneurial capabilities you can apply immediately.",
      feePKR: 70000,
      taxNote: "+ GST",
      featured: true,
      features: ["Everything in Discover", "AI in Business · Marketing Analytics", "Money Management · Design Thinking", "Operations Management", "Group coaching to refine your business idea", "Bonuses 01 to 06 incl. Alumni Roundtable"],
    },
    {
      id: "transform",
      name: "Transform",
      weeks: 16,
      tagline: "The full six module transformation with deeper mentorship.",
      feePKR: null,
      taxNote: "+ GST",
      features: ["Everything in Develop", "Scaling Up, Strategy & Values modules", "All 7 bonuses incl. lifetime community", null],
    },
  ] as Pathway[],

  /** Approved financing / risk-reversal options. Leave false until Sir approves. */
  offerTerms: {
    firstSessionPromise: null as string | null, // e.g. "a full refund" or "a free transfer to the next cohort"
    installments: null as string | null,
    scholarships: null as string | null,
    recordings: null as string | null,
    cancellation: null as string | null,
  },

  featuredAlumni: {
    name: "Saad Afridi",
    role: "Founder & CEO, Scents N Stories",
    quote: null as string | null,
    youtubeId: null as string | null,
  },

  testimonials: [
    { name: null, role: null, country: null, quote: null },
    { name: null, role: null, country: null, quote: null },
    { name: null, role: null, country: null, quote: null },
  ] as Testimonial[],

  caseStudies: [
    { before: null, learning: null, implementation: null, outcome: null },
  ] as { before: string | null; learning: string | null; implementation: string | null; outcome: string | null }[],

  mentor: {
    bio: null as string | null,
    credentials: [
      "PhD in Entrepreneurship, TU Berlin, Germany",
      "Vice Chancellor, GIFT University, Gujranwala",
      "Professor & Director, IBA Centre for Entrepreneurial Development (2010 to 2022)",
      "Led Global Entrepreneurship Monitor (GEM) research in Pakistan",
      "Babson Fellow in Entrepreneurship",
      "USASBE Outstanding Program Awards, 2017 & 2021",
      "20+ years teaching & mentoring worldwide",
      "10,000+ entrepreneurs & managers trained",
      "Taught at TU Berlin, Frankfurt School, Toulouse BS, SP Jain Dubai, Kempten",
    ],
  },

  countries: [
    "USA", "Canada", "UK", "Germany", "Netherlands", "Portugal", "Saudi Arabia", "UAE", "Qatar", "Kenya",
    "Nigeria", "Ghana", "Somalia", "Kazakhstan", "Azerbaijan", "Afghanistan", "India", "Bangladesh",
    "Malaysia", "Thailand", "Indonesia", "Australia", "New Zealand", "Cuba", "Pakistan",
  ],

  masterclass: {
    title: "How to Start Thinking Like an Entrepreneur, Even When Resources Are Limited.",
    date: null as string | null,
    time: null as string | null,
    format: "Live online · Free",
    replayYoutubeId: "9tqbIQwOtCw",
  },
};

/** "What are you currently doing?" (field name stays `background` for the CRM). */
export const professionalBackgrounds = [
  "Employed (job)",
  "Self-employed / freelancer",
  "Running my own business",
  "Family business",
  "Student",
  "Looking for work / career break",
  "Other",
];

export const educationLevels = ["Matric / O-Levels", "Intermediate / A-Levels", "Bachelor's", "Master's", "MPhil / PhD", "Other"];

export const heardFrom = [
  "I already know Dr. Shahid Qureshi",
  "Facebook / Instagram ad",
  "YouTube / podcast",
  "Friend or colleague",
  "GCE alumni",
  "Google search",
  "Other",
];

export const batchOptions = [
  { value: "morning", label: `Saturday morning · ${site.logistics.morning}` },
  { value: "evening", label: `Saturday evening · ${site.logistics.evening}` },
  { value: "either", label: "Either works" },
];

export const countries = [
  "Pakistan", "Saudi Arabia", "United Arab Emirates", "Qatar", "Oman", "Kuwait", "Bahrain",
  "United Kingdom", "United States", "Canada", "Germany", "Australia", "Malaysia", "Other",
];

export function formatPKR(n: number) {
  return "PKR " + n.toLocaleString("en-US");
}

export const GST_RATE = 0; // Set once confirmed (e.g. 0.16). Server recomputes totals; never trust the client.
