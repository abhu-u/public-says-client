import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  Copy,
  Check,
  MessageSquare,
  Newspaper,
  BarChart3,
  Handshake,
  User,
} from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import BrandLogo from '../components/BrandLogo';
import CustomSelect from '../components/CustomSelect';
import BusyLabel from '../components/BusyLabel';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import { api } from '../api/client';

const CONTACT_EMAIL = 'hello@publicsays.com';
const CONTACT_PHONE = '+91 22 4890 1122';
const CONTACT_PHONE_HREF = 'tel:+912248901122';

const TOPIC_OPTIONS = [
  { value: 'General Inquiry', label: 'General Inquiry' },
  { value: 'Editorial & News Tip', label: 'Editorial & News Tip' },
  { value: 'Partnerships & Media', label: 'Partnerships & Media' },
  { value: 'Feedback & Polls', label: 'Feedback & Polls' },
  { value: 'Report Abuse', label: 'Report Abuse' },
  { value: 'Technical Support', label: 'Technical Support' },
];

const HIGHLIGHTS = [
  {
    icon: Newspaper,
    title: 'Editorial & News Tips',
    desc: 'Share story leads, civic issues, or corrections directly with our editorial desk.',
  },
  {
    icon: BarChart3,
    title: 'Community & Prediction Polls',
    desc: 'Suggest poll topics, ask about methodology, or flag a poll question for review.',
  },
  {
    icon: Handshake,
    title: 'Partnerships & Events',
    desc: 'Collaborate on live townhalls, campus drives, media partnerships, or sponsorships.',
  },
];

export default function PublicContactPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('General Inquiry');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [prefilled, setPrefilled] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [copiedField, setCopiedField] = useState('');

  useEffect(() => {
    const topicParam = searchParams.get('topic');
    const articleUrlParam = searchParams.get('articleUrl');
    const articleTitleParam = searchParams.get('articleTitle');
    if (topicParam && TOPIC_OPTIONS.some((t) => t.value === topicParam)) {
      setCategory(topicParam);
    }
    if (articleUrlParam) {
      setSubject((prev) => prev || `Report Abuse: ${articleTitleParam || articleUrlParam}`);
      setMessage(
        (prev) =>
          prev || `Reported Article Link: ${articleUrlParam}\n\nPlease describe the issue:\n`
      );
    }
  }, [searchParams]);

  useEffect(() => {
    if (user && !prefilled) {
      setName((prev) => prev || user.name || '');
      setEmail((prev) => prev || user.email || '');
      setPhone((prev) => prev || user.phone || '');
      setPrefilled(true);
    }
  }, [user, prefilled]);

  const handleCopy = async (value, fieldKey) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(fieldKey);
      addToast(`Copied ${fieldKey} to clipboard`);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      addToast('Could not copy to clipboard', 'warning');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (cleanPhone && cleanPhone.replace(/[^\d+]/g, '').length < 7) {
      setError('Please enter a valid phone number or leave it blank.');
      return;
    }
    if (cleanMessage.length < 5) {
      setError('Please write a message of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.contact.submit({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        category,
        subject: cleanSubject,
        message: cleanMessage,
      });

      setSubmittedRecord({
        id: res.id,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        category,
        subject: cleanSubject,
        message: cleanMessage,
      });
      setSubject('');
      setMessage('');
      addToast('Message sent! Thank you for contacting Public Says.');
    } catch (err) {
      setError(err.message || 'Unable to send your message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="relative isolate rounded-2xl overflow-hidden -mx-1 px-1 sm:mx-0 sm:px-0">
        {/* Lightweight Pink & Coral Ambient Glares Backdrop (GPU-safe on mobile browsers) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl z-0"
          style={{
            backgroundImage:
              'radial-gradient(62% 42% at 10% 6%, rgba(255, 47, 117, 0.16) 0%, transparent 72%), radial-gradient(58% 45% at 92% 18%, rgba(253, 64, 64, 0.14) 0%, transparent 72%), radial-gradient(65% 48% at 45% 96%, rgba(255, 90, 0, 0.13) 0%, transparent 72%)',
          }}
        />

        <div className="relative z-10 space-y-5 sm:space-y-6 p-1 sm:p-2">
          {/* Sober Branded Header */}
          <section className="bg-white/85 sm:bg-white/75 backdrop-blur-md sm:backdrop-blur-xl rounded-2xl px-4 py-5 sm:px-7 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-5 shadow-[0_14px_40px_-16px_rgba(255,47,117,0.18)]">
            <div className="space-y-1.5 max-w-2xl min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                Contact Public Says
              </h1>
              <p className="text-sm text-muted leading-relaxed">
                Have a story tip, poll feedback, partnership proposal, or support question? Reach our team directly by phone or email, or send us a message below.
              </p>
            </div>
            <div className="shrink-0 flex items-center justify-center sm:justify-end pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-[#001A4D]/10 sm:pl-6">
              <BrandLogo variant="stacked" size="contact" />
            </div>
          </section>

          {/* Main Split Layout: Direct Info (Left) + Contact Form & Message Box (Right) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            {/* Left Column: Branded Contact Channels */}
            <div className="lg:col-span-5 space-y-5 min-w-0">
              <div className="bg-white/85 sm:bg-white/75 backdrop-blur-md sm:backdrop-blur-xl rounded-2xl border border-white/85 ring-1 ring-[#FF2F75]/10 shadow-[0_14px_40px_-16px_rgba(0,26,77,0.12)] p-4 sm:p-6 space-y-4 sm:space-y-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                    Direct Channels
                  </p>
                  <h2 className="font-display text-xl font-bold text-ink mt-1">
                    Reach Us Directly
                  </h2>
                  <p className="text-xs text-caption mt-1">
                    Prefer talking or emailing directly? Use our official desk contacts below.
                  </p>
                </div>

                <div className="space-y-3">
                  {/* Phone Card */}
                  <div className="flex items-start justify-between gap-2.5 sm:gap-3 p-3.5 sm:p-4 rounded-xl bg-white/75 sm:bg-white/65 backdrop-blur-sm sm:backdrop-blur-md border border-white/90 ring-1 ring-border/70 hover:ring-brand/35 transition-all">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF2F75] to-[#FD4040] text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-caption">
                        Phone Number
                      </p>
                      <a
                        href={CONTACT_PHONE_HREF}
                        className="text-sm sm:text-base font-bold text-ink hover:text-brand transition-colors block mt-0.5"
                      >
                        {CONTACT_PHONE}
                      </a>
                      <p className="text-[11.5px] text-caption mt-0.5">
                        Editorial &amp; Reader Helpline
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(CONTACT_PHONE, 'phone number')}
                    className="p-2 rounded-lg text-caption hover:text-brand hover:bg-white border border-transparent hover:border-border transition-colors shrink-0"
                    title="Copy phone number"
                  >
                    {copiedField === 'phone number' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Email Card */}
                <div className="flex items-start justify-between gap-2.5 sm:gap-3 p-3.5 sm:p-4 rounded-xl bg-white/75 sm:bg-white/65 backdrop-blur-sm sm:backdrop-blur-md border border-white/90 ring-1 ring-border/70 hover:ring-brand/35 transition-all">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#001A4D] text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-caption">
                        Email Address
                      </p>
                      <a
                        href={`mailto:${CONTACT_EMAIL}`}
                        className="text-sm sm:text-base font-bold text-ink hover:text-brand transition-colors block mt-0.5 break-all"
                      >
                        {CONTACT_EMAIL}
                      </a>
                      <p className="text-[11.5px] text-caption mt-0.5">
                        Newsroom, Press &amp; Support
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(CONTACT_EMAIL, 'email address')}
                    className="p-2 rounded-lg text-caption hover:text-brand hover:bg-white border border-transparent hover:border-border transition-colors shrink-0"
                    title="Copy email address"
                  >
                    {copiedField === 'email address' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Desk Hours & Location */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-xl bg-white/70 sm:bg-white/60 backdrop-blur-sm sm:backdrop-blur-md border border-white/85 ring-1 ring-border/60 flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-ink">Desk Hours</p>
                      <p className="text-[11.5px] text-caption mt-0.5">
                        Mon – Sat, 9:30 AM – 6:30 PM IST
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/70 sm:bg-white/60 backdrop-blur-sm sm:backdrop-blur-md border border-white/85 ring-1 ring-border/60 flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-ink">Newsroom HQ</p>
                      <p className="text-[11.5px] text-caption mt-0.5">
                        Mumbai, Maharashtra, India
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Topics We Help With */}
            <div className="bg-white/85 sm:bg-white/75 backdrop-blur-md sm:backdrop-blur-xl rounded-2xl border border-white/85 ring-1 ring-[#FF2F75]/10 shadow-[0_14px_40px_-16px_rgba(0,26,77,0.12)] p-4 sm:p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-ink">
                How Can We Help You?
              </h3>
              <div className="space-y-3.5">
                {HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-brand-wash text-brand flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-ink">{item.title}</p>
                        <p className="text-xs text-caption leading-relaxed mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form & Message Box */}
          <div className="lg:col-span-7 min-w-0">
            <div className="bg-white/85 sm:bg-white/75 backdrop-blur-md sm:backdrop-blur-xl rounded-2xl border border-white/85 ring-1 ring-[#FF2F75]/10 shadow-[0_14px_40px_-16px_rgba(0,26,77,0.12)] overflow-hidden">
              <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-white/70 bg-white/45 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-brand-wash text-brand flex items-center justify-center">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-ink">
                      Send Us a Message
                    </h2>
                    <p className="text-xs text-caption">
                      All submissions go directly to the Public Says team.
                    </p>
                  </div>
                </div>

                {user && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#001A4D]/5 border border-[#001A4D]/15 text-[11px] font-semibold text-ink">
                    <User className="w-3 h-3 text-brand" />
                    Signed in as {user.name || user.username || user.email || 'Member'}
                  </span>
                )}
              </div>

              {submittedRecord ? (
                <div className="p-6 sm:p-8 space-y-6">
                  <div className="flex flex-col items-center text-center space-y-3 py-2">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h3 className="font-display text-2xl font-bold text-ink">
                      Message Received!
                    </h3>
                    <p className="text-sm text-muted max-w-md">
                      Thank you, <span className="font-semibold text-ink">{submittedRecord.name}</span>.
                      Your message has been logged with our team and we will respond to{' '}
                      <span className="font-semibold text-ink">{submittedRecord.email}</span> shortly.
                    </p>
                  </div>

                  <div className="rounded-xl bg-surface border border-border p-4 sm:p-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border/80">
                      <span className="font-bold uppercase tracking-wider text-caption text-[10.5px]">
                        Submission Summary
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-brand-wash text-brand font-semibold">
                        {submittedRecord.category}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-muted">
                      <div>
                        <span className="text-caption block text-[11px]">Email</span>
                        <span className="font-semibold text-ink">{submittedRecord.email}</span>
                      </div>
                      <div>
                        <span className="text-caption block text-[11px]">Phone</span>
                        <span className="font-semibold text-ink">
                          {submittedRecord.phone || 'Not provided'}
                        </span>
                      </div>
                    </div>
                    {submittedRecord.subject && (
                      <div>
                        <span className="text-caption block text-[11px]">Subject</span>
                        <span className="font-semibold text-ink">{submittedRecord.subject}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-caption block text-[11px] mb-1">Message</span>
                      <p className="text-ink whitespace-pre-wrap bg-white rounded-lg border border-border/80 p-3 leading-relaxed">
                        {submittedRecord.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setSubmittedRecord(null)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#001A4D] hover:bg-[#002875] text-white text-xs font-semibold transition-colors"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="p-4 sm:p-7 space-y-4 sm:space-y-5">
                  {error && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-ink mb-1.5">
                        Full Name <span className="text-brand">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Aarav Sharma"
                        maxLength={120}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-white text-base sm:text-sm text-ink placeholder:text-caption/60 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-ink mb-1.5">
                        Email Address <span className="text-brand">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        maxLength={180}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-white text-base sm:text-sm text-ink placeholder:text-caption/60 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-ink mb-1.5">
                        Phone Number <span className="text-caption font-normal">(optional)</span>
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXX XXXXX"
                        maxLength={40}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-white text-base sm:text-sm text-ink placeholder:text-caption/60 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-ink mb-1.5">
                        Inquiry Topic
                      </label>
                      <CustomSelect
                        value={category}
                        onChange={setCategory}
                        options={TOPIC_OPTIONS}
                        ariaLabel="Inquiry Topic"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Subject <span className="text-caption font-normal">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Brief summary of your message"
                      maxLength={180}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-white text-base sm:text-sm text-ink placeholder:text-caption/60 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-ink">
                        Message Box <span className="text-brand">*</span>
                      </label>
                      <span className="text-[11px] text-caption">
                        {message.length} / 4000
                      </span>
                    </div>
                    <textarea
                      required
                      rows={6}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your message, story tip, feedback, or inquiry here..."
                      maxLength={4000}
                      className="w-full px-3.5 py-3 rounded-xl border border-border bg-white text-base sm:text-sm text-ink placeholder:text-caption/60 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition resize-y min-h-[140px]"
                    />
                  </div>

                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-[11.5px] text-caption">
                      By submitting, you agree that Public Says may reply via your shared email or phone.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#FF2F75] via-[#FD4040] to-[#FF5A00] text-white text-sm font-bold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60 shrink-0"
                    >
                      {submitting ? (
                        <BusyLabel>Sending Message…</BusyLabel>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Send Message</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
