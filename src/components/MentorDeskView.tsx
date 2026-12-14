import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Member,
  SessionDuration,
  SkillCategory,
  SkillLevel,
  SkillSwapState,
} from '../types/skillswap';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  getMentorBookings,
  getOfferRatingStats,
  getOpenSlotsForOffer,
} from '../store/skillSwapEngine';
import {
  formatDateTime,
  formatRelativeTime,
  formatToDateTimeLocalValue,
} from '../utils/format';

interface MentorDeskViewProps {
  state: SkillSwapState;
  activeMember: Member;
  nowMs: number;
  onCreateOffer: (payload: {
    title: string;
    description: string;
    category: SkillCategory;
    level: SkillLevel;
    durationMinutes: SessionDuration;
    creditCost: number;
    slotTimesMs: number[];
  }) => boolean;
  onCompleteBooking: (bookingId: string) => void;
}

export function MentorDeskView({
  state,
  activeMember,
  nowMs,
  onCreateOffer,
  onCompleteBooking,
}: MentorDeskViewProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [durationMinutes, setDurationMinutes] = useState<SessionDuration>(60);
  const [creditCost, setCreditCost] = useState<string>('3');
  const [slotInput, setSlotInput] = useState<string>(() =>
    formatToDateTimeLocalValue(Date.now() + 24 * 60 * 60 * 1000),
  );
  const [slotListMs, setSlotListMs] = useState<number[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const mentorBookings = useMemo(
    () => getMentorBookings(state, activeMember.id),
    [state, activeMember.id],
  );

  const mentorOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === activeMember.id),
    [state.offers, activeMember.id],
  );

  const handleAddSlot = () => {
    setFormError(null);
    if (!slotInput) {
      setFormError('Please select a date and time before adding a slot.');
      return;
    }
    const parsedMs = new Date(slotInput).getTime();
    if (!Number.isFinite(parsedMs)) {
      setFormError('Invalid date/time format.');
      return;
    }
    if (parsedMs <= Date.now()) {
      setFormError('Time slots must be in the future.');
      return;
    }
    if (slotListMs.includes(parsedMs)) {
      setFormError('That exact time slot is already in your list.');
      return;
    }
    setSlotListMs((prev) => [...prev, parsedMs].sort((a, b) => a - b));
  };

  const handleAddQuickSlot = (hoursAhead: number) => {
    setFormError(null);
    const d = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    const ms = d.getTime();
    if (!slotListMs.includes(ms)) {
      setSlotListMs((prev) => [...prev, ms].sort((a, b) => a - b));
    }
  };

  const handleSubmitOffer = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedCost = Number(creditCost);
    if (!title.trim()) {
      setFormError('Offer title cannot be empty.');
      return;
    }
    if (title.trim().length < 3) {
      setFormError('Offer title must be at least 3 characters long.');
      return;
    }
    if (description.trim().length < 8) {
      setFormError('Description must be at least 8 characters.');
      return;
    }
    if (!Number.isInteger(parsedCost) || parsedCost < 1 || parsedCost > 5) {
      setFormError('Credit cost must be a whole number between 1 and 5.');
      return;
    }
    if (slotListMs.length === 0) {
      setFormError('At least one time slot is required to create an offer.');
      return;
    }
    if (slotListMs.some((ms) => ms <= Date.now())) {
      setFormError('All time slots must be valid dates and times in the future.');
      return;
    }

    const ok = onCreateOffer({
      title,
      description,
      category,
      level,
      durationMinutes,
      creditCost: parsedCost,
      slotTimesMs: slotListMs,
    });

    if (ok) {
      setTitle('');
      setDescription('');
      setCreditCost('3');
      setSlotListMs([]);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="border-b border-white/10 pb-7">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ccff00]">
          Teaching Studio
        </div>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-[-0.05em] text-[#ebebeb]">
          Mentor Desk
        </h1>
        <p className="mt-2 text-sm text-[#ebebeb]/60">
          Publish skill offers for {activeMember.name}, review upcoming learner bookings, and mark started sessions Completed to earn credits.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Create Offer Form */}
        <section
          aria-label="Create a skill offer"
          className="lg:col-span-5 glass-card rounded-[2rem] p-6 h-fit"
        >
          <h2 className="font-display text-lg font-semibold text-[#ebebeb]">
            Create New Skill Offer
          </h2>
          <p className="mt-1 text-xs text-[#ebebeb]/60">
            All fields and at least one future time slot are required. Credit cost is 1–5 credits.
          </p>

          <form onSubmit={handleSubmitOffer} noValidate className="mt-5 space-y-4">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-rose-400/50 bg-rose-500/15 px-3.5 py-2.5 text-xs text-[#ebebeb]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="offer-title"
                className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
              >
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Intro to PostgreSQL Indexing"
                className="w-full rounded-xl border border-white/10 bg-black/70 px-3.5 py-2.5 text-sm text-[#ebebeb] placeholder:text-[#ebebeb]/35 focus:border-[#ccff00] focus:outline-none focus:ring-2 focus:ring-[#ccff00]/20"
              />
            </div>

            <div>
              <label
                htmlFor="offer-desc"
                className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
              >
                Session Description
              </label>
              <textarea
                id="offer-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What learners will practice and take away..."
                className="w-full rounded-xl border border-white/10 bg-black/70 px-3.5 py-2.5 text-sm text-[#ebebeb] placeholder:text-[#ebebeb]/35 focus:border-[#ccff00] focus:outline-none focus:ring-2 focus:ring-[#ccff00]/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-category"
                  className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="w-full rounded-xl border border-white/10 bg-black/70 px-3 py-2.5 text-sm text-[#ebebeb] focus:border-[#ccff00] focus:outline-none"
                >
                  {SKILL_CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-[#0c0c0c]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
                >
                  Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="w-full rounded-xl border border-white/10 bg-black/70 px-3 py-2.5 text-sm text-[#ebebeb] focus:border-[#ccff00] focus:outline-none"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl} className="bg-[#0c0c0c]">
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-duration"
                  className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
                >
                  Duration
                </label>
                <select
                  id="offer-duration"
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(Number(e.target.value) as SessionDuration)
                  }
                  className="w-full rounded-xl border border-white/10 bg-black/70 px-3 py-2.5 text-sm text-[#ebebeb] focus:border-[#ccff00] focus:outline-none"
                >
                  <option value={30} className="bg-[#0c0c0c]">30 minutes</option>
                  <option value={60} className="bg-[#0c0c0c]">60 minutes</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-credits"
                  className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
                >
                  Credit Cost (1–5)
                </label>
                <input
                  id="offer-credits"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  value={creditCost}
                  onChange={(e) => setCreditCost(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/70 px-3 py-2.5 font-mono text-sm font-bold text-[#ccff00] focus:border-[#ccff00] focus:outline-none"
                />
              </div>
            </div>

            {/* Time Slots Builder */}
            <div className="border-t border-white/10 pt-4">
              <label
                htmlFor="offer-slot-picker"
                className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-2"
              >
                Available Time Slots (at least 1 required)
              </label>
              <div className="flex gap-2">
                <input
                  id="offer-slot-picker"
                  type="datetime-local"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="flex-1 rounded-xl border border-white/10 bg-black/70 px-3 py-2 text-xs text-[#ebebeb] focus:border-[#ccff00] focus:outline-none [color-scheme:dark]"
                />
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="inline-flex items-center gap-1 rounded-full border border-[#ccff00]/60 bg-[#ccff00]/10 px-4 py-2 text-xs font-semibold text-[#ccff00] hover:bg-[#ccff00]/20 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Slot
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddQuickSlot(5)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-[#ebebeb]/70 hover:border-[#ccff00]/50 hover:text-[#ccff00]"
                >
                  +5h from now
                </button>
                <button
                  type="button"
                  onClick={() => handleAddQuickSlot(26)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-[#ebebeb]/70 hover:border-[#ccff00]/50 hover:text-[#ccff00]"
                >
                  +Tomorrow
                </button>
                <button
                  type="button"
                  onClick={() => handleAddQuickSlot(50)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-[#ebebeb]/70 hover:border-[#ccff00]/50 hover:text-[#ccff00]"
                >
                  +2 Days
                </button>
              </div>

              {slotListMs.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  {slotListMs.map((ms) => (
                    <li
                      key={ms}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-black/60 px-3.5 py-2 text-xs"
                    >
                      <span className="font-mono text-[#ccff00] tabular-nums">
                        {formatDateTime(ms)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSlotListMs((prev) => prev.filter((x) => x !== ms))
                        }
                        aria-label="Remove slot"
                        className="rounded-lg p-1 text-[#ebebeb]/50 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 text-xs text-[#ebebeb]/45">
                  No slots added yet.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="lime-pulse-btn w-full rounded-full px-5 py-3 text-sm"
            >
              Publish Skill Offer
            </button>
          </form>
        </section>

        {/* Right: Incoming Bookings + Your Offers */}
        <div className="lg:col-span-7 space-y-6">
          <section
            aria-label="Bookings on your offers"
            className="glass-card rounded-[2rem] overflow-hidden"
          >
            <div className="border-b border-white/10 px-6 py-4">
              <h2 className="font-display text-base font-semibold text-[#ebebeb]">
                Bookings on Your Offers ({mentorBookings.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#ebebeb]/60">
                Sorted chronologically by start time. Credits move to your wallet only when you mark a started session Completed.
              </p>
            </div>

            {mentorBookings.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-semibold text-[#ebebeb]">
                  No learner bookings on your offers yet
                </p>
                <p className="mt-1 text-xs text-[#ebebeb]/60">
                  Switch to another demo member to book one of {activeMember.name}&apos;s offers and test completion here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {mentorBookings.map((booking) => {
                  const hasStarted = nowMs >= booking.startTimeMs;
                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#ebebeb]/60">
                          <span className="font-mono font-bold text-[#ebebeb]">
                            {booking.id}
                          </span>
                          <span aria-hidden="true">·</span>
                          {booking.status === 'Booked' && (
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#10b981]">
                              <Clock className="h-3.5 w-3.5" />
                              Booked
                            </span>
                          )}
                          {booking.status === 'Completed' && (
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#ccff00]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Completed
                            </span>
                          )}
                          {booking.status === 'Cancelled' && (
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#ebebeb]/45">
                              <Ban className="h-3.5 w-3.5" />
                              Cancelled
                            </span>
                          )}
                        </div>

                        <div className="font-display font-semibold text-base text-[#ebebeb]">
                          {booking.offerTitle}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#ebebeb]/65 tabular-nums">
                          <span>
                            Learner:{' '}
                            <strong className="font-medium text-[#ebebeb]">
                              {booking.learnerName}
                            </strong>
                          </span>
                          <span>
                            Start: {formatDateTime(booking.startTimeMs)} (
                            {formatRelativeTime(booking.startTimeMs, nowMs)})
                          </span>
                          <span className="font-mono font-bold text-[#ccff00]">
                            {booking.creditCost} cr
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {booking.status === 'Booked' && (
                          <div className="flex flex-col items-start sm:items-end gap-1">
                            <button
                              type="button"
                              onClick={() => onCompleteBooking(booking.id)}
                              className={`rounded-full px-4 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                                hasStarted
                                  ? 'lime-pulse-btn'
                                  : 'border border-white/15 bg-white/[0.04] text-[#ebebeb]/70 hover:border-rose-400/60 hover:text-rose-300'
                              }`}
                            >
                              Mark Completed
                            </button>
                            {!hasStarted && (
                              <span className="font-mono text-[10px] text-[#ebebeb]/45">
                                Available after start time
                              </span>
                            )}
                          </div>
                        )}
                        {booking.status === 'Completed' && (
                          <span className="font-mono text-xs font-bold text-[#ccff00]">
                            +{booking.creditCost} cr credited
                          </span>
                        )}
                        {booking.status === 'Cancelled' && (
                          <span className="font-mono text-xs text-[#ebebeb]/45">
                            Cancelled (cannot complete)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Mentor's Active Offers Summary */}
          <section
            aria-label="Your published offers"
            className="glass-card rounded-[2rem] overflow-hidden"
          >
            <div className="border-b border-white/10 px-6 py-4">
              <h2 className="font-display text-base font-semibold text-[#ebebeb]">
                Your Published Offers ({mentorOffers.length})
              </h2>
            </div>

            {mentorOffers.length === 0 ? (
              <div className="px-6 py-8 text-center text-xs text-[#ebebeb]/60">
                You have not published any skill offers yet.
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {mentorOffers.map((offer) => {
                  const openCount = getOpenSlotsForOffer(offer, nowMs).length;
                  const rating = getOfferRatingStats(state, offer);
                  return (
                    <div
                      key={offer.id}
                      className="flex items-center justify-between gap-4 px-6 py-4"
                    >
                      <div>
                        <div className="font-display text-sm font-semibold text-[#ebebeb]">
                          {offer.title}
                        </div>
                        <div className="mt-0.5 font-mono text-xs text-[#ebebeb]/60 tabular-nums">
                          {offer.category} · {offer.level} · {offer.durationMinutes}m ·{' '}
                          <span className="text-[#ccff00]">{offer.creditCost} cr</span>
                        </div>
                      </div>
                      <div className="text-right text-xs tabular-nums shrink-0">
                        <div className={`font-mono font-semibold ${openCount === 0 ? 'text-rose-400' : 'text-[#10b981]'}`}>
                          {openCount === 0
                            ? 'Fully Booked'
                            : `${openCount} open ${openCount === 1 ? 'slot' : 'slots'}`}
                        </div>
                        <div className="text-[#ebebeb]/60">
                          {rating.average !== null
                            ? `★ ${rating.average.toFixed(1)} (${rating.count})`
                            : 'No ratings yet'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
