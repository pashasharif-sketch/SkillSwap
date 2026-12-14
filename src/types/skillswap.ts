export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Languages'
  | 'Math & Science'
  | 'Music'
  | 'Career & Writing';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionDuration = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'booking' | 'refund' | 'earning';

export type AppModule = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

export interface Member {
  id: string;
  name: string;
  major: string;
  year: string;
  bio: string;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTimeMs: number;
  bookedByBookingId: string | null;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  mentorName: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: SessionDuration;
  creditCost: number;
  seedRatingSum: number;
  seedRatingCount: number;
  slots: TimeSlot[];
  createdAtMs: number;
}

export interface Booking {
  id: string;
  offerId: string;
  offerTitle: string;
  category: SkillCategory;
  slotId: string;
  learnerId: string;
  learnerName: string;
  mentorId: string;
  mentorName: string;
  startTimeMs: number;
  durationMinutes: SessionDuration;
  creditCost: number;
  status: BookingStatus;
  createdAtMs: number;
  cancelledAtMs?: number;
  completedAtMs?: number;
  refundAmount?: number;
  rating?: number;
  reviewComment?: string;
  ratedAtMs?: number;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number;
  bookingId: string;
  offerTitle: string;
  counterpartyName: string;
  note: string;
  createdAtMs: number;
}

export interface SkillSwapState {
  version: number;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  activeMemberId: string;
  rollNumber: string;
  theme: 'light' | 'dark';
  nextBookingSeq: number;
  nextLedgerSeq: number;
  nextOfferSeq: number;
  nextSlotSeq: number;
}

export type ActionResult<T = undefined> =
  | { ok: true; state: SkillSwapState; data: T; message: string }
  | { ok: false; error: string };
