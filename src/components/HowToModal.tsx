import { Modal } from './Modal';

interface HowToModalProps {
  open: boolean;
  onClose: () => void;
}

const GUIDE_STEPS = [
  {
    title: '1. Start on Master (Home)',
    copy: 'Review your countdown, tasks needing attention, saving progress, and guest RSVP totals in one glance.',
  },
  {
    title: '2. Track Phases in Timeline & Checklist',
    copy: 'Organize tasks by preparation window (12+ Months down to 1 Day Before) and assign Bride, Groom, or Both.',
  },
  {
    title: '3. Manage Budget Sections & Savings',
    copy: 'Split expenses across Paperworks, Seserahan, Vendors, and Others, and log couple/family saving deposits under Saving Tracker.',
  },
  {
    title: '4. Compare Options & Browse 600+ Vendors',
    copy: 'Browse the built-in Reference Directory, shortlist candidates, and compare WO, Venue, Catering, MUA, Attire, and Photo/Video side-by-side.',
  },
  {
    title: '5. Guests, WA Chat, Honeymoon & Moodboard',
    copy: 'Track guest RSVPs, generate personalized WhatsApp invites with ?to= links, plan your honeymoon, and collect moodboard inspiration.',
  },
  {
    title: '6. Keep Safe Offline Backups',
    copy: 'All data stays private on your device. Export a JSON backup regularly from Settings -> Backup.',
  },
];

export function HowToModal({ open, onClose }: HowToModalProps) {
  return (
    <Modal
      open={open}
      title="How to use Futura"
      subtitle="Quick guide to every planner section."
      onClose={onClose}
      footer={
        <button type="button" className="btn-primary" onClick={onClose}>
          Got it
        </button>
      }
    >
      <div className="field-grid">
        {GUIDE_STEPS.map((step) => (
          <div key={step.title} className="guide-step-card">
            <div className="row-title">{step.title}</div>
            <p className="field-hint" style={{ margin: '4px 0 0' }}>
              {step.copy}
            </p>
          </div>
        ))}
      </div>
    </Modal>
  );
}
