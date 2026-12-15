import { useI18n } from '../i18n/I18nContext';
import { Modal } from './Modal';

interface HowToModalProps {
  open: boolean;
  onClose: () => void;
}

const GUIDE_STEPS = [
  {
    titleEn: '1. Start on Master (Home)',
    titleId: '1. Mulai di Beranda Utama',
    copyEn: 'Review your countdown, tasks needing attention, saving progress, and guest RSVP totals in one glance.',
    copyId: 'Pantau hitung mundur, tugas penting, progres tabungan, dan total RSVP tamu dalam satu tampilan.',
  },
  {
    titleEn: '2. Track Phases, Documents & Checklist',
    titleId: '2. Kelola Linimasa, Dokumen & Daftar Tugas',
    copyEn: 'Organize tasks by preparation window (12+ Months down to 1 Day Before), group legal documents, and assign Bride, Groom, or Both.',
    copyId: 'Atur tugas berdasarkan tahapan persiapan (12+ Bulan hingga H-1), kelompokkan berkas dokumen, dan tetapkan PIC Wanita, Pria, atau Berdua.',
  },
  {
    titleEn: '3. Manage Budget Sections & Savings',
    titleId: '3. Atur Anggaran & Tabungan Pernikahan',
    copyEn: 'Split expenses across Paperworks, Seserahan, Vendors, and Others, and log couple/family saving deposits under Saving Tracker.',
    copyId: 'Bagi pengeluaran ke Administrasi, Seserahan, Vendor, dan Lainnya, serta catat setoran tabungan di Pelacak Tabungan.',
  },
  {
    titleEn: '4. Build Your Own Vendor Directory & Compare',
    titleId: '4. Susun Direktori Vendor & Bandingkan Opsi',
    copyEn: 'Save your favorite vendors in your personal directory, shortlist candidates, and compare WO, Venue, Catering, MUA, Attire, and Photo/Video side-by-side.',
    copyId: 'Simpan vendor favorit di direktori pribadi kalian, masukkan ke kandidat, dan bandingkan WO, Venue, Katering, MUA, Busana, dan Foto/Video.',
  },
  {
    titleEn: '5. Guests, WA Chat, Honeymoon & Moodboard',
    titleId: '5. Tamu, Undangan WA, Bulan Madu & Inspirasi',
    copyEn: 'Track guest RSVPs, generate personalized WhatsApp invites with ?to= links, plan your honeymoon, and collect moodboard inspiration.',
    copyId: 'Lacak RSVP tamu, buat pesan undangan WhatsApp dengan tautan ?to=, rencanakan bulan madu, dan simpan papan inspirasi.',
  },
  {
    titleEn: '6. Sync Across Devices & Keep Backups',
    titleId: '6. Sinkronisasi Akun & Cadangan Offline',
    copyEn: 'Sign in via your Profile button to sync across devices, or export a JSON backup anytime from Settings → Account.',
    copyId: 'Masuk lewat tombol Profil untuk sinkronisasi lintas perangkat, atau ekspor cadangan JSON kapan saja di Pengaturan → Akun.',
  },
];

export function HowToModal({ open, onClose }: HowToModalProps) {
  const { lang, L } = useI18n();

  return (
    <Modal
      open={open}
      title={L('How to use Futura', 'Cara menggunakan Futura')}
      subtitle={L('Quick guide to every planner section.', 'Panduan singkat setiap bagian perencana.')}
      onClose={onClose}
      footer={
        <button type="button" className="btn-primary" onClick={onClose}>
          {L('Got it', 'Mengerti')}
        </button>
      }
    >
      <div className="field-grid">
        {GUIDE_STEPS.map((step) => (
          <div key={step.titleEn} className="guide-step-card">
            <div className="row-title">{lang === 'id' ? step.titleId : step.titleEn}</div>
            <p className="field-hint" style={{ margin: '4px 0 0' }}>
              {lang === 'id' ? step.copyId : step.copyEn}
            </p>
          </div>
        ))}
      </div>
    </Modal>
  );
}
