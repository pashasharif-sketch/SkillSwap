import {
  ActionResult,
  Booking,
  LedgerEntry,
  Member,
  SessionDuration,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
} from '../types/skillswap';
import {
  MAX_ACTIVE_BOOKINGS,
  STARTING_CREDITS,
  TWO_HOURS_MS,
  createInitialState,
} from './seedData';

export const STORAGE_KEY = 'skillswap_state_v1';

export const SKILL_CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Languages',
  'Math & Science',
  'Music',
  'Career & Writing',
];

export const SKILL_LEVELS: SkillLevel[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

export function loadState(): SkillSwapState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      saveState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as SkillSwapState;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.ledger)
    ) {
      const initial = createInitialState();
      saveState(initial);
      return initial;
    }
    if (!parsed.rollNumber || parsed.rollNumber === '24CS1042') {
      const updated = { ...parsed, rollNumber: '2601040087' };
      saveState(updated);
      return updated;
    }
    return parsed;
  } catch {
    const initial = createInitialState();
    return initial;
  }
}

export function saveState(state: SkillSwapState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetDemoState(currentState: SkillSwapState): SkillSwapState {
  const fresh = createInitialState(Date.now(), {
    rollNumber: currentState.rollNumber,
    theme: currentState.theme,
  });
  saveState(fresh);
  return fresh;
}

export function getMemberById(
  state: SkillSwapState,
  memberId: string,
): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

/**
 * Single source of truth for wallet balance:
 * balance = STARTING_CREDITS (10) + sum(member's ledger entries).
 */
export function getMemberLedger(
  state: SkillSwapState,
  memberId: string,
): LedgerEntry[] {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .sort((a, b) => {
      if (b.createdAtMs !== a.createdAtMs) {
        return b.createdAtMs - a.createdAtMs;
      }
      const seqA = Number(a.id.replace(/\D+/g, '')) || 0;
      const seqB = Number(b.id.replace(/\D+/g, '')) || 0;
      return seqB - seqA;
    });
}

export function getMemberBalance(
  state: SkillSwapState,
  memberId: string,
): number {
  const ledgerSum = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((acc, entry) => acc + entry.amount, 0);
  return STARTING_CREDITS + ledgerSum;
}

export function getWalletReconciliation(
  state: SkillSwapState,
  memberId: string,
): {
  startingCredits: number;
  bookingsSum: number;
  refundsSum: number;
  earningsSum: number;
  netLedgerSum: number;
  balance: number;
} {
  const entries = state.ledger.filter((e) => e.memberId === memberId);
  const bookingsSum = entries
    .filter((e) => e.type === 'booking')
    .reduce((s, e) => s + e.amount, 0);
  const refundsSum = entries
    .filter((e) => e.type === 'refund')
    .reduce((s, e) => s + e.amount, 0);
  const earningsSum = entries
    .filter((e) => e.type === 'earning')
    .reduce((s, e) => s + e.amount, 0);
  const netLedgerSum = bookingsSum + refundsSum + earningsSum;
  return {
    startingCredits: STARTING_CREDITS,
    bookingsSum,
    refundsSum,
    earningsSum,
    netLedgerSum,
    balance: STARTING_CREDITS + netLedgerSum,
  };
}

export function getActiveBookingsForLearner(
  state: SkillSwapState,
  learnerId: string,
): Booking[] {
  return state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked',
  );
}

export function getLearnerBookings(
  state: SkillSwapState,
  learnerId: string,
): Booking[] {
  return state.bookings
    .filter((b) => b.learnerId === learnerId)
    .sort((a, b) => a.startTimeMs - b.startTimeMs);
}

export function getMentorBookings(
  state: SkillSwapState,
  mentorId: string,
): Booking[] {
  return state.bookings
    .filter((b) => b.mentorId === mentorId)
    .sort((a, b) => a.startTimeMs - b.startTimeMs);
}

export function getOpenSlotsForOffer(
  offer: SkillOffer,
  nowMs: number = Date.now(),
): TimeSlot[] {
  return offer.slots
    .filter((slot) => slot.bookedByBookingId === null && slot.startTimeMs > nowMs)
    .sort((a, b) => a.startTimeMs - b.startTimeMs);
}

export function isOfferFullyBooked(
  offer: SkillOffer,
  nowMs: number = Date.now(),
): boolean {
  return getOpenSlotsForOffer(offer, nowMs).length === 0;
}

export function getOfferRatingStats(
  state: SkillSwapState,
  offer: SkillOffer,
): { average: number | null; count: number } {
  const newRatings = state.bookings.filter(
    (b) => b.offerId === offer.id && typeof b.rating === 'number',
  );
  const totalCount = offer.seedRatingCount + newRatings.length;
  if (totalCount === 0) {
    return { average: null, count: 0 };
  }
  const totalSum =
    offer.seedRatingSum +
    newRatings.reduce((acc, b) => acc + (b.rating ?? 0), 0);
  return {
    average: Math.round((totalSum / totalCount) * 10) / 10,
    count: totalCount,
  };
}

export function bookSlot(
  state: SkillSwapState,
  params: { learnerId: string; offerId: string; slotId: string },
  nowMs: number = Date.now(),
): ActionResult<Booking> {
  const { learnerId, offerId, slotId } = params;
  const learner = getMemberById(state, learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected member account was not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer was not found.' };
  }

  // Block 1: Self-booking
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      error: 'Booking blocked: you cannot book your own skill offer.',
    };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found.' };
  }

  // Block 2: Slot already taken or in the past
  if (slot.bookedByBookingId !== null) {
    return {
      ok: false,
      error:
        'Booking blocked: slot unavailable because it has already been booked by another learner.',
    };
  }

  if (slot.startTimeMs <= nowMs) {
    return {
      ok: false,
      error:
        'Booking blocked: this time slot is in the past and cannot be booked.',
    };
  }

  const activeBookings = getActiveBookingsForLearner(state, learnerId);

  // Block 3: Maximum 3 active bookings
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking blocked: booking limit reached. You already have ${MAX_ACTIVE_BOOKINGS} active bookings.`,
    };
  }

  // Block 4: Overlapping session time
  const slotEndMs = slot.startTimeMs + offer.durationMinutes * 60 * 1000;
  const conflictingBooking = activeBookings.find((existing) => {
    const existingEndMs =
      existing.startTimeMs + existing.durationMinutes * 60 * 1000;
    return slot.startTimeMs < existingEndMs && existing.startTimeMs < slotEndMs;
  });
  if (conflictingBooking) {
    return {
      ok: false,
      error: `Booking blocked: schedule overlap with your existing session "${conflictingBooking.offerTitle}" (${conflictingBooking.id}).`,
    };
  }

  // Block 5: Insufficient credits
  const currentBalance = getMemberBalance(state, learnerId);
  if (currentBalance < offer.creditCost) {
    return {
      ok: false,
      error: `Booking blocked: not enough credits. This session costs ${offer.creditCost} credits, but your balance is ${currentBalance} credits.`,
    };
  }

  const bookingId = `BK-${state.nextBookingSeq}`;
  const ledgerId = `LED-${state.nextLedgerSeq}`;

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    category: offer.category,
    slotId: slot.id,
    learnerId: learner.id,
    learnerName: learner.name,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    startTimeMs: slot.startTimeMs,
    durationMinutes: offer.durationMinutes,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAtMs: nowMs,
  };

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learner.id,
    type: 'booking',
    amount: -offer.creditCost,
    bookingId,
    offerTitle: offer.title,
    counterpartyName: offer.mentorName,
    note: 'Booked session',
    createdAtMs: nowMs,
  };

  const nextOffers = state.offers.map((o) =>
    o.id === offer.id
      ? {
          ...o,
          slots: o.slots.map((s) =>
            s.id === slot.id ? { ...s, bookedByBookingId: bookingId } : s,
          ),
        }
      : o,
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: [...state.bookings, newBooking],
    ledger: [...state.ledger, newLedgerEntry],
    nextBookingSeq: state.nextBookingSeq + 1,
    nextLedgerSeq: state.nextLedgerSeq + 1,
  };

  saveState(nextState);
  return {
    ok: true,
    state: nextState,
    data: newBooking,
    message: `Booking confirmed (${bookingId}). ${offer.creditCost} ${offer.creditCost === 1 ? 'credit' : 'credits'} deducted.`,
  };
}

export function previewCancellationRefund(
  booking: Booking,
  nowMs: number = Date.now(),
): {
  isFullRefund: boolean;
  refundAmount: number;
  msUntilStart: number;
} {
  const msUntilStart = booking.startTimeMs - nowMs;
  const isFullRefund = msUntilStart >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? booking.creditCost
    : Math.floor(booking.creditCost * 0.5);
  return { isFullRefund, refundAmount, msUntilStart };
}

export function cancelBooking(
  state: SkillSwapState,
  params: { learnerId: string; bookingId: string },
  nowMs: number = Date.now(),
): ActionResult<{ booking: Booking; refundAmount: number; isFullRefund: boolean }> {
  const { learnerId, bookingId } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }
  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      error: 'Only the learner who booked this session can cancel it.',
    };
  }
  if (booking.status === 'Completed') {
    return {
      ok: false,
      error: 'Cancellation not allowed: completed sessions cannot be cancelled.',
    };
  }
  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: 'This session has already been cancelled.',
    };
  }

  const { isFullRefund, refundAmount } = previewCancellationRefund(
    booking,
    nowMs,
  );

  const updatedBooking: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAtMs: nowMs,
    refundAmount,
  };

  const refundLedgerEntry: LedgerEntry = {
    id: `LED-${state.nextLedgerSeq}`,
    memberId: booking.learnerId,
    type: 'refund',
    amount: refundAmount,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    counterpartyName: booking.mentorName,
    note: isFullRefund
      ? 'Full refund (cancelled ≥ 2h before start)'
      : '50% refund rounded down (cancelled < 2h before start)',
    createdAtMs: nowMs,
  };

  // Free the slot so it can be booked again
  const nextOffers = state.offers.map((o) =>
    o.id === booking.offerId
      ? {
          ...o,
          slots: o.slots.map((s) =>
            s.id === booking.slotId ? { ...s, bookedByBookingId: null } : s,
          ),
        }
      : o,
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: state.bookings.map((b) =>
      b.id === booking.id ? updatedBooking : b,
    ),
    ledger: [...state.ledger, refundLedgerEntry],
    nextLedgerSeq: state.nextLedgerSeq + 1,
  };

  saveState(nextState);
  return {
    ok: true,
    state: nextState,
    data: { booking: updatedBooking, refundAmount, isFullRefund },
    message: `Session ${booking.id} cancelled. ${refundAmount} ${refundAmount === 1 ? 'credit' : 'credits'} refunded (${isFullRefund ? 'full refund ≥ 2h before start' : '50% rounded down < 2h before start'}) and slot reopened.`,
  };
}

export function completeBooking(
  state: SkillSwapState,
  params: { mentorId: string; bookingId: string },
  nowMs: number = Date.now(),
): ActionResult<Booking> {
  const { mentorId, bookingId } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }
  if (booking.mentorId !== mentorId) {
    return {
      ok: false,
      error: 'Only the mentor of this offer can mark the session completed.',
    };
  }
  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: 'Action blocked: a cancelled session cannot be marked as Completed.',
    };
  }
  if (booking.status === 'Completed') {
    return {
      ok: false,
      error: 'This session has already been marked as Completed.',
    };
  }
  if (nowMs < booking.startTimeMs) {
    return {
      ok: false,
      error:
        'Action blocked: a session can only be marked Completed after its start time.',
    };
  }

  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAtMs: nowMs,
  };

  const earningEntry: LedgerEntry = {
    id: `LED-${state.nextLedgerSeq}`,
    memberId: booking.mentorId,
    type: 'earning',
    amount: booking.creditCost,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    counterpartyName: booking.learnerName,
    note: 'Session completed',
    createdAtMs: nowMs,
  };

  const nextState: SkillSwapState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === booking.id ? updatedBooking : b,
    ),
    ledger: [...state.ledger, earningEntry],
    nextLedgerSeq: state.nextLedgerSeq + 1,
  };

  saveState(nextState);
  return {
    ok: true,
    state: nextState,
    data: updatedBooking,
    message: `Session ${booking.id} marked Completed. ${booking.creditCost} ${booking.creditCost === 1 ? 'credit' : 'credits'} added to your wallet.`,
  };
}

export function rateBooking(
  state: SkillSwapState,
  params: {
    learnerId: string;
    bookingId: string;
    rating: number;
    comment?: string;
  },
  nowMs: number = Date.now(),
): ActionResult<Booking> {
  const { learnerId, bookingId, rating, comment } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }
  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      error: 'Only the learner who attended this session can rate it.',
    };
  }
  if (booking.status !== 'Completed') {
    return {
      ok: false,
      error: 'Rating blocked: you can only rate a session after it is Completed.',
    };
  }
  if (typeof booking.rating === 'number') {
    return {
      ok: false,
      error: 'Rating blocked: you can only rate a completed session once.',
    };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return {
      ok: false,
      error: 'Rating must be a whole number between 1 and 5.',
    };
  }

  const updatedBooking: Booking = {
    ...booking,
    rating,
    reviewComment: comment?.trim() ? comment.trim() : undefined,
    ratedAtMs: nowMs,
  };

  const nextState: SkillSwapState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === booking.id ? updatedBooking : b,
    ),
  };

  saveState(nextState);
  return {
    ok: true,
    state: nextState,
    data: updatedBooking,
    message: `Submitted ${rating}/5 rating for "${booking.offerTitle}". Average rating updated.`,
  };
}

export function createOffer(
  state: SkillSwapState,
  params: {
    mentorId: string;
    title: string;
    description: string;
    category: SkillCategory;
    level: SkillLevel;
    durationMinutes: SessionDuration;
    creditCost: number;
    slotTimesMs: number[];
  },
  nowMs: number = Date.now(),
): ActionResult<SkillOffer> {
  const mentor = getMemberById(state, params.mentorId);
  if (!mentor) {
    return { ok: false, error: 'Mentor member account was not found.' };
  }

  const trimmedTitle = params.title.trim();
  if (trimmedTitle.length < 3) {
    return {
      ok: false,
      error: 'Offer title must be at least 3 characters long.',
    };
  }

  const trimmedDesc = params.description.trim();
  if (trimmedDesc.length < 8) {
    return {
      ok: false,
      error: 'Please enter a short description (at least 8 characters).',
    };
  }

  if (!SKILL_CATEGORIES.includes(params.category)) {
    return { ok: false, error: 'Please choose a valid skill category.' };
  }

  if (!SKILL_LEVELS.includes(params.level)) {
    return { ok: false, error: 'Please choose a valid skill level.' };
  }

  if (params.durationMinutes !== 30 && params.durationMinutes !== 60) {
    return { ok: false, error: 'Duration must be 30 or 60 minutes.' };
  }

  if (
    !Number.isInteger(params.creditCost) ||
    params.creditCost < 1 ||
    params.creditCost > 5
  ) {
    return {
      ok: false,
      error: 'Credit cost must be a whole number between 1 and 5.',
    };
  }

  if (!Array.isArray(params.slotTimesMs) || params.slotTimesMs.length === 0) {
    return {
      ok: false,
      error: 'At least one valid time slot is required to publish an offer.',
    };
  }

  const uniqueTimes = Array.from(new Set(params.slotTimesMs)).sort(
    (a, b) => a - b,
  );
  for (const t of uniqueTimes) {
    if (!Number.isFinite(t) || t <= nowMs) {
      return {
        ok: false,
        error: 'All time slots must be valid dates and times in the future.',
      };
    }
  }

  const offerId = `off-${state.nextOfferSeq}`;
  let slotSeq = state.nextSlotSeq;
  const slots: TimeSlot[] = uniqueTimes.map((t) => {
    const slotId = `slot-${slotSeq++}`;
    return {
      id: slotId,
      offerId,
      startTimeMs: t,
      bookedByBookingId: null,
    };
  });

  const newOffer: SkillOffer = {
    id: offerId,
    mentorId: mentor.id,
    mentorName: mentor.name,
    title: trimmedTitle,
    description: trimmedDesc,
    category: params.category,
    level: params.level,
    durationMinutes: params.durationMinutes,
    creditCost: params.creditCost,
    seedRatingSum: 0,
    seedRatingCount: 0,
    slots,
    createdAtMs: nowMs,
  };

  const nextState: SkillSwapState = {
    ...state,
    offers: [newOffer, ...state.offers],
    nextOfferSeq: state.nextOfferSeq + 1,
    nextSlotSeq: slotSeq,
  };

  saveState(nextState);
  return {
    ok: true,
    state: nextState,
    data: newOffer,
    message: `Published "${trimmedTitle}" with ${slots.length} open ${slots.length === 1 ? 'slot' : 'slots'}.`,
  };
}

export function getRecommendedOffers(
  state: SkillSwapState,
  memberId: string,
  nowMs: number = Date.now(),
): { offer: SkillOffer; reasonCategory: SkillCategory }[] {
  const memberBookings = state.bookings.filter(
    (b) => b.learnerId === memberId && b.status !== 'Cancelled',
  );
  if (memberBookings.length === 0) {
    return [];
  }
  const bookedCategories = new Set<SkillCategory>(
    memberBookings.map((b) => b.category),
  );
  const bookedOfferIds = new Set<string>(memberBookings.map((b) => b.offerId));

  return state.offers
    .filter(
      (o) =>
        o.mentorId !== memberId &&
        !bookedOfferIds.has(o.id) &&
        bookedCategories.has(o.category) &&
        !isOfferFullyBooked(o, nowMs),
    )
    .sort((a, b) => {
      const rA = getOfferRatingStats(state, a).average ?? 0;
      const rB = getOfferRatingStats(state, b).average ?? 0;
      return rB - rA;
    })
    .slice(0, 3)
    .map((offer) => ({ offer, reasonCategory: offer.category }));
}

export function getTopMentorsLeaderboard(state: SkillSwapState): Array<{
  member: Member;
  completedSessions: number;
  creditsEarned: number;
  activeOffers: number;
  avgRating: number | null;
}> {
  return state.members
    .map((member) => {
      const completed = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === 'Completed',
      );
      const creditsEarned = state.ledger
        .filter((l) => l.memberId === member.id && l.type === 'earning')
        .reduce((s, l) => s + l.amount, 0);
      const memberOffers = state.offers.filter((o) => o.mentorId === member.id);
      let ratingSum = 0;
      let ratingCount = 0;
      for (const offer of memberOffers) {
        const stats = getOfferRatingStats(state, offer);
        if (stats.average !== null && stats.count > 0) {
          ratingSum += stats.average * stats.count;
          ratingCount += stats.count;
        }
      }
      return {
        member,
        completedSessions: completed.length,
        creditsEarned,
        activeOffers: memberOffers.length,
        avgRating:
          ratingCount > 0
            ? Math.round((ratingSum / ratingCount) * 10) / 10
            : null,
      };
    })
    .sort((a, b) => {
      if (b.completedSessions !== a.completedSessions) {
        return b.completedSessions - a.completedSessions;
      }
      return (b.avgRating ?? 0) - (a.avgRating ?? 0);
    });
}
