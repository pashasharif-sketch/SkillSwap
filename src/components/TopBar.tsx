import { ChevronDown } from 'lucide-react';
import { AppModule, Member, SkillSwapState } from '../types/skillswap';
import { getMemberBalance } from '../store/skillSwapEngine';

interface TopBarProps {
  activeModule: AppModule;
  onSelectModule: (mod: AppModule) => void;
  members: Member[];
  activeMemberId: string;
  onSelectMember: (memberId: string) => void;
  state: SkillSwapState;
}

const NAV_ITEMS: { id: AppModule; label: string }[] = [
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'wallet', label: 'Credit Wallet' },
  { id: 'sessions', label: 'My Sessions' },
  { id: 'mentor', label: 'Mentor Desk' },
];

export function TopBar({
  activeModule,
  onSelectModule,
  members,
  activeMemberId,
  onSelectMember,
  state,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0c0c0c]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:gap-8 sm:px-8">
        {/* Zone 1: Lime Logo Box + Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectModule('marketplace')}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ccff00] rounded-xl"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ccff00] font-display text-sm font-bold text-black">
            S
          </span>
          <span className="font-display text-lg font-bold tracking-[-0.04em] text-[#ebebeb]">
            SkillSwap
          </span>
        </button>

        {/* Zone 2: Pill-Shaped Glass Navigation Bar */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] p-1 backdrop-blur-md"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectModule(item.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ccff00] ${
                  isActive
                    ? 'bg-[#ccff00] text-black font-semibold'
                    : 'text-[#ebebeb]/70 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Demo Member Switcher */}
        <div className="relative shrink-0">
          <label htmlFor="member-switcher" className="sr-only">
            Switch demo member
          </label>
          <div className="relative flex items-center">
            <select
              id="member-switcher"
              value={activeMemberId}
              onChange={(e) => onSelectMember(e.target.value)}
              className="appearance-none rounded-full bg-[#ebebeb] py-2 pl-4 pr-9 text-xs sm:text-sm font-semibold text-black transition-colors hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#ccff00]"
            >
              {members.map((member) => {
                const balance = getMemberBalance(state, member.id);
                return (
                  <option
                    key={member.id}
                    value={member.id}
                    className="bg-[#0c0c0c] text-[#ebebeb]"
                  >
                    {member.name} ({balance} cr)
                  </option>
                );
              })}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 h-4 w-4 text-black"
            />
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-between gap-1 border-t border-white/10 px-3 py-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              className={`flex-1 rounded-full py-1.5 text-center text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#ccff00] text-black font-semibold'
                  : 'text-[#ebebeb]/70 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
