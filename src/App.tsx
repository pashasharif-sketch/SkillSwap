import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import {
  AppModule,
  SessionDuration,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
} from './types/skillswap';
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  getActiveBookingsForLearner,
  getMemberBalance,
  getMemberById,
  loadState,
  rateBooking,
  resetDemoState,
  saveState,
} from './store/skillSwapEngine';
import { TopBar } from './components/TopBar';
import { WorkspaceBar } from './components/WorkspaceBar';
import { MarketplaceView } from './components/MarketplaceView';
import { WalletView } from './components/WalletView';
import { SessionsView } from './components/SessionsView';
import { MentorDeskView } from './components/MentorDeskView';
import { BookingModal } from './components/BookingModal';
import { LeaderboardModal } from './components/LeaderboardModal';

interface ToastBanner {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [state, setState] = useState<SkillSwapState>(() => loadState());
  const [activeModule, setActiveModule] = useState<AppModule>('marketplace');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [bookingOfferId, setBookingOfferId] = useState<string | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const [resetCount, setResetCount] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const activeMember =
    getMemberById(state, state.activeMemberId) ?? state.members[0];
  const balance = getMemberBalance(state, activeMember.id);
  const activeBookingsCount = getActiveBookingsForLearner(
    state,
    activeMember.id,
  ).length;

  const selectedBookingOffer: SkillOffer | undefined = bookingOfferId
    ? state.offers.find((o) => o.id === bookingOfferId)
    : undefined;

  const handleSelectMember = (memberId: string) => {
    const nextState: SkillSwapState = {
      ...state,
      activeMemberId: memberId,
    };
    saveState(nextState);
    setState(nextState);
    setBookingOfferId(null);
    const member = getMemberById(nextState, memberId);
    if (member) {
      setToast({
        type: 'success',
        message: `Switched active member to ${member.name}.`,
      });
    }
  };

  const handleUpdateRollNumber = (nextRoll: string) => {
    const nextState: SkillSwapState = {
      ...state,
      rollNumber: nextRoll,
    };
    saveState(nextState);
    setState(nextState);
  };

  const handleResetDemo = () => {
    const freshNow = Date.now();
    const fresh = resetDemoState(state);
    setNowMs(freshNow);
    setState(fresh);
    setBookingOfferId(null);
    setResetCount((c) => c + 1);
    setToast({
      type: 'success',
      message: 'Demo data restored to initial starting state.',
    });
  };

  const handleConfirmBooking = (offerId: string, slotId: string) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = bookSlot(
      state,
      { learnerId: activeMember.id, offerId, slotId },
      currentNow,
    );
    if (res.ok) {
      setState(res.state);
      setToast({ type: 'success', message: res.message });
      return { ok: true as const, booking: res.data };
    }
    return { ok: false as const, error: res.error };
  };

  const handleCancelBooking = (bookingId: string) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = cancelBooking(
      state,
      { learnerId: activeMember.id, bookingId },
      currentNow,
    );
    if (res.ok) {
      setState(res.state);
      setToast({ type: 'success', message: res.message });
    } else {
      setToast({ type: 'error', message: res.error });
    }
  };

  const handleRateBooking = (
    bookingId: string,
    rating: number,
    comment?: string,
  ) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = rateBooking(
      state,
      { learnerId: activeMember.id, bookingId, rating, comment },
      currentNow,
    );
    if (res.ok) {
      setState(res.state);
      setToast({ type: 'success', message: res.message });
    } else {
      setToast({ type: 'error', message: res.error });
    }
  };

  const handleCreateOffer = (payload: {
    title: string;
    description: string;
    category: SkillCategory;
    level: SkillLevel;
    durationMinutes: SessionDuration;
    creditCost: number;
    slotTimesMs: number[];
  }): boolean => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = createOffer(
      state,
      { mentorId: activeMember.id, ...payload },
      currentNow,
    );
    if (res.ok) {
      setState(res.state);
      setToast({ type: 'success', message: res.message });
      return true;
    }
    setToast({ type: 'error', message: res.error });
    return false;
  };

  const handleCompleteBooking = (bookingId: string) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = completeBooking(
      state,
      { mentorId: activeMember.id, bookingId },
      currentNow,
    );
    if (res.ok) {
      setState(res.state);
      setToast({ type: 'success', message: res.message });
    } else {
      setToast({ type: 'error', message: res.error });
    }
  };

  return (
    <div className="min-h-screen bg-black p-2 sm:p-4 lg:p-6 text-[#ebebeb]">
      {/* Floating Shell Container */}
      <div className="relative mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1600px] flex-col overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] bg-[#0c0c0c] ring-1 ring-white/10 shadow-2xl">
        {/* 60x60 Grid Pattern, Glow Spheres (120px blur), and Noise Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <div className="obsidian-grid-bg absolute inset-0" />
          <div
            className="absolute -top-36 right-[-8%] h-[420px] w-[420px] rounded-full opacity-20 blur-[120px]"
            style={{ background: '#ccff00' }}
          />
          <div
            className="absolute bottom-24 left-[-8%] h-[380px] w-[380px] rounded-full opacity-15 blur-[120px]"
            style={{ background: '#10b981' }}
          />
          <div className="obsidian-noise absolute inset-0 opacity-[0.12]" />
        </div>

        <TopBar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          members={state.members}
          activeMemberId={activeMember.id}
          onSelectMember={handleSelectMember}
          state={state}
        />

        <WorkspaceBar
          activeMember={activeMember}
          balance={balance}
          activeBookingsCount={activeBookingsCount}
          rollNumber={state.rollNumber}
          onUpdateRollNumber={handleUpdateRollNumber}
          onResetDemo={handleResetDemo}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />

        {/* Global Toast Notification */}
        {toast && (
          <div className="relative z-20 mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-8">
            <div
              role={toast.type === 'error' ? 'alert' : 'status'}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm backdrop-blur-md ${
                toast.type === 'error'
                  ? 'border-rose-400/50 bg-rose-500/15 text-[#ebebeb]'
                  : 'border-[#ccff00]/50 bg-[#ccff00]/10 text-[#ebebeb]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {toast.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#ccff00]" />
                )}
                <span className="font-medium">{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-[#ebebeb]/60 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="relative z-10 flex-1">
          {activeModule === 'marketplace' && (
            <MarketplaceView
              state={state}
              nowMs={nowMs}
              activeMember={activeMember}
              balance={balance}
              activeBookingsCount={activeBookingsCount}
              onOpenBooking={(offer) => {
                const currentNow = Date.now();
                setNowMs(currentNow);
                if (offer.mentorId === activeMember.id) {
                  setToast({
                    type: 'error',
                    message: 'Booking blocked: you cannot book your own skill offer.',
                  });
                  return;
                }
                const hasOpen = offer.slots.some(
                  (s) => s.bookedByBookingId === null && s.startTimeMs > currentNow,
                );
                if (!hasOpen) {
                  setToast({
                    type: 'error',
                    message: 'Booking blocked: this offer is Fully Booked and has no open slots.',
                  });
                  return;
                }
                setBookingOfferId(offer.id);
              }}
              onAttemptOwnOffer={() =>
                setToast({
                  type: 'error',
                  message: 'Booking blocked: you cannot book your own skill offer.',
                })
              }
              onGoToMentorDesk={() => setActiveModule('mentor')}
              onOpenLeaderboard={() => setShowLeaderboard(true)}
            />
          )}

          {activeModule === 'wallet' && (
            <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
              <WalletView
                key={`${activeMember.id}-${resetCount}`}
                state={state}
                activeMember={activeMember}
                onGoToMarketplace={() => setActiveModule('marketplace')}
              />
            </div>
          )}

          {activeModule === 'sessions' && (
            <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
              <SessionsView
                key={`${activeMember.id}-${resetCount}`}
                state={state}
                activeMember={activeMember}
                nowMs={nowMs}
                onCancelBooking={handleCancelBooking}
                onRateBooking={handleRateBooking}
                onGoToMarketplace={() => setActiveModule('marketplace')}
              />
            </div>
          )}

          {activeModule === 'mentor' && (
            <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
              <MentorDeskView
                key={`${activeMember.id}-${resetCount}`}
                state={state}
                activeMember={activeMember}
                nowMs={nowMs}
                onCreateOffer={handleCreateOffer}
                onCompleteBooking={handleCompleteBooking}
              />
            </div>
          )}
        </main>

        {/* Obsidian 3-Column Footer */}
        <footer className="relative z-10 border-t border-white/10 bg-black">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-8 text-xs text-[#ebebeb]/60 sm:grid-cols-3 sm:px-8">
            <div>
              <div className="flex items-center gap-2 text-[#ebebeb]">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#ccff00] font-display text-xs font-bold text-black">
                  S
                </span>
                <span className="font-display font-bold">SkillSwap</span>
              </div>
              <p className="mt-2">
                Teach one hour. Learn one hour. Keep every credit honest.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:justify-center">
              <button
                type="button"
                onClick={() => setActiveModule('marketplace')}
                className="hover:text-[#ccff00] transition-colors"
              >
                Marketplace
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('wallet')}
                className="hover:text-[#ccff00] transition-colors"
              >
                Credit Wallet
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('sessions')}
                className="hover:text-[#ccff00] transition-colors"
              >
                My Sessions
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('mentor')}
                className="hover:text-[#ccff00] transition-colors"
              >
                Mentor Desk
              </button>
            </div>

            <div className="font-mono sm:text-right">
              <div>
                STUDENT ROLL NO:{' '}
                <strong className="text-[#ccff00]">{state.rollNumber}</strong>
              </div>
              <div className="mt-1 text-[11px] text-[#ebebeb]/40">
                10 STARTING CREDITS · 3 ACTIVE MAX · 2H REFUND RULE
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Modals */}
      {selectedBookingOffer && (
        <BookingModal
          key={`${selectedBookingOffer.id}-${activeMember.id}`}
          offer={selectedBookingOffer}
          state={state}
          activeMember={activeMember}
          nowMs={nowMs}
          onConfirmBook={handleConfirmBooking}
          onClose={() => setBookingOfferId(null)}
          onGoToSessions={() => setActiveModule('sessions')}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          state={state}
          onClose={() => setShowLeaderboard(false)}
        />
      )}
    </div>
  );
}
