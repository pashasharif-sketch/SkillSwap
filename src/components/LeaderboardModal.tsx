import { useEffect } from 'react';
import { Award, Star, X } from 'lucide-react';
import { SkillSwapState } from '../types/skillswap';
import { getTopMentorsLeaderboard } from '../store/skillSwapEngine';

interface LeaderboardModalProps {
  state: SkillSwapState;
  onClose: () => void;
}

export function LeaderboardModal({ state, onClose }: LeaderboardModalProps) {
  const leaderboard = getTopMentorsLeaderboard(state);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-[2rem] border border-white/15 bg-[#0c0c0c] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-[#ccff00]" />
            <h2
              id="leaderboard-modal-title"
              className="font-display text-lg font-bold tracking-[-0.03em] text-[#ebebeb]"
            >
              Top Mentors Leaderboard
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="rounded-full p-2 text-[#ebebeb]/60 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs text-[#ebebeb]/60 mb-4">
            Ranked by completed mentoring sessions and peer rating average.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/50">
                <tr>
                  <th className="py-2.5 pr-3">#</th>
                  <th className="py-2.5 pr-3">Mentor</th>
                  <th className="py-2.5 px-3 text-right">Completed</th>
                  <th className="py-2.5 px-3 text-right">Earned</th>
                  <th className="py-2.5 pl-3 text-right">Avg Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {leaderboard.map((row, idx) => (
                  <tr key={row.member.id}>
                    <td className="py-3.5 pr-3 font-mono text-xs font-bold text-[#ccff00] tabular-nums">
                      0{idx + 1}
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="font-semibold text-[#ebebeb]">
                        {row.member.name}
                      </div>
                      <div className="text-xs text-[#ebebeb]/55">
                        {row.member.major} · {row.activeOffers} offers
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-[#ebebeb] tabular-nums">
                      {row.completedSessions}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-[#10b981] tabular-nums">
                      +{row.creditsEarned} cr
                    </td>
                    <td className="py-3.5 pl-3 text-right text-xs tabular-nums">
                      {row.avgRating !== null ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#ebebeb]">
                          <Star className="h-3.5 w-3.5 fill-[#ccff00] text-[#ccff00]" />
                          {row.avgRating.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-[#ebebeb]/35">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
