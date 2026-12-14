import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUpDown,
  Award,
  CalendarClock,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  Member,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
} from '../types/skillswap';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  getOfferRatingStats,
  getOpenSlotsForOffer,
  getRecommendedOffers,
  getTopMentorsLeaderboard,
  isOfferFullyBooked,
} from '../store/skillSwapEngine';

interface MarketplaceViewProps {
  state: SkillSwapState;
  nowMs: number;
  activeMember: Member;
  balance: number;
  activeBookingsCount: number;
  onOpenBooking: (offer: SkillOffer) => void;
  onAttemptOwnOffer: () => void;
  onGoToMentorDesk: () => void;
  onOpenLeaderboard: () => void;
}

type SortOption = 'default' | 'cost-asc' | 'cost-desc' | 'rating-desc';

export function MarketplaceView({
  state,
  nowMs,
  activeMember,
  balance,
  activeBookingsCount,
  onOpenBooking,
  onAttemptOwnOffer,
  onGoToMentorDesk,
  onOpenLeaderboard,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SkillCategory>('All');
  const [levelFilter, setLevelFilter] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  const recommended = useMemo(
    () => getRecommendedOffers(state, activeMember.id, nowMs),
    [state, activeMember.id, nowMs],
  );

  const topMentors = useMemo(
    () => getTopMentorsLeaderboard(state).slice(0, 3),
    [state],
  );

  // Real category open-slot counts for Bento vertical bar visualization
  const categoryStats = useMemo(() => {
    const counts = SKILL_CATEGORIES.map((category) => {
      const catOffers = state.offers.filter((o) => o.category === category);
      const openSlots = catOffers.reduce(
        (sum, offer) => sum + getOpenSlotsForOffer(offer, nowMs).length,
        0,
      );
      return {
        category,
        shortLabel: category.split(' ')[0],
        offersCount: catOffers.length,
        openSlots,
      };
    });
    const maxSlots = Math.max(1, ...counts.map((c) => c.openSlots));
    return { counts, maxSlots };
  }, [state.offers, nowMs]);

  const totalOpenSlots = useMemo(
    () =>
      state.offers.reduce(
        (sum, offer) => sum + getOpenSlotsForOffer(offer, nowMs).length,
        0,
      ),
    [state.offers, nowMs],
  );

  const featuredOffer = useMemo(
    () =>
      state.offers.find(
        (o) => o.mentorId !== activeMember.id && !isOfferFullyBooked(o, nowMs),
      ) ?? null,
    [state.offers, activeMember.id, nowMs],
  );

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = state.offers.filter((offer) => {
      if (categoryFilter !== 'All' && offer.category !== categoryFilter) {
        return false;
      }
      if (levelFilter !== 'All' && offer.level !== levelFilter) {
        return false;
      }
      if (q) {
        const matchesTitle = offer.title.toLowerCase().includes(q);
        const matchesMentor = offer.mentorName.toLowerCase().includes(q);
        if (!matchesTitle && !matchesMentor) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'cost-asc') {
      sorted.sort((a, b) => a.creditCost - b.creditCost);
    } else if (sortBy === 'cost-desc') {
      sorted.sort((a, b) => b.creditCost - a.creditCost);
    } else if (sortBy === 'rating-desc') {
      sorted.sort((a, b) => {
        const statsA = getOfferRatingStats(state, a);
        const statsB = getOfferRatingStats(state, b);
        const rA = statsA.average ?? -1;
        const rB = statsB.average ?? -1;
        if (rB !== rA) return rB - rA;
        return statsB.count - statsA.count;
      });
    }
    return sorted;
  }, [state, searchQuery, categoryFilter, levelFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'All' ||
    levelFilter !== 'All' ||
    sortBy !== 'default';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setLevelFilter('All');
    setSortBy('default');
  };

  return (
    <div>
      {/* Main Marketplace Obsidian Section */}
      <div className="mx-auto max-w-[1440px] space-y-12 px-4 py-8 sm:px-8 sm:py-10">
        {/* Split 12-Column Hero */}
        <section
          aria-label="SkillSwap hero"
          className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
        >
          {/* Left 7 Columns */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#ccff00]">
              <span>Peer Skill Exchange · Time-Credit Economy</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="text-[#ebebeb]">Roll No: {state.rollNumber}</span>
            </div>

            <h1 className="font-display text-5xl font-bold leading-[0.9] tracking-[-0.06em] text-[#ebebeb] sm:text-7xl xl:text-[5.25rem] [text-wrap:balance]">
              Teach one hour.{' '}
              <span className="italic bg-gradient-to-r from-[#ccff00] to-white bg-clip-text text-transparent">
                Learn one hour.
              </span>
            </h1>

            <p className="max-w-xl text-sm sm:text-base text-[#ebebeb]/65 leading-relaxed">
              Exchange 30- and 60-minute peer tutoring sessions using verified time credits. Every booking, cancellation refund, and mentor completion is tracked in your immutable ledger.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#offer-catalog"
                className="lime-pulse-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm whitespace-nowrap shrink-0"
              >
                Browse {state.offers.length} Offers
                <ArrowDown className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={onGoToMentorDesk}
                className="rounded-full border border-white/15 bg-white/[0.03] px-6 py-3 text-sm font-medium text-[#ebebeb] backdrop-blur-md hover:border-[#ccff00]/50 hover:text-[#ccff00] transition-colors whitespace-nowrap shrink-0"
              >
                Teach a Skill
              </button>
            </div>
          </div>

          {/* Right 5 Columns: Interactive Glassmorphism Floating Cards */}
          <div className="lg:col-span-5 relative space-y-4">
            <div className="glass-card float-anim rounded-[1.5rem] p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ebebeb]/60">
                  Active Member Wallet
                </span>
                <span className="rounded-full bg-[#ccff00] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-black">
                  {activeMember.name}
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-4">
                <div className="font-mono text-3xl font-bold text-[#ccff00] tabular-nums">
                  {balance} <span className="text-sm font-normal text-[#ebebeb]/60">credits</span>
                </div>
                <div className="font-mono text-xs text-[#10b981] tabular-nums">
                  {activeBookingsCount}/3 active bookings
                </div>
              </div>
            </div>

            {featuredOffer ? (
              <div className="glass-card float-anim-delayed rounded-[1.5rem] p-5">
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#ebebeb]/60">
                  <span>Next Open Session</span>
                  <span className="text-[#10b981] tabular-nums">
                    {getOpenSlotsForOffer(featuredOffer, nowMs).length} open slots
                  </span>
                </div>
                <div className="mt-2 font-display text-lg font-semibold text-[#ebebeb]">
                  {featuredOffer.title}
                </div>
                <div className="mt-1 text-xs text-[#ebebeb]/60">
                  {featuredOffer.mentorName} · {featuredOffer.category} · {featuredOffer.durationMinutes} min
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="font-mono text-xs font-bold text-[#ccff00] tabular-nums">
                    {featuredOffer.creditCost} {featuredOffer.creditCost === 1 ? 'credit' : 'credits'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(featuredOffer)}
                    className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black hover:bg-[#ccff00] transition-colors"
                  >
                    Reserve Slot
                  </button>
                </div>
              </div>
            ) : (
              <div className="glass-card float-anim-delayed rounded-[1.5rem] p-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#ebebeb]/60">
                  Peer Schedule Status
                </div>
                <div className="mt-2 font-display text-base font-semibold text-[#ebebeb]">
                  All peer offers are currently fully booked
                </div>
                <p className="mt-1 text-xs text-[#ebebeb]/60">
                  Publish your own skill offer or wait for a cancelled slot to reopen.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 4-Column Bento Overview Grid */}
        <section aria-label="Marketplace overview metrics" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Large 2-col Bento Card: Category Open-Slot Bars */}
          <div className="lg:col-span-2 rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md hover:border-[#ccff00]/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ebebeb]/50">
                  Live Slot Availability
                </div>
                <h2 className="mt-1 font-display text-lg font-semibold text-[#ebebeb]">
                  {totalOpenSlots} Open Slots Across {SKILL_CATEGORIES.length} Categories
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-[#ccff00] tabular-nums">
                {state.offers.length} offers
              </span>
            </div>

            <div className="mt-6 grid grid-cols-6 items-end gap-3 h-28">
              {categoryStats.counts.map((item) => {
                const heightPct = Math.max(
                  14,
                  Math.round((item.openSlots / categoryStats.maxSlots) * 100),
                );
                return (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() =>
                      setCategoryFilter(
                        categoryFilter === item.category ? 'All' : item.category,
                      )
                    }
                    className="group flex h-full flex-col items-center justify-end gap-1.5 text-center"
                    title={`Filter by ${item.category} (${item.openSlots} open slots)`}
                  >
                    <span className="font-mono text-[10px] text-[#ebebeb]/70 tabular-nums group-hover:text-[#ccff00]">
                      {item.openSlots}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-lg transition-all duration-200 ${
                          categoryFilter === item.category
                            ? 'bg-[#ccff00]'
                            : 'bg-[#10b981]/70 group-hover:bg-[#ccff00]'
                        }`}
                      />
                    </div>
                    <span className="w-full truncate font-mono text-[10px] text-[#ebebeb]/60 group-hover:text-white">
                      {item.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1-col Bento Card: Top Mentors */}
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md hover:border-[#ccff00]/40 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ebebeb]/50">
                  Top Mentors
                </span>
                <Award className="h-4 w-4 text-[#ccff00]" aria-hidden="true" />
              </div>
              <div className="mt-4 space-y-3">
                {topMentors.map((row, idx) => (
                  <div
                    key={row.member.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="truncate">
                      <span className="font-mono text-[#ccff00] mr-2">
                        0{idx + 1}
                      </span>
                      <span className="font-medium text-[#ebebeb]">
                        {row.member.name}
                      </span>
                    </div>
                    <span className="font-mono text-[#ebebeb]/60 tabular-nums shrink-0">
                      {row.completedSessions} done
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="mt-5 w-full rounded-full border border-white/15 bg-white/[0.04] py-2 font-mono text-[11px] uppercase tracking-wider text-[#ebebeb] hover:border-[#ccff00]/50 hover:text-[#ccff00] transition-colors"
            >
              View Leaderboard
            </button>
          </div>

          {/* 1-col Solid Lime Accent Bento Card */}
          <div className="relative overflow-hidden rounded-[2rem] bg-[#ccff00] p-6 text-black flex flex-col justify-between">
            <div className="obsidian-noise pointer-events-none absolute inset-0 opacity-20" />
            <div className="relative z-10">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/70">
                Exchange Protocol
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold leading-tight tracking-[-0.04em]">
                10 Credits to Start. Zero Fees.
              </h2>
            </div>

            <ul className="relative z-10 mt-5 space-y-1.5 font-mono text-xs font-medium text-black/85">
              <li>· Max 3 active bookings</li>
              <li>· ≥ 2h cancel: 100% refund</li>
              <li>· &lt; 2h cancel: 50% rounded down</li>
            </ul>
          </div>
        </section>

        {/* Recommended for You */}
        {recommended.length > 0 && !hasActiveFilters && (
          <section aria-label="Recommended offers" className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#ccff00]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#ebebeb]">
                Recommended Based on Your Booked Categories
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {recommended.map(({ offer, reasonCategory }) => {
                const rating = getOfferRatingStats(state, offer);
                const openCount = getOpenSlotsForOffer(offer, nowMs).length;
                return (
                  <div
                    key={`rec-${offer.id}`}
                    className="glass-card rounded-[2rem] p-5 hover:border-[#ccff00]/40 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-wider text-[#10b981]">
                        Matches {reasonCategory} · {offer.level}
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-[#ebebeb]">
                        {offer.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#ebebeb]/60">
                        Mentor: {offer.mentorName} · {offer.durationMinutes} min · {openCount} open {openCount === 1 ? 'slot' : 'slots'}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                      <div className="flex items-center gap-3 text-xs tabular-nums">
                        <span className="font-mono font-bold text-[#ccff00]">
                          {offer.creditCost} cr
                        </span>
                        <span className="text-[#ebebeb]/60">
                          {rating.average !== null
                            ? `★ ${rating.average.toFixed(1)} (${rating.count})`
                            : 'No ratings'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenBooking(offer)}
                        className="rounded-full bg-[#ccff00] px-4 py-1.5 text-xs font-bold text-black hover:bg-[#d9ff33] transition-colors whitespace-nowrap shrink-0"
                      >
                        View Slots
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Catalog Search, Filters, and Sorting */}
        <section id="offer-catalog" aria-label="Skill offer catalog" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ccff00]">
                Live Directory
              </div>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-[-0.04em] text-[#ebebeb]">
                Available Skill Offers
              </h2>
            </div>
            <div className="font-mono text-xs text-[#ebebeb]/60 tabular-nums">
              SHOWING <strong className="text-[#ccff00]">{filteredOffers.length}</strong> OF {state.offers.length} OFFERS
            </div>
          </div>

          <div className="glass-card rounded-[2rem] p-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              {/* Search by title or mentor */}
              <div className="md:col-span-5">
                <label
                  htmlFor="marketplace-search"
                  className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
                >
                  Search skill or mentor
                </label>
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#ccff00]"
                  />
                  <input
                    id="marketplace-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Python, Figma, Maya Lin..."
                    className="w-full rounded-xl border border-white/10 bg-black/70 py-2.5 pl-10 pr-8 text-sm text-[#ebebeb] placeholder:text-[#ebebeb]/35 focus:border-[#ccff00] focus:outline-none focus:ring-2 focus:ring-[#ccff00]/20"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#ebebeb]/50 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Filter 1: Category */}
              <div className="md:col-span-3">
                <label
                  htmlFor="category-filter"
                  className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
                >
                  Category
                </label>
                <select
                  id="category-filter"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'All' | SkillCategory)}
                  className="w-full rounded-xl border border-white/10 bg-black/70 px-3 py-2.5 text-sm text-[#ebebeb] focus:border-[#ccff00] focus:outline-none focus:ring-2 focus:ring-[#ccff00]/20"
                >
                  <option value="All" className="bg-[#0c0c0c]">All Categories</option>
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#0c0c0c]">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter 2: Level */}
              <div className="md:col-span-2">
                <label
                  htmlFor="level-filter"
                  className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
                >
                  Level
                </label>
                <select
                  id="level-filter"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value as 'All' | SkillLevel)}
                  className="w-full rounded-xl border border-white/10 bg-black/70 px-3 py-2.5 text-sm text-[#ebebeb] focus:border-[#ccff00] focus:outline-none focus:ring-2 focus:ring-[#ccff00]/20"
                >
                  <option value="All" className="bg-[#0c0c0c]">All Levels</option>
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl} className="bg-[#0c0c0c]">
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort by credit cost or rating */}
              <div className="md:col-span-2">
                <label
                  htmlFor="sort-offers"
                  className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#ebebeb]/60 mb-1.5"
                >
                  Sort by
                </label>
                <div className="relative">
                  <ArrowUpDown
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#10b981]"
                  />
                  <select
                    id="sort-offers"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="w-full rounded-xl border border-white/10 bg-black/70 py-2.5 pl-9 pr-3 text-sm text-[#ebebeb] focus:border-[#ccff00] focus:outline-none focus:ring-2 focus:ring-[#ccff00]/20"
                  >
                    <option value="default" className="bg-[#0c0c0c]">Featured</option>
                    <option value="cost-asc" className="bg-[#0c0c0c]">Credits: Low to High</option>
                    <option value="cost-desc" className="bg-[#0c0c0c]">Credits: High to Low</option>
                    <option value="rating-desc" className="bg-[#0c0c0c]">Highest Rated</option>
                  </select>
                </div>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#ebebeb]/60">
                  Filters:{' '}
                  {[
                    searchQuery.trim() ? `"${searchQuery.trim()}"` : null,
                    categoryFilter !== 'All' ? categoryFilter : null,
                    levelFilter !== 'All' ? levelFilter : null,
                    sortBy !== 'default' ? 'Sorted' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-mono text-xs font-semibold text-[#ccff00] hover:underline"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>

          {/* Offer Cards Grid */}
          {filteredOffers.length === 0 ? (
            <div className="glass-card rounded-[2rem] px-6 py-14 text-center">
              <p className="font-display text-lg font-semibold text-[#ebebeb]">
                No skill offers match your search and filters
              </p>
              <p className="mt-1 text-sm text-[#ebebeb]/60">
                Try clearing a filter or searching for a broader skill topic or mentor name.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="lime-pulse-btn mt-5 rounded-full px-5 py-2.5 text-xs"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredOffers.map((offer) => {
                const openSlots = getOpenSlotsForOffer(offer, nowMs);
                const fullyBooked = isOfferFullyBooked(offer, nowMs);
                const isOwnOffer = offer.mentorId === activeMember.id;
                const ratingStats = getOfferRatingStats(state, offer);

                return (
                  <article
                    key={offer.id}
                    className={`group glass-card flex flex-col justify-between rounded-[2rem] p-6 transition-all duration-200 ${
                      fullyBooked
                        ? 'opacity-75'
                        : 'hover:border-[#ccff00]/40'
                    }`}
                  >
                    <div>
                      {/* Clean unboxed metadata row */}
                      <div className="flex items-center justify-between gap-2 text-xs text-[#ebebeb]/60">
                        <span className="truncate font-mono uppercase tracking-wider text-[11px]">
                          {offer.category} · {offer.level} · {offer.durationMinutes}m
                        </span>
                        <span className="shrink-0 font-mono text-sm font-bold text-[#ccff00] tabular-nums">
                          {offer.creditCost} cr
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-xl font-semibold leading-snug tracking-[-0.03em] text-[#ebebeb] group-hover:text-[#ccff00] transition-colors">
                        {offer.title}
                      </h3>

                      <div className="mt-2 flex items-center gap-2 text-xs text-[#ebebeb]/60">
                        <span>
                          Mentor:{' '}
                          <strong className="font-medium text-[#ebebeb]">
                            {offer.mentorName}
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Star
                            className={`h-3.5 w-3.5 ${
                              ratingStats.average !== null
                                ? 'fill-[#ccff00] text-[#ccff00]'
                                : 'text-white/20'
                            }`}
                            aria-hidden="true"
                          />
                          {ratingStats.average !== null ? (
                            <>
                              <span className="font-semibold text-[#ebebeb]">
                                {ratingStats.average.toFixed(1)}
                              </span>
                              <span>({ratingStats.count})</span>
                            </>
                          ) : (
                            <span>No ratings yet</span>
                          )}
                        </span>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-[#ebebeb]/65">
                        {offer.description}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <div className="flex items-center gap-1.5 text-xs tabular-nums">
                        <CalendarClock
                          className={`h-4 w-4 shrink-0 ${
                            fullyBooked ? 'text-rose-400' : 'text-[#10b981]'
                          }`}
                          aria-hidden="true"
                        />
                        {fullyBooked ? (
                          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-400">
                            Fully Booked
                          </span>
                        ) : (
                          <span className="font-medium text-[#ebebeb]/85">
                            {openSlots.length} open {openSlots.length === 1 ? 'slot' : 'slots'}
                          </span>
                        )}
                      </div>

                      {fullyBooked ? (
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-xs text-[#ebebeb]/35 cursor-not-allowed whitespace-nowrap shrink-0"
                        >
                          Fully Booked
                        </button>
                      ) : isOwnOffer ? (
                        <button
                          type="button"
                          onClick={onAttemptOwnOffer}
                          className="rounded-full border border-white/20 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#ebebeb]/80 hover:border-rose-400/60 hover:text-rose-300 transition-colors whitespace-nowrap shrink-0"
                        >
                          Your Offer
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenBooking(offer)}
                          className="lime-pulse-btn rounded-full px-4 py-2 text-xs whitespace-nowrap shrink-0"
                        >
                          Book ({offer.creditCost} cr)
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Contrast Section (Methodology — #e5e5e5 Light Surface with Rounded Top Corners) */}
      <section
        aria-label="How SkillSwap time credits work"
        className="mt-8 rounded-t-[3rem] sm:rounded-t-[4rem] bg-[#e5e5e5] px-4 py-14 text-black sm:px-8"
      >
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-black/60">
                Credit Integrity Methodology
              </div>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.04em] text-black">
                Every credit stays honest from booking to completion.
              </h2>
            </div>

            <div className="space-y-5">
              {[
                {
                  num: '01',
                  title: 'Reserve an open slot with immediate ledger debit',
                  desc: 'Learners hold up to 3 active non-overlapping bookings. Credits deduct upfront and never go to the mentor prematurely.',
                },
                {
                  num: '02',
                  title: 'Fair 2-hour cancellation refund rule',
                  desc: 'Cancel 2 or more hours before start for a 100% refund, or under 2 hours for a 50% refund rounded down. The slot reopens automatically.',
                },
                {
                  num: '03',
                  title: 'Mentor earns credits only after start time',
                  desc: 'Once a session starts, the mentor marks it Completed in Mentor Desk to receive credits and unlock a one-time 1–5 peer rating.',
                },
              ].map((step) => (
                <div key={step.num} className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/25 font-mono text-xs font-bold text-black">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-black">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm text-black/70 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[2.5rem] bg-[#0c0c0c] p-8 text-[#ebebeb] shadow-xl">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ccff00]">
                Active Session Rules
              </div>
              <p className="mt-3 font-display text-2xl font-semibold leading-snug tracking-[-0.03em]">
                &ldquo;Someone who teaches for an hour earns the right to learn for an hour.&rdquo;
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 font-mono text-xs">
                <div>
                  <div className="text-[#ebebeb]/50">STARTING BALANCE</div>
                  <div className="mt-1 text-lg font-bold text-[#ccff00]">10 credits</div>
                </div>
                <div>
                  <div className="text-[#ebebeb]/50">SESSION RANGE</div>
                  <div className="mt-1 text-lg font-bold text-[#10b981]">1 – 5 credits</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
