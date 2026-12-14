import {
  Booking,
  LedgerEntry,
  Member,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
} from '../types/skillswap';

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

const MIN_MS = 60 * 1000;
const HOUR_MS = 60 * MIN_MS;
const DAY_MS = 24 * HOUR_MS;

function makeSlot(
  id: string,
  offerId: string,
  startTimeMs: number,
  bookedByBookingId: string | null = null,
): TimeSlot {
  return { id, offerId, startTimeMs, bookedByBookingId };
}

/**
 * Generates deterministic demo seed data anchored to `nowMs` so that
 * past-start completions, <2h 50% refund cancellations, >2h full refund
 * cancellations, taken slots, and fully-booked offers can all be tested immediately.
 */
export function createInitialState(
  nowMs: number = Date.now(),
  preservePrefs?: { rollNumber?: string; theme?: 'light' | 'dark' },
): SkillSwapState {
  const members: Member[] = [
    {
      id: 'm-maya',
      name: 'Maya Lin',
      major: 'Computer Science',
      year: 'Junior',
      bio: 'Frontend developer & UI systems mentor focusing on React, TypeScript, and Figma.',
    },
    {
      id: 'm-noah',
      name: 'Noah Brooks',
      major: 'Applied Mathematics',
      year: 'Sophomore',
      bio: 'Exploring data science and calculus study groups.',
    },
    {
      id: 'm-arjun',
      name: 'Arjun Mehta',
      major: 'Data Engineering',
      year: 'Senior',
      bio: 'Python, SQL, and competitive programming peer tutor.',
    },
    {
      id: 'm-elena',
      name: 'Elena Rostova',
      major: 'Visual Communication',
      year: 'Senior',
      bio: 'Typography, academic writing, French conversation, and calculus tutor.',
    },
    {
      id: 'm-liam',
      name: "Liam O'Connor",
      major: 'Music Technology',
      year: 'Junior',
      bio: 'Acoustic guitarist, audio engineer, and technical resume reviewer.',
    },
  ];

  // Round base hour cleanly for neat schedule readability while preserving exact offsets for tests
  const baseMs = nowMs;

  const offers: SkillOffer[] = [
    {
      id: 'off-1',
      mentorId: 'm-maya',
      mentorName: 'Maya Lin',
      title: 'React & TypeScript Fundamentals',
      description:
        'Hands-on pairing on state management, strict component typing, and custom hooks.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      seedRatingSum: 19,
      seedRatingCount: 4,
      createdAtMs: baseMs - 10 * DAY_MS,
      slots: [
        makeSlot('slot-101', 'off-1', baseMs - 2 * HOUR_MS), // Past slot for testing expired-slot block
        makeSlot('slot-102', 'off-1', baseMs + 5 * HOUR_MS),
        makeSlot('slot-103', 'off-1', baseMs + 1 * DAY_MS + 2 * HOUR_MS),
        makeSlot('slot-104', 'off-1', baseMs + 2 * DAY_MS + 4 * HOUR_MS),
        makeSlot('slot-105', 'off-1', baseMs + 4 * DAY_MS + 1 * HOUR_MS),
      ],
    },
    {
      id: 'off-2',
      mentorId: 'm-maya',
      mentorName: 'Maya Lin',
      title: 'Figma Component Systems',
      description:
        'Build reusable auto-layout components, tokens, and responsive prototypes.',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 4,
      seedRatingSum: 14,
      seedRatingCount: 3,
      createdAtMs: baseMs - 9 * DAY_MS,
      slots: [
        makeSlot('slot-106', 'off-2', baseMs + 6 * HOUR_MS),
        makeSlot('slot-107', 'off-2', baseMs + 1 * DAY_MS + 5 * HOUR_MS),
        makeSlot('slot-108', 'off-2', baseMs + 3 * DAY_MS + 3 * HOUR_MS),
      ],
    },
    {
      id: 'off-3',
      mentorId: 'm-maya',
      mentorName: 'Maya Lin',
      title: 'Conversational Mandarin Practice',
      description:
        'Guided everyday speaking practice with tone feedback and situational vocabulary.',
      category: 'Languages',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      seedRatingSum: 10,
      seedRatingCount: 2,
      createdAtMs: baseMs - 8 * DAY_MS,
      slots: [
        makeSlot('slot-109', 'off-3', baseMs + 5 * HOUR_MS), // Overlaps slot-102/slot-112 for overlap testing
        makeSlot('slot-110', 'off-3', baseMs + 2 * DAY_MS + 1 * HOUR_MS),
        makeSlot('slot-111', 'off-3', baseMs + 5 * DAY_MS + 2 * HOUR_MS),
      ],
    },
    {
      id: 'off-4',
      mentorId: 'm-arjun',
      mentorName: 'Arjun Mehta',
      title: 'Python Data Analysis with Pandas',
      description:
        'Clean messy CSV datasets, run groupby aggregations, and export summary tables.',
      category: 'Programming',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      seedRatingSum: 14,
      seedRatingCount: 3,
      createdAtMs: baseMs - 11 * DAY_MS,
      slots: [
        makeSlot('slot-112', 'off-4', baseMs - 30 * MIN_MS, 'BK-1001'), // Started 30m ago, booked by Noah
        makeSlot('slot-113', 'off-4', baseMs + 5 * HOUR_MS), // Same start time as slot-102/slot-109 for overlap testing
        makeSlot('slot-114', 'off-4', baseMs + 1 * DAY_MS + 3 * HOUR_MS),
        makeSlot('slot-115', 'off-4', baseMs + 3 * DAY_MS + 6 * HOUR_MS),
      ],
    },
    {
      id: 'off-5',
      mentorId: 'm-arjun',
      mentorName: 'Arjun Mehta',
      title: 'Algorithms & Graph Traversal',
      description:
        'Master BFS, DFS, Dijkstra, and dynamic programming patterns with whiteboard walkthroughs.',
      category: 'Programming',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      seedRatingSum: 15,
      seedRatingCount: 3,
      createdAtMs: baseMs - 7 * DAY_MS,
      slots: [
        makeSlot('slot-116', 'off-5', baseMs + 8 * HOUR_MS),
        makeSlot('slot-117', 'off-5', baseMs + 2 * DAY_MS + 5 * HOUR_MS),
        makeSlot('slot-118', 'off-5', baseMs + 4 * DAY_MS + 4 * HOUR_MS),
      ],
    },
    {
      id: 'off-6',
      mentorId: 'm-arjun',
      mentorName: 'Arjun Mehta',
      title: 'Linear Algebra Problem Solving',
      description:
        'Intuition and proof drills for eigenvalues, orthogonality, and matrix decompositions.',
      category: 'Math & Science',
      level: 'Intermediate',
      durationMinutes: 30,
      creditCost: 2,
      seedRatingSum: 9,
      seedRatingCount: 2,
      createdAtMs: baseMs - 6 * DAY_MS,
      slots: [
        makeSlot('slot-119', 'off-6', baseMs + 7 * HOUR_MS),
        makeSlot('slot-120', 'off-6', baseMs + 1 * DAY_MS + 6 * HOUR_MS),
        makeSlot('slot-121', 'off-6', baseMs + 4 * DAY_MS + 2 * HOUR_MS),
      ],
    },
    {
      id: 'off-7',
      mentorId: 'm-arjun',
      mentorName: 'Arjun Mehta',
      title: 'SQL & Relational Database Modeling',
      description:
        'Normalize schemas, write complex window functions, and debug slow queries.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      seedRatingSum: 13,
      seedRatingCount: 3,
      createdAtMs: baseMs - 6 * DAY_MS,
      slots: [
        makeSlot('slot-122', 'off-7', baseMs + 1 * DAY_MS + 4 * HOUR_MS, 'BK-1004'), // Taken by Elena
        makeSlot('slot-123', 'off-7', baseMs + 2 * DAY_MS + 6 * HOUR_MS),
        makeSlot('slot-124', 'off-7', baseMs + 3 * DAY_MS + 2 * HOUR_MS),
        makeSlot('slot-125', 'off-7', baseMs + 5 * DAY_MS + 5 * HOUR_MS),
      ],
    },
    {
      id: 'off-8',
      mentorId: 'm-elena',
      mentorName: 'Elena Rostova',
      title: 'Editorial Layout & Typography',
      description:
        'Grid proportions, type pairing, and hierarchy critique for portfolios and magazines.',
      category: 'Design',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      seedRatingSum: 10,
      seedRatingCount: 2,
      createdAtMs: baseMs - 5 * DAY_MS,
      slots: [
        makeSlot('slot-126', 'off-8', baseMs + 10 * HOUR_MS),
        makeSlot('slot-127', 'off-8', baseMs + 3 * DAY_MS + 1 * HOUR_MS),
        makeSlot('slot-128', 'off-8', baseMs + 6 * DAY_MS + 2 * HOUR_MS),
      ],
    },
    {
      id: 'off-9',
      mentorId: 'm-elena',
      mentorName: 'Elena Rostova',
      title: 'French Reading & Pronunciation',
      description:
        'Short article reading, liaison rules, and natural conversational cadence.',
      category: 'Languages',
      level: 'Intermediate',
      durationMinutes: 30,
      creditCost: 2,
      seedRatingSum: 9,
      seedRatingCount: 2,
      createdAtMs: baseMs - 5 * DAY_MS,
      slots: [
        makeSlot('slot-129', 'off-9', baseMs + 9 * HOUR_MS),
        makeSlot('slot-130', 'off-9', baseMs + 2 * DAY_MS + 3 * HOUR_MS),
        makeSlot('slot-131', 'off-9', baseMs + 5 * DAY_MS + 3 * HOUR_MS),
      ],
    },
    {
      id: 'off-10',
      mentorId: 'm-elena',
      mentorName: 'Elena Rostova',
      title: 'Academic Essay Structuring',
      description:
        'Sharpen thesis statements, paragraph transitions, and literature review arguments.',
      category: 'Career & Writing',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      seedRatingSum: 8,
      seedRatingCount: 2,
      createdAtMs: baseMs - 4 * DAY_MS,
      slots: [
        makeSlot('slot-132', 'off-10', baseMs + 5 * HOUR_MS),
        makeSlot('slot-133', 'off-10', baseMs + 1 * DAY_MS + 7 * HOUR_MS),
        makeSlot('slot-134', 'off-10', baseMs + 4 * DAY_MS + 5 * HOUR_MS),
      ],
    },
    {
      id: 'off-11',
      mentorId: 'm-elena',
      mentorName: 'Elena Rostova',
      title: 'Calculus II Integration Drills',
      description:
        'Step-by-step practice on integration by parts, trigonometric substitution, and series.',
      category: 'Math & Science',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      seedRatingSum: 14,
      seedRatingCount: 3,
      createdAtMs: baseMs - 4 * DAY_MS,
      slots: [
        makeSlot('slot-135', 'off-11', baseMs + 60 * MIN_MS, 'BK-1002'), // 1 hour from now, booked by Noah (<2h test)
        makeSlot('slot-136', 'off-11', baseMs + 2 * DAY_MS + 2 * HOUR_MS),
        makeSlot('slot-137', 'off-11', baseMs + 4 * DAY_MS + 6 * HOUR_MS),
      ],
    },
    {
      id: 'off-12',
      mentorId: 'm-liam',
      mentorName: "Liam O'Connor",
      title: 'Acoustic Guitar Fingerpicking',
      description:
        'Learn Travis picking patterns, chord voicings, and clean thumb independence.',
      category: 'Music',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      seedRatingSum: 10,
      seedRatingCount: 2,
      createdAtMs: baseMs - 3 * DAY_MS,
      slots: [
        // Only 1 slot, currently booked by Elena -> renders as Fully Booked in Marketplace
        makeSlot('slot-138', 'off-12', baseMs + 2 * DAY_MS + 4 * HOUR_MS, 'BK-1003'),
      ],
    },
    {
      id: 'off-13',
      mentorId: 'm-liam',
      mentorName: "Liam O'Connor",
      title: 'Audio Mixing & Mastering Basics',
      description:
        'EQ carving, vocal compression, and loudness balancing for student demos.',
      category: 'Music',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 4,
      seedRatingSum: 13,
      seedRatingCount: 3,
      createdAtMs: baseMs - 3 * DAY_MS,
      slots: [
        makeSlot('slot-139', 'off-13', baseMs + 12 * HOUR_MS),
        makeSlot('slot-140', 'off-13', baseMs + 3 * DAY_MS + 4 * HOUR_MS),
        makeSlot('slot-141', 'off-13', baseMs + 6 * DAY_MS + 1 * HOUR_MS),
      ],
    },
    {
      id: 'off-14',
      mentorId: 'm-liam',
      mentorName: "Liam O'Connor",
      title: 'Technical Resume & Portfolio Critique',
      description:
        'Tighten project bullet points, quantify impact, and polish GitHub README presentation.',
      category: 'Career & Writing',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      seedRatingSum: 9,
      seedRatingCount: 2,
      createdAtMs: baseMs - 2 * DAY_MS,
      slots: [
        makeSlot('slot-142', 'off-14', baseMs + 5 * HOUR_MS),
        makeSlot('slot-143', 'off-14', baseMs + 1 * DAY_MS + 1 * HOUR_MS),
        makeSlot('slot-144', 'off-14', baseMs + 3 * DAY_MS + 5 * HOUR_MS),
        makeSlot('slot-145', 'off-14', baseMs + 6 * DAY_MS + 3 * HOUR_MS),
      ],
    },
  ];

  const bookings: Booking[] = [
    {
      id: 'BK-1001',
      offerId: 'off-4',
      offerTitle: 'Python Data Analysis with Pandas',
      category: 'Programming',
      slotId: 'slot-112',
      learnerId: 'm-noah',
      learnerName: 'Noah Brooks',
      mentorId: 'm-arjun',
      mentorName: 'Arjun Mehta',
      startTimeMs: baseMs - 30 * MIN_MS,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked',
      createdAtMs: baseMs - 2 * DAY_MS,
    },
    {
      id: 'BK-1002',
      offerId: 'off-11',
      offerTitle: 'Calculus II Integration Drills',
      category: 'Math & Science',
      slotId: 'slot-135',
      learnerId: 'm-noah',
      learnerName: 'Noah Brooks',
      mentorId: 'm-elena',
      mentorName: 'Elena Rostova',
      startTimeMs: baseMs + 60 * MIN_MS,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked',
      createdAtMs: baseMs - 1 * DAY_MS,
    },
    {
      id: 'BK-1003',
      offerId: 'off-12',
      offerTitle: 'Acoustic Guitar Fingerpicking',
      category: 'Music',
      slotId: 'slot-138',
      learnerId: 'm-elena',
      learnerName: 'Elena Rostova',
      mentorId: 'm-liam',
      mentorName: "Liam O'Connor",
      startTimeMs: baseMs + 2 * DAY_MS + 4 * HOUR_MS,
      durationMinutes: 30,
      creditCost: 2,
      status: 'Booked',
      createdAtMs: baseMs - 1 * DAY_MS,
    },
    {
      id: 'BK-1004',
      offerId: 'off-7',
      offerTitle: 'SQL & Relational Database Modeling',
      category: 'Programming',
      slotId: 'slot-122',
      learnerId: 'm-elena',
      learnerName: 'Elena Rostova',
      mentorId: 'm-arjun',
      mentorName: 'Arjun Mehta',
      startTimeMs: baseMs + 1 * DAY_MS + 4 * HOUR_MS,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked',
      createdAtMs: baseMs - 18 * HOUR_MS,
    },
  ];

  // Every booking has a matching debit in the learner's ledger so all wallets reconcile from 10 starting credits.
  const ledger: LedgerEntry[] = [
    {
      id: 'LED-1001',
      memberId: 'm-noah',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1001',
      offerTitle: 'Python Data Analysis with Pandas',
      counterpartyName: 'Arjun Mehta',
      note: 'Booked session',
      createdAtMs: baseMs - 2 * DAY_MS,
    },
    {
      id: 'LED-1002',
      memberId: 'm-noah',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1002',
      offerTitle: 'Calculus II Integration Drills',
      counterpartyName: 'Elena Rostova',
      note: 'Booked session',
      createdAtMs: baseMs - 1 * DAY_MS,
    },
    {
      id: 'LED-1003',
      memberId: 'm-elena',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1003',
      offerTitle: 'Acoustic Guitar Fingerpicking',
      counterpartyName: "Liam O'Connor",
      note: 'Booked session',
      createdAtMs: baseMs - 1 * DAY_MS,
    },
    {
      id: 'LED-1004',
      memberId: 'm-elena',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1004',
      offerTitle: 'SQL & Relational Database Modeling',
      counterpartyName: 'Arjun Mehta',
      note: 'Booked session',
      createdAtMs: baseMs - 18 * HOUR_MS,
    },
  ];

  return {
    version: 1,
    members,
    offers,
    bookings,
    ledger,
    activeMemberId: 'm-maya',
    rollNumber: preservePrefs?.rollNumber ?? '2601040087',
    theme: preservePrefs?.theme ?? 'dark',
    nextBookingSeq: 1005,
    nextLedgerSeq: 1005,
    nextOfferSeq: 15,
    nextSlotSeq: 146,
  };
}
