import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';
import {
  computeAttentionItems,
  computeBudgetSummary,
  formatCurrency,
  getDaysUntil,
  maskContact,
} from '../utils/formatters';
import { validateImportedPlan } from '../utils/validation';

describe('Futura wedding planner PWA', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('requires onboarding data input before entering the main dashboard', () => {
    render(<App />);

    // Onboarding appears first (not main dashboard)
    expect(screen.getByText(/Who is getting married/i)).toBeInTheDocument();
    expect(screen.queryByText(/Needs your attention/i)).not.toBeInTheDocument();

    // Trying to continue without names shows validation error
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/partner names/i);

    // Fill Step 1: Names
    fireEvent.change(screen.getByPlaceholderText(/Iqie/i), { target: { value: 'Iqie' } });
    fireEvent.change(screen.getByPlaceholderText(/Ica/i), { target: { value: 'Ica' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Fill Step 2: Date & Location
    expect(screen.getByText(/When & where is the big day/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Wedding Date/i), {
      target: { value: '2031-04-24' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Penang/i), {
      target: { value: 'Penang' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Fill Step 3: Budget & Initial Deposit
    expect(screen.getByText(/Set your wedding budget/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('0'), {
      target: { value: '2000' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Venue booking deposit/i), {
      target: { value: 'Hall booking deposit' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Fill Step 4: First awaiting vendor & enter app
    expect(screen.getByText(/Tailor your starting plan/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Bingkai Mutiara Studio/i), {
      target: { value: 'Bingkai Mutiara Studio' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enter Futura/i }));

    // Main dashboard is now visible with personalized data
    expect(screen.getByText('Your wedding')).toBeInTheDocument();
    expect(screen.getByText('Iqie & Ica')).toBeInTheDocument();
    expect(screen.getByText('Penang')).toBeInTheDocument();
    expect(screen.getByText('Awaiting vendor response')).toBeInTheDocument();
    expect(screen.getByText('Bingkai Mutiara Studio')).toBeInTheDocument();
    expect(screen.getByText('RM 2,000.00')).toBeInTheDocument();
    expect(screen.getByText('D-Day')).toBeInTheDocument();
  });

  it('navigates across all 5 tabs and allows toggling checklist items', () => {
    render(<App />);

    // Complete onboarding quickly
    fireEvent.change(screen.getByPlaceholderText(/Iqie/i), { target: { value: 'Aria' } });
    fireEvent.change(screen.getByPlaceholderText(/Ica/i), { target: { value: 'Noah' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.change(screen.getByPlaceholderText(/Penang/i), { target: { value: 'Kyoto' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Enter Futura/i }));

    // Switch to Checklist tab & toggle first task
    fireEvent.click(screen.getByRole('button', { name: 'Checklist' }));
    expect(screen.getByRole('heading', { name: 'Checklist' })).toBeInTheDocument();
    const firstCheck = screen.getAllByRole('button', { name: /^Complete "/i })[0];
    fireEvent.click(firstCheck);
    expect(screen.getByText(/^1 of \d+ done$/i)).toBeInTheDocument();

    // Switch to Calendar, Budget, Vendors
    fireEvent.click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByRole('heading', { name: 'Calendar' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Budget' }));
    expect(screen.getByRole('heading', { name: 'Budget' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Vendors' }));
    expect(screen.getByRole('heading', { name: 'Vendors' })).toBeInTheDocument();
  });

  it('masks PII contact info and validates imported backups safely', () => {
    expect(maskContact('studio@mutiara.my')).toBe('s***@mutiara.my');
    expect(maskContact('+60 12-345-6789')).toBe('***-***-6789');
    expect(formatCurrency(50000, 'MYR')).toBe('RM 50,000.00');
    expect(formatCurrency(150000000, 'IDR')).toBe('Rp 150,000,000');
    expect(getDaysUntil('2031-04-24', new Date(2026, 11, 8))).toBe(1598);

    // Rejects invalid / incomplete backup payloads
    expect(validateImportedPlan(null)).toBeNull();
    expect(validateImportedPlan({ version: 2, onboarded: true })).toBeNull();
    expect(
      validateImportedPlan({
        version: 1,
        onboarded: true,
        profile: { partner1Name: '', partner2Name: 'Ica', weddingDate: '2031-04-24', location: 'Penang' },
      })
    ).toBeNull();

    // Rejects unsafe avatar URLs (e.g., javascript: or SVG XSS)
    const sanitized = validateImportedPlan({
      version: 1,
      onboarded: true,
      profile: {
        partner1Name: 'Iqie',
        partner2Name: 'Ica',
        weddingDate: '2031-04-24',
        weddingTime: '12:30',
        location: 'Penang',
        currency: 'MYR',
        totalBudget: 50000,
        avatarDataUrl: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pjwvc2NyaXB0Pjwvc3ZnPg==',
      },
      checklist: [],
      vendors: [],
      expenses: [],
      events: [],
    });
    expect(sanitized).not.toBeNull();
    expect(sanitized?.profile.avatarDataUrl).toBeUndefined();

    // Attention items & budget computation
    if (sanitized) {
      sanitized.expenses.push({
        id: 'e1',
        title: 'Venue',
        category: 'venue',
        amount: 60000,
        status: 'paid',
        date: '2026-12-08',
      });
      const summary = computeBudgetSummary(sanitized);
      expect(summary.isOverBudget).toBe(true);
      const alerts = computeAttentionItems(sanitized, new Date(2026, 11, 8));
      expect(alerts.some((a) => a.kind === 'budget-alert')).toBe(true);
    }
  });
});
