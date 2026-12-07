import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import {
  computeAttentionItems,
  computeBudgetSummary,
  formatCurrency,
  formatNumber,
  getDaysUntil,
  maskContact,
  parseFormattedAmount,
} from '../utils/formatters';
import { validateImportedPlan } from '../utils/validation';

describe('Futura wedding planner PWA', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('defaults to IDR with formatted number inputs and requires 3-step setup before main view', () => {
    render(<App />);

    // Onboarding appears first (not main dashboard)
    expect(screen.getByText(/Who is getting married/i)).toBeInTheDocument();
    expect(screen.queryByText(/Needs your attention/i)).not.toBeInTheDocument();

    // Validation requires both names
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/partner names/i);

    // Step 1: Couple names
    fireEvent.change(screen.getByPlaceholderText(/Iqie/i), { target: { value: 'Iqie' } });
    fireEvent.change(screen.getByPlaceholderText(/Ica/i), { target: { value: 'Ica' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 2: Date, Location & IDR Budget (formatted with thousand dots)
    expect(screen.getByText(/Date, location & budget/i)).toBeInTheDocument();
    const budgetField = screen.getByLabelText('Total Wedding Budget') as HTMLInputElement;
    expect(budgetField.value).toBe('150.000.000');
    fireEvent.change(budgetField, { target: { value: '200000000' } });
    expect(budgetField.value).toBe('200.000.000');

    fireEvent.change(screen.getByLabelText(/Wedding Date/i), {
      target: { value: '2031-04-24' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Jakarta/i), {
      target: { value: 'Jakarta' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 3: Optional deposit & vendor, then Enter Futura
    expect(screen.getByText(/Kickstart your wedding plan/i)).toBeInTheDocument();
    const depositField = screen.getByLabelText('Initial deposit amount') as HTMLInputElement;
    fireEvent.change(depositField, { target: { value: '25000000' } });
    expect(depositField.value).toBe('25.000.000');

    fireEvent.change(screen.getByPlaceholderText(/Bingkai Mutiara Studio/i), {
      target: { value: 'Bingkai Mutiara Studio' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enter Futura/i }));

    // Main dashboard renders personalized IDR data
    expect(screen.getByText('Your wedding')).toBeInTheDocument();
    expect(screen.getByText('Iqie & Ica')).toBeInTheDocument();
    expect(screen.getByText('Jakarta')).toBeInTheDocument();
    expect(screen.getByText('Awaiting vendor response')).toBeInTheDocument();
    expect(screen.getByText('Bingkai Mutiara Studio')).toBeInTheDocument();
    expect(screen.getByText('Rp 25.000.000')).toBeInTheDocument();
    expect(screen.getByText('of Rp 200.000.000')).toBeInTheDocument();
    expect(screen.getByText('D-Day')).toBeInTheDocument();
  });

  it('animates the pixel couple walk, proposal, and Ring item-get celebration on Home', () => {
    vi.useFakeTimers();

    // Seed onboarded state directly
    window.localStorage.setItem(
      'futura.wedding.plan.v1',
      JSON.stringify({
        version: 1,
        onboarded: true,
        profile: {
          partner1Name: 'Iqie',
          partner2Name: 'Ica',
          weddingDate: '2031-04-24',
          weddingTime: '10:00',
          location: 'Jakarta',
          venueName: '',
          currency: 'IDR',
          totalBudget: 150000000,
          sceneTheme: 'sunset-beach',
          appearance: {
            partner1Hair: 'ebony',
            partner1Outfit: 'slate-suit',
            partner2Hair: 'chestnut',
            partner2Outfit: 'pearl-gown',
          },
        },
        checklist: [],
        vendors: [],
        expenses: [],
        events: [
          {
            id: 'event-wedding-day',
            title: 'D-Day',
            date: '2031-04-24',
            time: '10:00',
            category: 'ceremony',
            isWeddingDay: true,
          },
        ],
      })
    );

    render(<App />);
    // Initially walking (tick 0) — banner not visible yet
    expect(screen.queryByText(/NEW ITEM · THE RING/i)).not.toBeInTheDocument();

    // Advance 46 ticks * 120ms = 5520ms into item-get phase
    act(() => {
      vi.advanceTimersByTime(46 * 120);
    });
    expect(screen.getByText(/NEW ITEM · THE RING/i)).toBeInTheDocument();
  });

  it('navigates cleanly across all 5 tabs and formats/validates numbers & backups safely', () => {
    render(<App />);

    // Complete 3-step onboarding quickly
    fireEvent.change(screen.getByPlaceholderText(/Iqie/i), { target: { value: 'Aria' } });
    fireEvent.change(screen.getByPlaceholderText(/Ica/i), { target: { value: 'Noah' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.change(screen.getByPlaceholderText(/Jakarta/i), { target: { value: 'Bandung' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Enter Futura/i }));

    fireEvent.click(screen.getByRole('button', { name: 'Checklist' }));
    expect(screen.getByRole('heading', { name: 'Checklist' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByRole('heading', { name: 'Calendar' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Budget' }));
    expect(screen.getByRole('heading', { name: 'Budget' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Vendors' }));
    expect(screen.getByRole('heading', { name: 'Vendors' })).toBeInTheDocument();

    // Number & currency formatting checks
    expect(formatCurrency(150_000_000, 'IDR')).toBe('Rp 150.000.000');
    expect(formatCurrency(50_000, 'MYR')).toBe('RM 50,000.00');
    expect(formatNumber(1601, 'IDR')).toBe('1.601');
    expect(parseFormattedAmount('150.000.000', 'IDR')).toBe(150_000_000);
    expect(parseFormattedAmount('50,000.50', 'MYR')).toBe(50_000.5);
    expect(maskContact('studio@mutiara.id')).toBe('s***@mutiara.id');
    expect(maskContact('+62 812-3456-7890')).toBe('***-***-7890');
    expect(getDaysUntil('2031-04-24', new Date(2026, 11, 8))).toBe(1598);

    // Rejects unsafe avatar URLs & validates budgets
    const sanitized = validateImportedPlan({
      version: 1,
      onboarded: true,
      profile: {
        partner1Name: 'Iqie',
        partner2Name: 'Ica',
        weddingDate: '2031-04-24',
        weddingTime: '10:00',
        location: 'Jakarta',
        currency: 'IDR',
        totalBudget: 150_000_000,
        avatarDataUrl: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pjwvc2NyaXB0Pjwvc3ZnPg==',
      },
      checklist: [],
      vendors: [],
      expenses: [
        {
          id: 'e1',
          title: 'Venue',
          category: 'venue',
          amount: 160_000_000,
          status: 'paid',
          date: '2026-12-08',
        },
      ],
      events: [],
    });
    expect(sanitized).not.toBeNull();
    expect(sanitized?.profile.avatarDataUrl).toBeUndefined();
    if (sanitized) {
      expect(computeBudgetSummary(sanitized).isOverBudget).toBe(true);
      expect(
        computeAttentionItems(sanitized, new Date(2026, 11, 8)).some(
          (a) => a.kind === 'budget-alert'
        )
      ).toBe(true);
    }
  });
});
