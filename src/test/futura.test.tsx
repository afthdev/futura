import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { buildCalendarIcsContent, buildGoogleCalendarUrl } from '../components/CalendarView';
import {
  buildPersonalInviteLink,
  buildWhatsAppUrl,
  computeAttentionItems,
  computeBudgetSummary,
  computeSavingSummary,
  formatCurrency,
  formatNumber,
  getDaysUntil,
  maskContact,
  parseFormattedAmount,
} from '../utils/formatters';
import { formatHashRoute, parseHashRoute } from '../utils/navigation';
import { sanitizeHttpUrl, validateImportedPlan } from '../utils/validation';

describe('Futura wedding planner PWA', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('defaults to IDR with formatted number inputs and requires 3-step setup before main view', () => {
    render(<App />);

    // Onboarding appears first (not main dashboard); stepper is shown without numeric "1 / 3" count
    expect(screen.getByText(/Who is getting married/i)).toBeInTheDocument();
    expect(screen.queryByText(/Needs your attention/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/1\s*\/\s*3/)).not.toBeInTheDocument();
    expect(document.querySelectorAll('.step-indicator .step-pip')).toHaveLength(3);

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

  it('runs the living romantic pixel studio with progress tiers, mini-moments, and interactive emotes on Home', () => {
    vi.useFakeTimers();

    // Seed onboarded state with 100% checklist + companion so World Tier 2+ blooms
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
            companion: 'cat',
          },
        },
        checklist: [
          { id: 'c1', title: 'Book venue', category: 'venue', dueDate: '', done: true, priority: 'high' },
        ],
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
    const scene = document.querySelector('.pixel-scene-wrap') as HTMLElement | null;
    expect(scene).not.toBeNull();
    expect(scene?.dataset.moment).toBe('gaze');
    // 50% blended progress (100% checklist + 0% savings) -> Tier 2 (floral arch in bloom)
    expect(scene?.dataset.worldTier).toBe('2');
    expect(scene?.dataset.dayPeriod).toMatch(/^(morning|afternoon|dusk|night)$/);

    // Expression toolbar is removed for a cleaner, larger scenery; tapping the scene randomizes expressions
    expect(screen.queryByRole('toolbar', { name: /Couple reactions/i })).not.toBeInTheDocument();
    const stage = screen.getByRole('button', { name: /Tap couple scene for a random romantic expression/i });

    const validEmotes = ['blush', 'hug', 'dance', 'propose', 'lantern', 'fireworks', 'toast', 'pet'];
    fireEvent.click(stage);
    const firstMoment = scene?.dataset.moment ?? '';
    expect(validEmotes).toContain(firstMoment);
    expect(document.querySelector('.pixel-loot-banner')).not.toBeNull();

    // Tapping again picks a different randomized expression (never repeats back-to-back)
    fireEvent.click(stage);
    const secondMoment = scene?.dataset.moment ?? '';
    expect(validEmotes).toContain(secondMoment);
    expect(secondMoment).not.toBe(firstMoment);
    const secondBannerText = document.querySelector('.pixel-loot-banner')?.textContent;
    expect(secondBannerText).toBeTruthy();

    // Emote finishes after 4.2s and resumes the ambient romantic cycle
    act(() => {
      vi.advanceTimersByTime(4400);
    });
    expect(document.querySelector('.pixel-loot-banner')?.textContent).not.toBe(secondBannerText);
    expect(screen.getByText(/days to forever/i)).toBeInTheDocument();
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

  it('opens Planner Directory menu to navigate Saving Tracker, Guests & WA Chat, Honeymoon, and Moodboard safely', async () => {
    render(<App />);

    // Complete onboarding quickly
    fireEvent.change(screen.getByPlaceholderText(/Iqie/i), { target: { value: 'Erlangga' } });
    fireEvent.change(screen.getByPlaceholderText(/Ica/i), { target: { value: 'Ade' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.change(screen.getByPlaceholderText(/Jakarta/i), { target: { value: 'Jakarta' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Enter Futura/i }));

    // Verify simplified Main View Planner menu (4 tiles) and lowercase AphroditeSlimStylistic brand wordmark
    const brandWordmark = document.querySelector('.brand-eyebrow .brand-wordmark');
    expect(brandWordmark?.textContent).toBe('futura');
    const homeMenuSection = document.querySelector('.home-menu-section') as HTMLElement | null;
    expect(homeMenuSection).not.toBeNull();
    expect(within(homeMenuSection!).getByRole('button', { name: /Vendor Directory/i })).toBeInTheDocument();
    expect(within(homeMenuSection!).getByRole('button', { name: /Honeymoon/i })).toBeInTheDocument();
    expect(within(homeMenuSection!).getByRole('button', { name: /Moodboard/i })).toBeInTheDocument();
    expect(within(homeMenuSection!).getByRole('button', { name: /Paperworks & Seserahan/i })).toBeInTheDocument();
    expect(within(homeMenuSection!).queryByRole('button', { name: /Guest List/i })).not.toBeInTheDocument();
    expect(within(homeMenuSection!).queryByRole('button', { name: /Compare Options/i })).not.toBeInTheDocument();
    expect(within(homeMenuSection!).queryByRole('button', { name: /How-To Guide/i })).not.toBeInTheDocument();
    expect(within(homeMenuSection!).queryByRole('button', { name: /WA Chat Invite/i })).not.toBeInTheDocument();

    // Open Planner Directory modal via Home Planner menu "All sections" button
    fireEvent.click(screen.getByRole('button', { name: /All sections/i }));
    expect(screen.getByText('Planner Directory')).toBeInTheDocument();

    // Jump to Saving Tracker and log a deposit
    fireEvent.click(screen.getByRole('button', { name: /Saving Tracker/i }));
    expect(screen.getByRole('heading', { name: 'Budget' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Log saving/i }));
    fireEvent.change(screen.getByLabelText('Saving amount'), { target: { value: '10000000' } });
    fireEvent.click(screen.getByRole('button', { name: /Save entry/i }));
    expect(screen.getAllByText('Rp 10.000.000').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('+Rp 10.000.000')).toBeInTheDocument();

    // Jump to Guest List via Menu and add a guest + preview WA message
    fireEvent.click(screen.getByRole('button', { name: /Open planner menu/i }));
    fireEvent.click(screen.getByRole('button', { name: /Guest List/i }));
    expect(screen.getByRole('heading', { name: 'Guests' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Add guest/i }));
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Bima$/i), { target: { value: 'Bima' } });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. 081234567890/i), {
      target: { value: '081234567890' },
    });
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: /^Add guest$/i })
    );
    expect(screen.getByText('Bima')).toBeInTheDocument();
    expect(screen.getByText('***-***-7890')).toBeInTheDocument();

    // Toggle Show phones / Hide phones for guest privacy
    fireEvent.click(screen.getByRole('button', { name: /Show phones/i }));
    expect(screen.getByText('081234567890')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Hide phones/i }));
    expect(screen.getByText('***-***-7890')).toBeInTheDocument();

    // Switch to Personal Chat Generator tab
    fireEvent.click(screen.getByRole('tab', { name: /Personal Chat Generator/i }));
    fireEvent.change(screen.getByPlaceholderText(/your-wedding-site/i), {
      target: { value: 'https://futura.example/wedding' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save link & template/i }));
    expect(
      screen.getAllByText(/https:\/\/futura\.example\/wedding\?to=Bima/i).length
    ).toBeGreaterThanOrEqual(1);

    // Navigate to Honeymoon & Moodboard via Menu
    fireEvent.click(screen.getByRole('button', { name: /Open planner menu/i }));
    fireEvent.click(screen.getByRole('button', { name: /Honeymoon Planning/i }));
    expect(screen.getByRole('heading', { name: 'Honeymoon' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Open planner menu/i }));
    fireEvent.click(screen.getByRole('button', { name: /Moodboard/i }));
    expect(screen.getByRole('heading', { name: 'Moodboard' })).toBeInTheDocument();

    // URL & saving helpers security checks
    expect(sanitizeHttpUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeHttpUrl('https://bridestory.com/studio')).toBe('https://bridestory.com/studio');
    expect(buildPersonalInviteLink('https://example.com/', 'Bima & Partner')).toBe(
      'https://example.com/?to=Bima+%26+Partner'
    );
    expect(buildWhatsAppUrl('0812-3456-7890', 'Halo')).toBe(
      'https://wa.me/6281234567890?text=Halo'
    );

    const imported = validateImportedPlan({
      version: 1,
      onboarded: true,
      profile: {
        partner1Name: 'Erlangga',
        partner2Name: 'Ade',
        weddingDate: '2031-04-24',
        weddingTime: '10:00',
        location: 'Jakarta',
        currency: 'IDR',
        totalBudget: 100_000_000,
      },
      savingTarget: 100_000_000,
      savingStartingBalance: 20_000_000,
      savings: [{ id: 's1', date: '2026-12-08', contributor: 'Groom', amount: 10_000_000, kind: 'deposit' }],
      vendors: [{ id: 'v1', name: 'Studio', category: 'venue', status: 'shortlisted', quoteAmount: 0, paidAmount: 0, website: 'javascript:alert(1)' }],
      chatConfig: { masterInviteUrl: 'javascript:alert(1)', templates: {} },
    });
    expect(imported).not.toBeNull();
    expect(imported?.vendors[0].website).toBeUndefined();
    expect(imported?.chatConfig?.masterInviteUrl).toBe('');
    if (imported) {
      expect(computeSavingSummary(imported).currentSaved).toBe(30_000_000);
    }
  });

  it('uses simplified icon-only header actions, embeds account name into profile, and shows reload loading badges', async () => {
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
        events: [],
      })
    );

    let resolveSession!: (res: Response) => void;
    const sessionPromise = new Promise<Response>((resolve) => {
      resolveSession = resolve;
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/auth/get-session')) {
        return sessionPromise;
      }
      if (url.endsWith('/api/csrf')) {
        return Promise.resolve(
          new Response(JSON.stringify({ csrfToken: 'tok-1' }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      }
      if (url.endsWith('/api/plan')) {
        return Promise.resolve(
          new Response(JSON.stringify({ plan: null }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ ok: true, auth: { googleEnabled: true } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      );
    });

    render(<App />);

    // Reload loading badge appears while session is checking (no jarring "Log in" flash)
    expect(screen.getByText(/Syncing your plan/i)).toBeInTheDocument();
    expect(screen.getByText(/Syncing\.\.\./i)).toBeInTheDocument();

    // Main header only shows the Profile button (no separate Menu or Settings icon buttons)
    expect(screen.queryByRole('button', { name: /Open planner menu/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Wedding settings/i })).not.toBeInTheDocument();

    // Resolve authenticated session -> account name is embedded inside the profile button
    resolveSession(
      new Response(
        JSON.stringify({
          session: { id: 's1' },
          user: { id: 'u1', name: 'Alfaliene', email: 'alfaliene@example.com' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    );

    await waitFor(() => {
      expect(screen.queryByText(/Syncing your plan/i)).not.toBeInTheDocument();
    });

    const profileBtn = screen.getByRole('button', { name: /Profile and account Alfaliene/i });
    expect(profileBtn).toHaveTextContent('Alfaliene');
    expect(profileBtn).toHaveTextContent('II');

    // Clicking profile opens Settings directly on the Account tab with masked email + Support CTA
    fireEvent.click(profileBtn);
    expect(screen.getByText(/Synced Account \(Alfaliene · al\*\*\*@example\.com\)/i)).toBeInTheDocument();
    const bugLink = screen.getByRole('link', { name: /Report a Bug/i });
    expect(bugLink).toHaveAttribute('href', expect.stringContaining('mailto:afth.dev@gmail.com'));
  });

  it('shows couple initials (AB), sticky watermark, Documents auto-completion, category filters, and Google Calendar reminders', async () => {
    window.localStorage.setItem(
      'futura.wedding.plan.v1',
      JSON.stringify({
        version: 1,
        onboarded: true,
        profile: {
          partner1Name: 'Anya',
          partner2Name: 'Bayu',
          weddingDate: '2031-08-18',
          weddingTime: '09:00',
          location: 'Bandung',
          venueName: 'Gedung Sate Garden',
          currency: 'IDR',
          totalBudget: 120000000,
          sceneTheme: 'sunset-beach',
          appearance: {
            partner1Hair: 'ebony',
            partner1Outfit: 'slate-suit',
            partner2Hair: 'chestnut',
            partner2Outfit: 'pearl-gown',
          },
        },
        checklist: [
          {
            id: 't-venue',
            title: 'Confirm hall layout',
            category: 'venue',
            dueDate: '2031-05-01',
            done: false,
            priority: 'high',
            pic: 'bride',
          },
        ],
        vendors: [],
        expenses: [],
        events: [
          {
            id: 'evt-dday',
            title: 'D-Day',
            date: '2031-08-18',
            time: '09:00',
            location: 'Gedung Sate Garden, Bandung',
            category: 'ceremony',
            isWeddingDay: true,
          },
        ],
      })
    );

    render(<App />);

    // 1. Couple initials AB in header profile circle (not hardcoded AK)
    const profileBtn = await screen.findByRole('button', { name: /Profile \(Anya and Bayu\)/i });
    expect(profileBtn).toHaveTextContent('AB');

    // 2. Watermark sits on left of Done button ONLY in Settings -> Account (no Copy email, no Phone Number Privacy toggle)
    expect(screen.queryByText('Crafted by afthdev.ai')).not.toBeInTheDocument();
    fireEvent.click(profileBtn);
    expect(screen.getByText('Crafted by afthdev.ai')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Copy email/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Phone Number Privacy/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /^Wedding$/i }));
    expect(screen.queryByText('Crafted by afthdev.ai')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Pixel Art/i }));
    expect(screen.queryByText('Crafted by afthdev.ai')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));

    // 5. Checklist Documents bundle auto-completes parent task when all sub-docs checked
    fireEvent.click(screen.getByRole('button', { name: 'Checklist' }));
    fireEvent.click(screen.getByRole('tab', { name: /Documents/i }));
    fireEvent.click(screen.getByRole('button', { name: /\+ Signed Vendor Contracts/i }));

    const docChecks = [
      'Venue booking agreement & floor plan',
      'Catering menu & headcount confirmation',
      'Photo & video deliverables contract',
      'Wedding organizer rundown sign-off',
    ];
    // Progress bar tiles match exact number of checkboxes (4 items -> 4 segments)
    const bundleProgress = screen.getByRole('progressbar', {
      name: /Signed Vendor Contracts & Receipts completion/i,
    });
    expect(bundleProgress.querySelectorAll('.pixel-progress-seg').length).toBe(4);
    for (const label of docChecks) {
      fireEvent.click(screen.getByRole('button', { name: `Check "${label}"` }));
    }
    expect(bundleProgress.querySelectorAll('.pixel-progress-seg.filled').length).toBe(4);
    expect(screen.getByText(/Complete ✓/i)).toBeInTheDocument();

    // Switch back to Tasks tab and filter by Documents category & PIC -> parent task is marked done!
    fireEvent.click(screen.getByRole('tab', { name: /^Tasks$/i }));
    expect(screen.getByText('PIC: Bride')).toHaveClass('pic-bride');
    const picSelect = screen.getByLabelText(/Filter tasks by PIC/i);
    fireEvent.change(picSelect, { target: { value: 'bride' } });
    expect(screen.getByText('Confirm hall layout')).toBeInTheDocument();
    expect(screen.queryByText('Signed Vendor Contracts & Receipts')).not.toBeInTheDocument();
    fireEvent.change(picSelect, { target: { value: 'all' } });

    const catSelect = screen.getByLabelText(/Filter tasks by category/i);
    fireEvent.change(catSelect, { target: { value: 'documents' } });
    expect(screen.getByText('Signed Vendor Contracts & Receipts')).toBeInTheDocument();
    expect(screen.queryByText('Confirm hall layout')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Mark "Signed Vendor Contracts & Receipts" incomplete/i })
    ).toHaveAttribute('aria-pressed', 'true');

    // 6. Calendar: Sync All (no .ics text), no D-Day trigger button, top-right Categories filter, Google Calendar links
    fireEvent.click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByRole('button', { name: /^Sync All$/i })).toBeInTheDocument();
    expect(screen.queryByText(/Sync All \(\.ics\)/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^D-Day$/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Filter events by category/i)).toBeInTheDocument();
    const gcalLink = screen.getByRole('link', { name: /\+ Remind in Google Calendar/i });
    expect(gcalLink).toHaveAttribute(
      'href',
      expect.stringContaining('https://calendar.google.com/calendar/render?')
    );

    const sampleEvt = {
      id: 'evt-1',
      title: 'D-Day',
      date: '2031-08-18',
      time: '09:00',
      location: 'Bandung',
      category: 'ceremony' as const,
      isWeddingDay: true,
    };
    expect(buildGoogleCalendarUrl(sampleEvt, 'Anya & Bayu')).toContain('20310818T090000%2F20310818T120000');
    const ics = buildCalendarIcsContent([sampleEvt], 'Anya & Bayu');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('TRIGGER:-P1D');
  });

  it('stays on the current view on refresh for an authenticated user without flashing onboarding', async () => {
    // Simulate a logged-in user whose plan is stored under their user-scoped cache key (guest key cleared)
    window.localStorage.setItem('futura.wedding.lastUserId.v1', 'usr-123');
    window.localStorage.setItem(
      'futura.wedding.plan.v1.user.usr-123',
      JSON.stringify({
        version: 1,
        onboarded: true,
        profile: {
          partner1Name: 'Anya',
          partner2Name: 'Bayu',
          weddingDate: '2031-08-18',
          weddingTime: '09:00',
          location: 'Bandung',
          venueName: '',
          currency: 'IDR',
          totalBudget: 100000000,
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
        events: [],
      })
    );
    window.history.replaceState(null, '', '/#/checklist');

    // Keep session check pending to verify first paint does NOT flash onboarding/setup
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () => new Promise<Response>(() => {})
    );

    render(<App />);

    expect(screen.getByRole('heading', { name: 'Checklist' })).toBeInTheDocument();
    expect(screen.queryByText(/Who is getting married/i)).not.toBeInTheDocument();
  });

  it('supports switching to Create account tab, validating registration, and showing Google sign-in in AuthGate', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/auth/get-session')) {
        return Promise.resolve(
          new Response(JSON.stringify(null), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      }
      if (url.endsWith('/api/health')) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, auth: { googleEnabled: true } }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      }
      if (url.endsWith('/api/auth/sign-up/email')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              user: { id: 'u-new', name: 'Rina', email: 'rina@example.com' },
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
        );
      }
      if (url.endsWith('/api/plan')) {
        return Promise.resolve(
          new Response(JSON.stringify({ plan: null }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      );
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Log in/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Log in/i }));

    // Google OAuth button is available
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeEnabled();

    // Switch to Create account tab
    fireEvent.click(screen.getByRole('tab', { name: /Create account/i }));

    fireEvent.change(screen.getByLabelText(/Your name/i), { target: { value: 'Rina' } });
    fireEvent.change(screen.getByLabelText(/^Email$/i), { target: { value: 'rina@example.com' } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'short' } });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), { target: { value: 'short' } });

    fireEvent.click(screen.getByRole('button', { name: /^Create account$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 8 characters/i);

    // Fix password and confirm mismatch check -> then succeed
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'StrongWeddingPass2031!' },
    });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), {
      target: { value: 'StrongWeddingPass2031!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Create account$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Signed in as Rina/i)).toBeInTheDocument();
    });
  });

  it('persists current tab and sub-tab across page reloads via URL hash and lets users add/remove custom Vendor Directory items', async () => {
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
        events: [],
        vendorDirectory: [],
      })
    );

    // Hash sanitizer allow-list checks
    expect(parseHashRoute('#/vendors/directory')).toEqual({ tab: 'vendors', subTab: 'directory' });
    expect(parseHashRoute('#/invalid/xss')).toEqual({ tab: 'home' });
    expect(formatHashRoute({ tab: 'budget', subTab: 'saving' })).toBe('#/budget/saving');

    const { unmount } = render(<App />);

    // Navigate to Vendors -> Directory (0)
    fireEvent.click(screen.getByRole('button', { name: 'Vendors' }));
    fireEvent.click(screen.getByRole('tab', { name: /Directory \(0\)/i }));
    expect(window.location.hash).toBe('#/vendors/directory');
    expect(screen.getByText(/Build your own vendor directory/i)).toBeInTheDocument();

    // Add a custom vendor directory item
    fireEvent.click(screen.getByRole('button', { name: /Add first directory vendor/i }));
    fireEvent.change(screen.getByPlaceholderText(/Senja Floral Studio/i), {
      target: { value: 'Senja Floral Studio' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Jakarta, Bandung, Bali/i), {
      target: { value: 'Bandung' },
    });
    fireEvent.change(screen.getByPlaceholderText(/\+62 812/i), {
      target: { value: '+62 812-3456-7890' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Street or venue area/i), {
      target: { value: 'Jl. Braga No. 12, Bandung' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to directory/i }));

    expect(screen.getByText('Senja Floral Studio')).toBeInTheDocument();
    expect(screen.getByText('+62 812-3456-7890')).toBeInTheDocument();

    // Simulate full page reload (unmount + remount with preserved URL hash & custom directory)
    unmount();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Vendors' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Directory \(1\)/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText('Senja Floral Studio')).toBeInTheDocument();

    // Remove the custom directory entry
    fireEvent.click(screen.getByRole('button', { name: /Remove Senja Floral Studio from directory/i }));
    expect(screen.queryByText('Senja Floral Studio')).not.toBeInTheDocument();
  });

  it('expands Vendor Directory items with Show more, supports new Pixel Art options, and walks the navbar couple holding hands', async () => {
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
        events: [],
        vendorDirectory: [
          {
            id: 'dir-custom-1',
            name: 'FIVE Seasons WO',
            category: 'planner',
            region: 'Jabodetabek',
            contact: '+6281808163700',
            address: 'Vanya Park BSD 12940',
            services: 'Full wedding organizer package for Akad & Resepsi.',
          },
        ],
      })
    );

    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(<App />);

    // 1. Revamped navbar includes pixel couple holding hands that walks left/right & scrolls to top
    const walker = document.querySelector('.nav-couple-carrier') as HTMLElement | null;
    expect(walker).not.toBeNull();
    expect(walker?.dataset.slot).toBe('0');
    expect(walker?.dataset.walking).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'Vendors' }));
    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
    expect(walker?.dataset.slot).toBe('4');
    expect(walker?.dataset.facing).toBe('right');
    expect(walker?.dataset.walking).toBe('true');

    // 2. Custom directory items show full phone numbers & have Show more / Show less toggle
    fireEvent.click(screen.getByRole('tab', { name: /Directory \(1\)/i }));
    expect(screen.getByText('+6281808163700')).toBeInTheDocument();

    const firstShowMore = screen.getAllByRole('button', { name: /^Show more$/i })[0];
    expect(firstShowMore).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(firstShowMore);
    expect(screen.getByRole('button', { name: /^Show less$/i })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    expect(screen.getByText(/Vanya Park BSD/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Show less$/i }));
    expect(screen.queryByText(/Vanya Park BSD/i)).not.toBeInTheDocument();

    // Walking back left to Home flips the couple left
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(walker?.dataset.slot).toBe('0');
    expect(walker?.dataset.facing).toBe('left');
    expect(walker?.dataset.walking).toBe('true');

    // 3. Expanded Pixel Art visual grids in Settings (12 scenes, hair styles, accessories, lighting, 6 companions) + Indonesian localization
    fireEvent.click(await screen.findByRole('button', { name: /Profile \(Iqie and Ica\)/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Pixel Art/i }));
    expect(screen.getByRole('button', { name: /Midnight Ballroom/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Emerald Forest/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Seroja Courtyard/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Bali Ocean Gate/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Lantern Bridge/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Alpine Meadow/i })).toBeInTheDocument();

    // Verify dropdowns are replaced by visual pixel grids for hair style, hair tone, accessory, outfit, skin, and companion
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelectorAll('select').length).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: /Emerald Forest/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /^Soft Curly$/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /^Peci \/ Songkok$/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /^Javanese Beskap$/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /^Golden$/i }));

    // Switch partner tab to Partner 2 (Ica) and pick Bridal Hijab & Ivory Kebaya
    fireEvent.click(within(dialog).getByRole('tab', { name: /^Ica$/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /^Bridal Hijab$/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /^Ivory Kebaya$/i }));

    // All 6 companions (Siamese Cat, Golden Retriever, Cow, Goat, Eagle, Rabbit) appear in the companion grid
    for (const animal of ['Siamese Cat', 'Golden Retriever', 'Cow', 'Goat', 'Eagle', 'Rabbit']) {
      expect(within(dialog).getByRole('button', { name: new RegExp(`^${animal}$`, 'i') })).toBeInTheDocument();
    }
    fireEvent.click(within(dialog).getByRole('button', { name: /^Rabbit$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save changes/i }));

    // App-wide theme updates to match chosen scenery and navbar walker includes rabbit companion
    expect(document.documentElement.dataset.theme).toBe('emerald-forest');
    const coupleSvg = document.querySelector('.nav-couple-svg');
    expect(coupleSvg).toHaveAttribute(
      'aria-label',
      'Pixel couple holding hands with rabbit companion'
    );
    expect(coupleSvg).toHaveClass('has-companion');

    // 4. Switch to Bahasa Indonesia from Settings -> Account and verify Indonesian UI across Home & Calendar
    fireEvent.click(screen.getByRole('button', { name: /Profile \(Iqie and Ica\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Bahasa Indonesia$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Selesai$/i }));
    expect(screen.getByText('Pernikahan kalian')).toBeInTheDocument();
    expect(screen.getByText('Perlu perhatian')).toBeInTheDocument();
    expect(screen.getByText('Menu perencana')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'Kalender' }));
    expect(screen.getByRole('heading', { name: 'Kalender' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Sinkron Semua$/i })).toBeInTheDocument();

    // Verify new Pixel Art options, hair styles, accessories, lighting & language persist through plan validator
    const validated = validateImportedPlan({
      version: 1,
      onboarded: true,
      profile: {
        partner1Name: 'Iqie',
        partner2Name: 'Ica',
        weddingDate: '2031-04-24',
        weddingTime: '10:00',
        location: 'Jakarta',
        currency: 'IDR',
        language: 'id',
        totalBudget: 150_000_000,
        sceneTheme: 'masjid-seroja',
        appearance: {
          partner1Hair: 'midnight',
          partner1HairStyle: 'curly',
          partner1Outfit: 'java-beskap',
          partner1Accessory: 'peci',
          partner2Hair: 'rose-gold',
          partner2HairStyle: 'hijab',
          partner2Outfit: 'ivory-kebaya',
          partner2Accessory: 'flower-crown',
          partner1Skin: 'golden',
          partner2Skin: 'tan',
          companion: 'eagle',
          lighting: 'starry',
        },
      },
    });
    expect(validated?.profile.language).toBe('id');
    expect(validated?.profile.sceneTheme).toBe('masjid-seroja');
    expect(validated?.profile.appearance.partner1HairStyle).toBe('curly');
    expect(validated?.profile.appearance.partner1Accessory).toBe('peci');
    expect(validated?.profile.appearance.partner2HairStyle).toBe('hijab');
    expect(validated?.profile.appearance.lighting).toBe('starry');
    expect(validated?.profile.appearance.companion).toBe('eagle');
  });

  it('returns to the first view and opens Sign In when session expires on load or receives 401 mid-session', async () => {
    // Seed a cached plan (previously signed in or legacy local plan) while backend reports unauthenticated
    window.localStorage.setItem('futura.wedding.lastUserId.v1', 'usr-expired');
    window.localStorage.setItem(
      'futura.wedding.plan.v1.user.usr-expired',
      JSON.stringify({
        version: 1,
        onboarded: true,
        profile: {
          partner1Name: 'Akbar',
          partner2Name: 'Kila',
          weddingDate: '2031-12-18',
          weddingTime: '07:00',
          location: 'Jakarta',
          venueName: '',
          currency: 'IDR',
          totalBudget: 100000000,
          sceneTheme: 'coastal-cliff',
          appearance: {
            partner1Hair: 'ebony',
            partner1Outfit: 'slate-suit',
            partner2Hair: 'rose-gold',
            partner2Outfit: 'pearl-gown',
          },
        },
        checklist: [],
        vendors: [],
        expenses: [],
        events: [],
      })
    );
    window.history.replaceState(null, '', '/#/calendar');

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/auth/get-session')) {
        return Promise.resolve(
          new Response(JSON.stringify(null), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      }
      if (url.endsWith('/api/health')) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, auth: { googleEnabled: true } }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        })
      );
    });

    render(<App />);

    // Must NOT stay stranded on dashboard showing "Profile": returns to first view + opens Sign In dialog
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/Your session has ended/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Who is getting married/i)).toBeInTheDocument();
    expect(screen.queryByText(/Needs your attention/i)).not.toBeInTheDocument();
    // Must NOT have leaked authenticated plan into guest storage key during bootstrap
    expect(window.localStorage.getItem('futura.wedding.plan.v1')).toBeNull();
  });

  it('preserves multi-line bullet descriptions in Checklist and compares vendors directly from Directory', async () => {
    window.localStorage.setItem(
      'futura.wedding.plan.v1',
      JSON.stringify({
        version: 1,
        onboarded: true,
        profile: {
          partner1Name: 'Anya',
          partner2Name: 'Bayu',
          weddingDate: '2027-08-20',
          weddingTime: '09:00',
          location: 'Jakarta',
          venueName: '',
          currency: 'IDR',
          totalBudget: 150000000,
          sceneTheme: 'coastal-cliff',
          appearance: {
            partner1Hair: 'ebony',
            partner1Outfit: 'slate-suit',
            partner2Hair: 'chestnut',
            partner2Outfit: 'pearl-gown',
          },
        },
        checklist: [
          {
            id: 'task-venue-brief',
            title: 'Site Visit Ballroom',
            category: 'venue',
            dueDate: '2027-05-01',
            done: false,
            priority: 'high',
            phase: '3-6m',
            pic: 'both',
          },
        ],
        vendors: [],
        expenses: [],
        events: [],
        vendorDirectory: [
          {
            id: 'dir-1',
            name: 'Glasshouse Garden',
            category: 'venue',
            region: 'Jakarta',
            services: '- Indoor AC hall\n- Capacity 500 pax',
            instagram: '@glasshousejkt',
          },
          {
            id: 'dir-2',
            name: 'Villa Ombak Cliff',
            category: 'venue',
            region: 'Bali',
            services: '- Ocean view deck\n- Sunset ceremony package',
            instagram: '@villaombak',
          },
          {
            id: 'dir-3',
            name: 'Lumiere Lens',
            category: 'photography',
            region: 'Bandung',
            services: '- Full day photo & video',
          },
        ],
      })
    );

    render(<App />);

    // 1) Checklist: save multi-line bullet-point description (>200 chars) and preserve newlines
    fireEvent.click(screen.getByRole('button', { name: 'Checklist' }));
    fireEvent.click(screen.getByText('Site Visit Ballroom'));
    const dialog = screen.getByRole('dialog');
    const longBulletDesc = [
      '- Check lighting & ceiling height for stage decoration and photo setup',
      '- Confirm VIP parking slots, bridal holding room, and generator backup',
      '- Ask about catering corkage fee, sound system wattage, and overtime rates',
      '- Bring printed floorplan and guest count estimate for 500 pax',
    ].join('\n');
    expect(longBulletDesc.length).toBeGreaterThan(200);

    fireEvent.change(within(dialog).getByLabelText(/Description \/ Notes/i), {
      target: { value: longBulletDesc },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /Save changes/i }));

    const noteEl = document.querySelector('.multiline-notes');
    expect(noteEl).not.toBeNull();
    expect(noteEl?.textContent).toBe(longBulletDesc);
    expect(noteEl?.textContent).toContain('\n');

    // Persisted JSON in localStorage keeps every newline intact
    const savedRaw = window.localStorage.getItem('futura.wedding.plan.v1');
    expect(savedRaw).not.toBeNull();
    const parsedSaved = JSON.parse(savedRaw!);
    expect(parsedSaved.checklist[0].notes).toBe(longBulletDesc);

    // 2) Vendors -> Compare -> From Directory
    fireEvent.click(screen.getByRole('button', { name: 'Vendors' }));
    fireEvent.click(screen.getByRole('tab', { name: /^Compare$/i }));
    fireEvent.click(screen.getByRole('tab', { name: /From Directory/i }));

    // Shows all 3 directory vendors initially, and allows filtering by Venue & picking specific ones
    expect(screen.getByRole('heading', { name: 'Glasshouse Garden' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Villa Ombak Cliff' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lumiere Lens' })).toBeInTheDocument();

    // Pick only Glasshouse Garden and Villa Ombak Cliff to compare side-by-side
    fireEvent.click(screen.getByRole('button', { name: /\+ Glasshouse Garden/i }));
    fireEvent.click(screen.getByRole('button', { name: /\+ Villa Ombak Cliff/i }));
    expect(screen.getByRole('heading', { name: 'Glasshouse Garden' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Villa Ombak Cliff' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lumiere Lens' })).not.toBeInTheDocument();

    // Shortlist directly from Directory comparison card
    const shortlistButtons = screen.getAllByRole('button', { name: /\+ Shortlist/i });
    fireEvent.click(shortlistButtons[0]);
    expect(screen.getByRole('button', { name: /Shortlisted ✓/i })).toBeDisabled();
  });

  it('lets users jump directly to any year from the Calendar month-year dropdown trigger', () => {
    window.localStorage.setItem(
      'futura.wedding.plan.v1',
      JSON.stringify({
        version: 1,
        onboarded: true,
        profile: {
          partner1Name: 'Anya',
          partner2Name: 'Bayu',
          weddingDate: '2031-08-18',
          weddingTime: '09:00',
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
            id: 'evt-dday',
            title: 'D-Day',
            date: '2031-08-18',
            time: '09:00',
            category: 'ceremony',
            isWeddingDay: true,
          },
        ],
      })
    );

    render(<App />);
    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'Calendar' }));

    const trigger = screen.getByRole('button', { name: /^Select year,/i });
    const initialLabel = trigger.querySelector('.cal-month-label')?.textContent ?? '';
    const [initialMonth] = initialLabel.split(' ');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger.querySelector('.cal-year-chevron svg')).not.toBeNull();

    // Open year dropdown and jump straight to 2031 (wedding year)
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const listbox = screen.getByRole('listbox', { name: /^Select year$/i });
    const option2031 = within(listbox).getByRole('option', { name: '2031' });
    expect(option2031).toHaveClass('is-wedding-year');

    fireEvent.click(option2031);
    expect(screen.queryByRole('listbox', { name: /^Select year$/i })).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger.querySelector('.cal-month-label')?.textContent).toBe(`${initialMonth} 2031`);

    // Re-open and close with Escape
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox', { name: /^Select year$/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: /^Select year$/i })).not.toBeInTheDocument();

    // Re-open and close when clicking outside
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox', { name: /^Select year$/i })).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox', { name: /^Select year$/i })).not.toBeInTheDocument();
  });
});
