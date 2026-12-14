# SkillSwap — Peer Skill Exchange & Time-Credit Platform

**Student Roll No:** `2601040087`

SkillSwap is a responsive peer tutoring and time-credit exchange web application where students teach what they know, learn what they need, and pay each other in time credits instead of money.

> *"Teach one hour. Learn one hour. Keep every credit honest."*

---

## Key Features & Modules

### 1. Skill Marketplace
- **14+ Seeded Skill Offers** across 6 categories (*Programming*, *Design*, *Languages*, *Math & Science*, *Music*, *Career & Writing*) and 3 difficulty levels (*Beginner*, *Intermediate*, *Advanced*).
- **Combined Search, Filters & Sorting:** Search by skill title or mentor name alongside Category and Level filters, plus sorting by Credit Cost (Low to High / High to Low) or Highest Rated.
- **Availability & Ownership Guards:** Offers with zero open future slots display **Fully Booked** and block booking; self-owned offers display **Your Offer** and block self-booking.
- **Personalized Recommendations:** Suggests open peer offers matching categories the active member has booked previously.

### 2. Credit Wallet & Ledger
- **10 Starting Credits** allocated to every member.
- **Single-Source-of-Truth Accounting:** Balances are never mutated directly—every balance is derived as `10 + sum(ledger entries)` (`booking`, `refund`, `earning`), with a live reconciliation check and per-row running balance.
- **Transaction Filtering & CSV Export:** Filter ledger rows by Bookings, Refunds, or Earnings and export the filtered ledger to CSV.

### 3. Session Booking
- **1-Learner-Per-Slot Scheduling:** Time slots span the next 7 days (30 or 60 minutes, priced 1–5 credits).
- **5 Enforced Booking Blocks (using real current time):**
  1. Insufficient credits (`balance < creditCost`)
  2. Slot already taken by another learner or in the past (`startTimeMs <= now`)
  3. Maximum of **3 active (`Booked`) sessions** per learner
  4. Overlapping session time (`slotStart < existingEnd && existingStart < slotEnd`)
  5. Attempting to book your own offer
- **Confirmation Receipt:** Displays a unique booking ID (`BK-XXXX`) and immediately records the debit in the learner's ledger.

### 4. My Sessions
- **List & Calendar Views:** Switch between a status-filterable session list (`All`, `Booked`, `Completed`, `Cancelled`) and an upcoming calendar grouped by day.
- **2-Hour Cancellation Refund Rule:**
  - Cancelled **≥ 2 hours** before start: **100% refund**
  - Cancelled **< 2 hours** before start: **50% refund, rounded down** (`Math.floor(cost * 0.5)`)
  - Automatically reopens the cancelled slot for other learners and logs the refund in the ledger.
- **One-Time Peer Reviews:** After a session is marked `Completed`, the learner can submit one rating (`1–5` stars) with optional feedback, updating the offer's average rating.

### 5. Mentor Desk
- **Create Skill Offers:** Validated offer creation form requiring title, description, category, level, duration (`30` or `60` min), credit cost (`1–5`), and at least one future time slot.
- **Bookings Queue & Completion:** View learner bookings on your offers sorted chronologically by start time. Mentors can mark a `Booked` session **Completed** only after its start time—transferring credits to the mentor's wallet with an `earning` ledger entry. Cancelled sessions cannot be completed.

### 6. Demo Member Switcher & Persistence
- Switch instantly between 5 pre-configured demo members (**Maya Lin**, **Noah Brooks**, **Arjun Mehta**, **Elena Rostova**, and **Liam O'Connor**) from the header dropdown without sign-in.
- Includes a **Top Mentors** leaderboard modal, editable roll number display, **Reset Demo** control, and automatic persistence in browser `localStorage` (`skillswap_state_v1`).

---

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Installation & Local Development
```bash
npm install
npm run dev
```
The development server runs at `http://localhost:3000`.

### Type-Check & Production Build
```bash
npm run lint
npm run build
```

---

## Project Structure

```text
src/
├── App.tsx                     # Root app shell, member switching, action handlers & persistence
├── index.css                   # Tailwind CSS v4 setup & Obsidian/Lime design tokens
├── main.tsx                    # React entry point
├── types/
│   └── skillswap.ts            # Domain types (Member, SkillOffer, Booking, LedgerEntry, State)
├── store/
│   ├── seedData.ts             # Initial 5 demo members, 14 offers, bookings & reconciled ledger
│   └── skillSwapEngine.ts      # Unified rules engine (booking, cancellation, completion, rating, wallet)
├── utils/
│   └── format.ts               # Date/time formatting & CSV ledger export helper
└── components/
    ├── TopBar.tsx              # Primary navigation & demo member switcher
    ├── WorkspaceBar.tsx        # Active member balance strip, roll number editor & Reset Demo
    ├── MarketplaceView.tsx     # Hero, category availability, recommendations & offer catalog
    ├── BookingModal.tsx        # Slot picker, validation feedback & booking receipt
    ├── WalletView.tsx          # Balance breakdown, reconciliation bar, ledger table & CSV export
    ├── SessionsView.tsx        # Learner sessions list/calendar, 2-hour cancel preview & rating form
    ├── MentorDeskView.tsx      # Offer builder, mentor bookings list & post-start completion controls
    └── LeaderboardModal.tsx    # Top mentors ranking by completed sessions & ratings
```
