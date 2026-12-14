import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  X,
} from 'lucide-react';
import { Booking, Member, SkillOffer, SkillSwapState } from '../types/skillswap';
import { MAX_ACTIVE_BOOKINGS } from '../store/seedData';
import {
  getActiveBookingsForLearner,
  getMemberBalance,
} from '../store/skillSwapEngine';
import { formatDateTime, formatRelativeTime } from '../utils/format';

interface BookingModalProps {
  offer: SkillOffer;
  state: SkillSwapState;
  activeMember: Member;
  nowMs: number;
  onConfirmBook: (
    offerId: string,
    slotId: string,
  ) => { ok: true; booking: Booking } | { ok: false; error: string };
  onClose: () => void;
  onGoToSessions: () => void;
}

export function BookingModal({
  offer,
  state,
  activeMember,
  nowMs,
  onConfirmBook,
  onClose,
  onGoToSessions,
}: BookingModalProps) {
  const sortedSlots = [...offer.slots].sort(
    (a, b) => a.startTimeMs - b.startTimeMs,
  );

  const firstOpenSlot = sortedSlots.find(
    (s) => s.bookedByBookingId === null && s.startTimeMs > nowMs,
  );

  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    firstOpenSlot?.id ?? sortedSlots[0]?.id ?? '',
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const balance = getMemberBalance(state, activeMember.id);
  const activeBookings = getActiveBookingsForLearner(state, activeMember.id);

  const handleBook = () => {
    setErrorMsg(null);
    if (!selectedSlotId) {
      setErrorMsg('Please select a time slot first.');
      return;
    }
    const res = onConfirmBook(offer.id, selectedSlotId);
    if (res.ok) {
      setConfirmedBooking(res.booking);
    } else {
      setErrorMsg(res.error);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-[2rem] border border-white/15 bg-[#0c0c0c] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#10b981]">
              {offer.category} · {offer.level} · {offer.durationMinutes} min
            </p>
            <h2
              id="booking-modal-title"
              className="mt-1 font-display text-xl font-bold tracking-[-0.03em] text-[#ebebeb]"
            >
              {confirmedBooking ? 'Booking Confirmed' : offer.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-2 text-[#ebebeb]/60 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        {confirmedBooking ? (
          <div className="px-6 py-6 space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-[#ccff00]/50 bg-[#ccff00]/10 p-4">
              <CheckCircle2 className="h-5 w-5 text-[#ccff00] shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <p className="font-bold text-[#ebebeb]">
                  Your session is booked!
                </p>
                <p className="text-xs text-[#ebebeb]/80">
                  Booking ID:{' '}
                  <strong className="font-mono font-bold text-[#ccff00]">
                    {confirmedBooking.id}
                  </strong>
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-black/60 p-4 text-xs">
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#ebebeb]/50">Skill</dt>
                <dd className="mt-0.5 font-semibold text-[#ebebeb]">
                  {confirmedBooking.offerTitle}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#ebebeb]/50">Mentor</dt>
                <dd className="mt-0.5 font-semibold text-[#ebebeb]">
                  {confirmedBooking.mentorName}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#ebebeb]/50">Time Slot</dt>
                <dd className="mt-0.5 font-mono text-[#ebebeb] tabular-nums">
                  {formatDateTime(confirmedBooking.startTimeMs)}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#ebebeb]/50">Credits Deducted</dt>
                <dd className="mt-0.5 font-mono font-bold text-[#ccff00] tabular-nums">
                  -{confirmedBooking.creditCost} cr (Balance: {balance} cr)
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/15 bg-white/[0.04] px-5 py-2 text-xs font-medium text-[#ebebeb] hover:bg-white/10"
              >
                Back to Marketplace
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToSessions();
                }}
                className="lime-pulse-btn rounded-full px-5 py-2 text-xs"
              >
                View in My Sessions
              </button>
            </div>
          </div>
        ) : (
          <div className="px-6 py-5 space-y-4">
            {/* Learner Summary Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs tabular-nums">
              <span className="text-[#ebebeb]/60">
                Mentor: <strong className="text-[#ebebeb]">{offer.mentorName}</strong>
              </span>
              <span className="text-[#ebebeb]/60">
                Cost: <strong className="font-mono text-[#ccff00]">{offer.creditCost} cr</strong>
              </span>
              <span className="text-[#ebebeb]/60">
                Balance: <strong className="font-mono text-[#ebebeb]">{balance} cr</strong>
              </span>
              <span className="text-[#ebebeb]/60">
                Active: <strong className="font-mono text-[#10b981]">{activeBookings.length}/{MAX_ACTIVE_BOOKINGS}</strong>
              </span>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-rose-400/50 bg-rose-500/15 px-4 py-3 text-xs font-medium text-[#ebebeb]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Slot Picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/70">
                  Select a Time Slot
                </label>
                <span className="font-mono text-[10px] uppercase text-[#ebebeb]/45">
                  1 learner per slot
                </span>
              </div>

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {sortedSlots.map((slot) => {
                  const isTaken = slot.bookedByBookingId !== null;
                  const isPast = slot.startTimeMs <= nowMs;
                  const isSelected = selectedSlotId === slot.id;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setErrorMsg(null);
                      }}
                      className={`w-full flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-xs transition-colors ${
                        isSelected
                          ? 'border-[#ccff00] bg-[#ccff00]/10 ring-1 ring-[#ccff00]'
                          : isTaken || isPast
                            ? 'border-white/10 bg-black/50 text-[#ebebeb]/50 hover:border-white/25'
                            : 'border-white/15 bg-white/[0.03] hover:border-white/35'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <CalendarClock className="h-4 w-4 text-[#ebebeb]/45 shrink-0" />
                        <div>
                          <div className="font-mono font-medium text-[#ebebeb] tabular-nums">
                            {formatDateTime(slot.startTimeMs)}
                          </div>
                          <div className="text-[11px] text-[#ebebeb]/50 tabular-nums">
                            {formatRelativeTime(slot.startTimeMs, nowMs)}
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-[11px] font-bold uppercase">
                        {isTaken ? (
                          <span className="text-rose-400">Taken</span>
                        ) : isPast ? (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <Clock className="h-3 w-3" />
                            Past
                          </span>
                        ) : (
                          <span className="text-[#ccff00]">Available</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/15 bg-white/[0.04] px-5 py-2 text-xs font-medium text-[#ebebeb] hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBook}
                className="lime-pulse-btn rounded-full px-5 py-2 text-xs"
              >
                Confirm Booking ({offer.creditCost} cr)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
