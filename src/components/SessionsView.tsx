import { useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  List,
  Star,
} from 'lucide-react';
import { Booking, BookingStatus, Member, SkillSwapState } from '../types/skillswap';
import {
  getLearnerBookings,
  previewCancellationRefund,
} from '../store/skillSwapEngine';
import {
  formatDateTime,
  formatDayHeader,
  formatRelativeTime,
  formatTimeOnly,
} from '../utils/format';

interface SessionsViewProps {
  state: SkillSwapState;
  activeMember: Member;
  nowMs: number;
  onCancelBooking: (bookingId: string) => void;
  onRateBooking: (bookingId: string, rating: number, comment?: string) => void;
  onGoToMarketplace: () => void;
}

export function SessionsView({
  state,
  activeMember,
  nowMs,
  onCancelBooking,
  onRateBooking,
  onGoToMarketplace,
}: SessionsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [ratingDrafts, setRatingDrafts] = useState<Record<string, number>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const allSessions = useMemo(
    () => getLearnerBookings(state, activeMember.id),
    [state, activeMember.id],
  );

  const filteredSessions = useMemo(() => {
    if (statusFilter === 'All') return allSessions;
    return allSessions.filter((b) => b.status === statusFilter);
  }, [allSessions, statusFilter]);

  const calendarGroups = useMemo(() => {
    const activeUpcoming = allSessions.filter((b) => b.status !== 'Cancelled');
    const groups = new Map<string, { dayMs: number; items: Booking[] }>();
    for (const booking of activeUpcoming) {
      const d = new Date(booking.startTimeMs);
      const dayKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const existing = groups.get(dayKey);
      if (existing) {
        existing.items.push(booking);
      } else {
        groups.set(dayKey, { dayMs: booking.startTimeMs, items: [booking] });
      }
    }
    return Array.from(groups.values()).sort((a, b) => a.dayMs - b.dayMs);
  }, [allSessions]);

  const renderStatusLabel = (status: BookingStatus) => {
    if (status === 'Booked') {
      return (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#10b981]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Booked
        </span>
      );
    }
    if (status === 'Completed') {
      return (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#ccff00]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Completed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#ebebeb]/45">
        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
        Cancelled
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ccff00]">
            Learner Schedule
          </div>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-[-0.05em] text-[#ebebeb]">
            My Sessions
          </h1>
          <p className="mt-2 text-sm text-[#ebebeb]/60">
            Track bookings, cancel under the 2-hour refund rule, and rate completed sessions once.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'list'
                ? 'bg-[#ccff00] text-black font-semibold'
                : 'text-[#ebebeb]/65 hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'calendar'
                ? 'bg-[#ccff00] text-black font-semibold'
                : 'text-[#ebebeb]/65 hover:text-white'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Calendar
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      {viewMode === 'list' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md">
            {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-[#ebebeb] text-black font-semibold'
                    : 'text-[#ebebeb]/60 hover:text-white'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <p className="font-mono text-[11px] uppercase tracking-wider text-[#ebebeb]/50">
            ≥ 2h before start: 100% refund · &lt; 2h: 50% rounded down
          </p>
        </div>
      )}

      {allSessions.length === 0 ? (
        <div className="glass-card rounded-[2rem] px-6 py-14 text-center">
          <p className="font-display text-lg font-semibold text-[#ebebeb]">
            You haven&apos;t booked any sessions yet
          </p>
          <p className="mt-1 text-sm text-[#ebebeb]/60">
            Browse the Skill Marketplace to reserve a 30- or 60-minute session with a peer mentor.
          </p>
          <button
            type="button"
            onClick={onGoToMarketplace}
            className="lime-pulse-btn mt-5 rounded-full px-5 py-2.5 text-xs"
          >
            Browse Marketplace
          </button>
        </div>
      ) : viewMode === 'calendar' ? (
        <section aria-label="Calendar schedule of sessions" className="space-y-4">
          {calendarGroups.length === 0 ? (
            <div className="glass-card rounded-[2rem] px-6 py-12 text-center text-sm text-[#ebebeb]/60">
              No active or completed sessions on your calendar.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {calendarGroups.map((group) => (
                <div
                  key={formatDayHeader(group.dayMs)}
                  className="glass-card rounded-[2rem] p-5"
                >
                  <h2 className="font-mono text-xs font-bold uppercase tracking-[0.15em] text-[#ccff00] border-b border-white/10 pb-3">
                    {formatDayHeader(group.dayMs)}
                  </h2>
                  <div className="mt-4 space-y-3">
                    {group.items.map((booking) => (
                      <div
                        key={`cal-${booking.id}`}
                        className="rounded-2xl border border-white/10 bg-black/50 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#ebebeb] tabular-nums">
                            {formatTimeOnly(booking.startTimeMs)} ({booking.durationMinutes}m)
                          </span>
                          {renderStatusLabel(booking.status)}
                        </div>
                        <div className="mt-1.5 font-display font-semibold text-sm text-[#ebebeb]">
                          {booking.offerTitle}
                        </div>
                        <div className="mt-0.5 text-xs text-[#ebebeb]/55">
                          Mentor: {booking.mentorName} · {booking.id}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : filteredSessions.length === 0 ? (
        <div className="glass-card rounded-[2rem] px-6 py-12 text-center text-sm text-[#ebebeb]/60">
          No sessions with status &ldquo;{statusFilter}&rdquo;.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSessions.map((booking) => {
            const refundPreview = previewCancellationRefund(booking, nowMs);
            const selectedRating = ratingDrafts[booking.id] ?? 5;
            const commentDraft = commentDrafts[booking.id] ?? '';

            return (
              <article
                key={booking.id}
                className="glass-card rounded-[2rem] p-6 hover:border-[#ccff00]/30 transition-colors"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  {/* Left */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#ebebeb]/60">
                      <span className="font-mono font-bold text-[#ebebeb]">
                        {booking.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      {renderStatusLabel(booking.status)}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono uppercase tracking-wider text-[11px]">
                        {booking.category}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-[#ebebeb]">
                      {booking.offerTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#ebebeb]/65 tabular-nums">
                      <span>
                        Mentor:{' '}
                        <strong className="font-medium text-[#ebebeb]">
                          {booking.mentorName}
                        </strong>
                      </span>
                      <span>
                        When:{' '}
                        <strong className="font-medium text-[#ebebeb]">
                          {formatDateTime(booking.startTimeMs)}
                        </strong>{' '}
                        ({formatRelativeTime(booking.startTimeMs, nowMs)})
                      </span>
                      <span>Duration: {booking.durationMinutes} min</span>
                      <span>
                        Cost:{' '}
                        <strong className="font-mono font-bold text-[#ccff00]">
                          {booking.creditCost} cr
                        </strong>
                      </span>
                    </div>

                    {booking.status === 'Cancelled' && (
                      <p className="pt-1 text-xs font-medium text-[#10b981]">
                        Cancelled — refunded {booking.refundAmount ?? 0}{' '}
                        {booking.refundAmount === 1 ? 'credit' : 'credits'} to your wallet; time slot released.
                      </p>
                    )}
                  </div>

                  {/* Right */}
                  <div className="flex flex-col items-start gap-3 lg:items-end shrink-0">
                    {booking.status === 'Booked' && (
                      <>
                        {confirmCancelId === booking.id ? (
                          <div className="rounded-2xl border border-rose-400/50 bg-rose-500/10 p-4 text-xs">
                            <p className="font-medium text-[#ebebeb]">
                              {refundPreview.isFullRefund
                                ? `≥ 2h before start: Full refund of ${refundPreview.refundAmount} ${refundPreview.refundAmount === 1 ? 'credit' : 'credits'}.`
                                : `< 2h before start: 50% refund (rounded down) = ${refundPreview.refundAmount} ${refundPreview.refundAmount === 1 ? 'credit' : 'credits'}.`}
                            </p>
                            <div className="mt-3 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onCancelBooking(booking.id);
                                  setConfirmCancelId(null);
                                }}
                                className="rounded-full bg-rose-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-600 transition-colors"
                              >
                                Confirm Cancellation
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(null)}
                                className="rounded-full border border-white/20 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-[#ebebeb] hover:bg-white/10"
                              >
                                Keep Booking
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-start lg:items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(booking.id)}
                              className="rounded-full border border-rose-400/50 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition-colors whitespace-nowrap"
                            >
                              Cancel Session
                            </button>
                            <span className="font-mono text-[11px] text-[#ebebeb]/50 tabular-nums">
                              Refund if cancelled now: {refundPreview.refundAmount} cr (
                              {refundPreview.isFullRefund ? '100%' : '50% rounded down'})
                            </span>
                          </div>
                        )}
                      </>
                    )}

                    {booking.status === 'Completed' && (
                      <div className="w-full lg:w-auto">
                        {typeof booking.rating === 'number' ? (
                          <div className="flex items-center gap-2 rounded-full border border-[#ccff00]/40 bg-[#ccff00]/10 px-4 py-2 text-xs text-[#ebebeb]">
                            <div className="flex items-center gap-0.5" aria-label={`Rated ${booking.rating} out of 5`}>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star
                                  key={n}
                                  className={`h-3.5 w-3.5 ${
                                    n <= (booking.rating ?? 0)
                                      ? 'fill-[#ccff00] text-[#ccff00]'
                                      : 'text-white/20'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="font-mono font-bold text-[#ccff00] tabular-nums">
                              Rated {booking.rating}/5
                            </span>
                            <span className="text-[#ebebeb]/65">
                              · Review locked
                            </span>
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-white/10 bg-black/50 p-4">
                            <div className="text-xs font-semibold text-[#ebebeb]">
                              Rate this completed session (1–5)
                            </div>
                            <div className="mt-2 flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() =>
                                    setRatingDrafts((prev) => ({
                                      ...prev,
                                      [booking.id]: star,
                                    }))
                                  }
                                  aria-label={`Select ${star} star${star > 1 ? 's' : ''}`}
                                  className="rounded-lg p-1 hover:bg-white/10"
                                >
                                  <Star
                                    className={`h-4 w-4 ${
                                      star <= selectedRating
                                        ? 'fill-[#ccff00] text-[#ccff00]'
                                        : 'text-white/20'
                                    }`}
                                  />
                                </button>
                              ))}
                              <span className="ml-2 font-mono text-xs font-bold text-[#ccff00] tabular-nums">
                                {selectedRating}/5
                              </span>
                            </div>
                            <div className="mt-2.5 flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={commentDraft}
                                onChange={(e) =>
                                  setCommentDrafts((prev) => ({
                                    ...prev,
                                    [booking.id]: e.target.value,
                                  }))
                                }
                                placeholder="Optional feedback..."
                                aria-label="Optional session feedback"
                                className="rounded-xl border border-white/10 bg-black/70 px-3 py-1.5 text-xs text-[#ebebeb] placeholder:text-[#ebebeb]/35 focus:border-[#ccff00] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onRateBooking(
                                    booking.id,
                                    selectedRating,
                                    commentDraft,
                                  )
                                }
                                className="lime-pulse-btn rounded-full px-4 py-1.5 text-xs whitespace-nowrap shrink-0"
                              >
                                Submit Rating
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
