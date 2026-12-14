import { useEffect, useState } from 'react';
import { Award, Check, Pencil, RotateCcw, X } from 'lucide-react';
import { Member } from '../types/skillswap';
import { MAX_ACTIVE_BOOKINGS } from '../store/seedData';

interface WorkspaceBarProps {
  activeMember: Member;
  balance: number;
  activeBookingsCount: number;
  rollNumber: string;
  onUpdateRollNumber: (nextRoll: string) => void;
  onResetDemo: () => void;
  onOpenLeaderboard: () => void;
}

export function WorkspaceBar({
  activeMember,
  balance,
  activeBookingsCount,
  rollNumber,
  onUpdateRollNumber,
  onResetDemo,
  onOpenLeaderboard,
}: WorkspaceBarProps) {
  const [editingRoll, setEditingRoll] = useState(false);
  const [rollDraft, setRollDraft] = useState(rollNumber);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setConfirmReset(false);
  }, [activeMember.id]);

  useEffect(() => {
    if (!editingRoll) {
      setRollDraft(rollNumber);
    }
  }, [rollNumber, editingRoll]);

  const handleSaveRoll = () => {
    const trimmed = rollDraft.trim();
    if (trimmed) {
      onUpdateRollNumber(trimmed);
    } else {
      setRollDraft(rollNumber);
    }
    setEditingRoll(false);
  };

  return (
    <section
      aria-label="Member summary and workspace controls"
      className="border-b border-white/10 bg-white/[0.02] backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Active member context + Roll Number */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-[#ebebeb]">
            <span className="font-semibold">{activeMember.name}</span>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="text-[#ebebeb]/60">
              {activeMember.major} ({activeMember.year})
            </span>
          </div>

          <span className="hidden sm:inline text-white/15" aria-hidden="true">
            |
          </span>

          <div className="flex items-center gap-4 tabular-nums">
            <span className="text-[#ebebeb]/60">
              Balance:{' '}
              <strong className="font-mono font-bold text-[#ccff00]">
                {balance} {balance === 1 ? 'credit' : 'credits'}
              </strong>
            </span>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="text-[#ebebeb]/60">
              Active Bookings:{' '}
              <strong className="font-mono font-semibold text-[#10b981]">
                {activeBookingsCount}/{MAX_ACTIVE_BOOKINGS}
              </strong>
            </span>
          </div>

          <span className="hidden sm:inline text-white/15" aria-hidden="true">
            |
          </span>

          {/* Clearly displayed Roll Number */}
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[#ebebeb]/50">
              Roll No:
            </span>
            {editingRoll ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={rollDraft}
                  onChange={(e) => setRollDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveRoll();
                    if (e.key === 'Escape') {
                      setRollDraft(rollNumber);
                      setEditingRoll(false);
                    }
                  }}
                  aria-label="Student roll number"
                  maxLength={24}
                  autoFocus
                  className="w-28 rounded-lg border border-[#ccff00] bg-black px-2 py-0.5 font-mono text-xs text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveRoll}
                  aria-label="Save roll number"
                  className="rounded-lg p-1 text-[#ccff00] hover:bg-white/10"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRollDraft(rollNumber);
                    setEditingRoll(false);
                  }}
                  aria-label="Cancel editing roll number"
                  className="rounded-lg p-1 text-[#ebebeb]/60 hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <span className="font-mono text-xs font-semibold text-[#ebebeb]">
                  {rollNumber}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRollDraft(rollNumber);
                    setEditingRoll(true);
                  }}
                  aria-label="Edit roll number"
                  title="Edit roll number"
                  className="rounded-lg p-1 text-[#ebebeb]/40 hover:bg-white/10 hover:text-[#ccff00]"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Utility Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#ebebeb] whitespace-nowrap shrink-0 hover:border-[#ccff00]/50 hover:text-[#ccff00] transition-colors"
          >
            <Award className="h-3.5 w-3.5 text-[#ccff00]" />
            Top Mentors
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-400/10 px-3 py-1">
              <span className="text-xs font-medium text-[#ebebeb] whitespace-nowrap">
                Restore starting data?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmReset(false);
                }}
                className="rounded-full bg-[#ccff00] px-2.5 py-0.5 text-xs font-bold text-black hover:bg-[#d9ff33] whitespace-nowrap"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-full px-2 py-0.5 text-xs font-medium text-[#ebebeb]/70 hover:bg-white/10 whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#ebebeb]/80 whitespace-nowrap shrink-0 hover:border-white/40 hover:text-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
