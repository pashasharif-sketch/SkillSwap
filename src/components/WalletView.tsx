import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Download } from 'lucide-react';
import { LedgerEntryType, Member, SkillSwapState } from '../types/skillswap';
import {
  getMemberLedger,
  getMentorBookings,
  getWalletReconciliation,
} from '../store/skillSwapEngine';
import { downloadLedgerCsv, formatDateTime } from '../utils/format';

interface WalletViewProps {
  state: SkillSwapState;
  activeMember: Member;
  onGoToMarketplace: () => void;
}

export function WalletView({
  state,
  activeMember,
  onGoToMarketplace,
}: WalletViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | LedgerEntryType>('all');

  const ledger = useMemo(
    () => getMemberLedger(state, activeMember.id),
    [state, activeMember.id],
  );

  const reconciliation = useMemo(
    () => getWalletReconciliation(state, activeMember.id),
    [state, activeMember.id],
  );

  const ledgerWithBalance = useMemo(() => {
    const chronological = [...ledger].reverse();
    let running = reconciliation.startingCredits;
    const withBal = chronological.map((entry) => {
      running += entry.amount;
      return { entry, balanceAfter: running };
    });
    return withBal.reverse();
  }, [ledger, reconciliation.startingCredits]);

  const filteredLedger = useMemo(() => {
    if (typeFilter === 'all') return ledgerWithBalance;
    return ledgerWithBalance.filter((item) => item.entry.type === typeFilter);
  }, [ledgerWithBalance, typeFilter]);

  const pendingMentorBookings = useMemo(
    () =>
      getMentorBookings(state, activeMember.id).filter(
        (b) => b.status === 'Booked',
      ),
    [state, activeMember.id],
  );

  const pendingMentorCredits = pendingMentorBookings.reduce(
    (sum, b) => sum + b.creditCost,
    0,
  );

  const typeLabel = (type: LedgerEntryType) => {
    if (type === 'booking') return 'Booking Debit';
    if (type === 'refund') return 'Cancellation Refund';
    return 'Mentor Earning';
  };

  const typeColorClass = (type: LedgerEntryType) => {
    if (type === 'booking') return 'text-rose-400';
    if (type === 'refund') return 'text-[#10b981]';
    return 'text-[#ccff00]';
  };

  const formatSigned = (val: number) => {
    if (val > 0) return `+${val}`;
    return String(val);
  };

  const creditWord = (n: number) => (Math.abs(n) === 1 ? 'credit' : 'credits');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ccff00]">
            Time-Credit Accounting
          </div>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-[-0.05em] text-[#ebebeb]">
            Credit Wallet
          </h1>
          <p className="mt-2 text-sm text-[#ebebeb]/60">
            Live balance and immutable transaction ledger for {activeMember.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            downloadLedgerCsv(
              activeMember.name,
              filteredLedger.map((item) => item.entry),
            )
          }
          disabled={filteredLedger.length === 0}
          className="lime-pulse-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Balance & Reconciliation Bento Grid */}
      <section aria-label="Wallet balance summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-[2rem] bg-[#ccff00] p-6 text-black relative overflow-hidden">
          <div className="obsidian-noise pointer-events-none absolute inset-0 opacity-20" />
          <div className="relative z-10 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/70">
            Current Balance
          </div>
          <div className="relative z-10 mt-2 font-mono text-3xl font-bold tabular-nums">
            {reconciliation.balance}{' '}
            <span className="text-sm font-medium text-black/70">
              {creditWord(reconciliation.balance)}
            </span>
          </div>
        </div>

        <div className="glass-card rounded-[2rem] p-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ebebeb]/50">
            Starting Allocation
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#ebebeb] tabular-nums">
            +{reconciliation.startingCredits}
          </div>
        </div>

        <div className="glass-card rounded-[2rem] p-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ebebeb]/50">
            Spent on Bookings
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-rose-400 tabular-nums">
            {formatSigned(reconciliation.bookingsSum)}
          </div>
        </div>

        <div className="glass-card rounded-[2rem] p-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ebebeb]/50">
            Cancellation Refunds
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#10b981] tabular-nums">
            {formatSigned(reconciliation.refundsSum)}
          </div>
        </div>

        <div className="glass-card rounded-[2rem] p-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ebebeb]/50">
            Mentor Earnings
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#ccff00] tabular-nums">
            {formatSigned(reconciliation.earningsSum)}
          </div>
        </div>
      </section>

      {/* Reconciliation Equation Strip */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#10b981]/40 bg-[#10b981]/10 px-5 py-3.5 text-xs text-[#ebebeb] backdrop-blur-md">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 text-[#10b981] shrink-0" />
            <span>Ledger Verified: Starting Credits + Net Ledger Entries = Current Balance</span>
          </div>
          <div className="font-mono tabular-nums font-bold text-[#ccff00]">
            {reconciliation.startingCredits} + ({formatSigned(reconciliation.netLedgerSum)}) = {reconciliation.balance} {creditWord(reconciliation.balance)}
          </div>
        </div>

        {pendingMentorCredits > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3 text-xs text-[#ebebeb]/80 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#ccff00] shrink-0" />
              <span>
                Pending Mentor Earnings: <strong className="font-mono text-[#ccff00]">{pendingMentorCredits} {creditWord(pendingMentorCredits)}</strong> across {pendingMentorBookings.length} booked {pendingMentorBookings.length === 1 ? 'session' : 'sessions'} (credited after completion in Mentor Desk).
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Transaction Ledger */}
      <section aria-label="Transaction ledger" className="glass-card rounded-[2rem] overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-white/10 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-base font-semibold text-[#ebebeb]">
            Transaction Ledger ({filteredLedger.length})
          </h2>

          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/60 p-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'booking', label: 'Bookings' },
                { id: 'refund', label: 'Refunds' },
                { id: 'earning', label: 'Earnings' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === tab.id
                    ? 'bg-[#ccff00] text-black font-semibold'
                    : 'text-[#ebebeb]/60 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredLedger.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-base font-semibold text-[#ebebeb]">
              No ledger entries {typeFilter !== 'all' ? `for ${typeFilter}s` : 'yet'}
            </p>
            <p className="mt-1 text-sm text-[#ebebeb]/60">
              {typeFilter !== 'all' && ledger.length > 0
                ? 'Switch back to All to inspect your other credit transactions.'
                : 'Every member starts with 10 credits. Book a session or complete a mentoring session to record transactions here.'}
            </p>
            {typeFilter !== 'all' && ledger.length > 0 ? (
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className="lime-pulse-btn mt-5 rounded-full px-5 py-2 text-xs"
              >
                Show All Transactions
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToMarketplace}
                className="lime-pulse-btn mt-5 rounded-full px-5 py-2 text-xs"
              >
                Explore Marketplace
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-black/40 font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/50">
                <tr>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Type</th>
                  <th className="px-6 py-3.5">Session &amp; Counterparty</th>
                  <th className="px-6 py-3.5">Booking ID</th>
                  <th className="px-6 py-3.5">Details</th>
                  <th className="px-6 py-3.5 text-right">Amount</th>
                  <th className="px-6 py-3.5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredLedger.map(({ entry, balanceAfter }) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="px-6 py-4 text-xs font-mono text-[#ebebeb]/60 whitespace-nowrap tabular-nums">
                      {formatDateTime(entry.createdAtMs)}
                    </td>
                    <td className={`px-6 py-4 text-xs font-semibold whitespace-nowrap ${typeColorClass(entry.type)}`}>
                      {typeLabel(entry.type)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-[#ebebeb]">
                        {entry.offerTitle}
                      </div>
                      <div className="text-xs text-[#ebebeb]/60">
                        {entry.type === 'earning' ? 'Learner: ' : 'Mentor: '}
                        {entry.counterpartyName}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-[#ebebeb]/80 whitespace-nowrap">
                      {entry.bookingId}
                    </td>
                    <td className="px-6 py-4 text-xs text-[#ebebeb]/65">
                      {entry.note}
                    </td>
                    <td
                      className={`px-6 py-4 text-right font-mono text-sm font-bold whitespace-nowrap tabular-nums ${
                        entry.amount > 0
                          ? 'text-[#ccff00]'
                          : entry.amount < 0
                            ? 'text-rose-400'
                            : 'text-[#ebebeb]/60'
                      }`}
                    >
                      {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-xs font-semibold text-[#ebebeb] whitespace-nowrap tabular-nums">
                      {balanceAfter} cr
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
