import { useEffect, useState } from 'react';
import {
  User,
  Award,
  Flame,
  Bell,
  History,
  FolderKanban,
  Check,
  LogOut,
  Settings,
  Trophy,
  Share2,
  Download,
  X,
  MessageSquare,
  Compass,
  RefreshCw,
  TrendingUp,
  Sparkles,
  Lock,
  Info,
} from 'lucide-react';
import { api } from '../api/client';
import PublicLayout from '../components/PublicLayout';
import VotingTimelineChart from '../components/VotingTimelineChart';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import { shareImageWithText } from '../utils/shareWithMedia';
import CustomSelect from '../components/CustomSelect';
import ModalPortal from '../components/ModalPortal';
import {
  drawBadgeIcon,
  drawBrandLogo,
  drawRoundedRect,
  loadPublicSaysLogo,
  wrapText,
} from '../utils/brandCanvas';

async function generateBadgeSharePng({ ach, userName }) {
  const logoImg = await loadPublicSaysLogo();
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 520;
  const ctx = canvas.getContext('2d');

  const badgeColor = ach.badgeBg || '#FF5A00';

  // Soft branded gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 1000, 520);
  bgGrad.addColorStop(0, '#FFF2EB');
  bgGrad.addColorStop(0.6, '#F8FAFC');
  bgGrad.addColorStop(1, '#FFF5EB');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1000, 520);

  // Main elevated white card
  ctx.save();
  ctx.shadowColor = 'rgba(15, 13, 30, 0.10)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, 40, 34, 920, 452, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, 40, 34, 920, 452, 26);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFD5BF';
  ctx.stroke();

  // Top accent strip clipped to card
  ctx.save();
  drawRoundedRect(ctx, 40, 34, 920, 452, 26);
  ctx.clip();
  ctx.fillStyle = badgeColor;
  ctx.fillRect(40, 34, 920, 10);
  ctx.restore();

  // Left showcase box (matches profile preview container)
  drawRoundedRect(ctx, 76, 74, 296, 372, 22);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  // Subtle lanyard ribbon behind clip
  ctx.fillStyle = '#FFD5BF';
  ctx.fillRect(212, 74, 24, 52);

  // Lanyard ID Badge illustration (matches preview)
  const badgeX = 122;
  const badgeY = 116;
  const badgeW = 204;
  const badgeH = 284;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 13, 30, 0.14)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 22);
  ctx.clip();

  // Colored top section
  ctx.fillStyle = badgeColor;
  ctx.fillRect(badgeX, badgeY, badgeW, 198);

  // White lanyard slot cutout
  drawRoundedRect(ctx, badgeX + badgeW / 2 - 28, badgeY + 18, 56, 14, 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.fill();

  // Crisp achievement icon centered
  drawBadgeIcon(ctx, ach.id, badgeX + badgeW / 2, badgeY + 114, 74);

  // Bottom milestone plate
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(badgeX, badgeY + 198, badgeW, 86);
  ctx.fillStyle = 'rgba(15, 13, 30, 0.06)';
  ctx.fillRect(badgeX, badgeY + 198, badgeW, 2);

  ctx.fillStyle = badgeColor;
  ctx.font = '800 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  const mText = String(ach.milestone || '');
  const mWidth = ctx.measureText(mText).width;
  ctx.fillText(mText, badgeX + (badgeW - mWidth) / 2, badgeY + 249);
  ctx.restore();

  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 22);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(15, 13, 30, 0.08)';
  ctx.stroke();

  // Right Column: Public Says Branding + Badge Metadata
  const rightX = 416;
  drawBrandLogo(ctx, logoImg, rightX, 76, 36);

  // Achievement Unlocked Pill
  const pillText = 'ACHIEVEMENT UNLOCKED';
  ctx.font = '700 13px "DM Sans", sans-serif';
  const pillW = ctx.measureText(pillText).width + 28;
  drawRoundedRect(ctx, rightX, 134, pillW, 30, 15);
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = badgeColor;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = badgeColor;
  ctx.fillText(pillText, rightX + 14, 154);

  // Title
  ctx.fillStyle = '#001A4D';
  ctx.font = 'bold 40px "Outfit", "DM Sans", sans-serif';
  const titleLines = wrapText(ctx, ach.title, 496).slice(0, 2);
  let textY = 216;
  for (const line of titleLines) {
    ctx.fillText(line, rightX, textY);
    textY += 46;
  }

  // Description
  ctx.fillStyle = '#334870';
  ctx.font = '500 20px "DM Sans", sans-serif';
  const descLines = wrapText(ctx, ach.desc, 496).slice(0, 3);
  let descY = textY + 6;
  for (const line of descLines) {
    ctx.fillText(line, rightX, descY);
    descY += 28;
  }

  // Footer divider & Earned By row
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rightX, 378);
  ctx.lineTo(916, 378);
  ctx.stroke();

  const initial = (userName || 'V')[0].toUpperCase();
  ctx.beginPath();
  ctx.arc(rightX + 22, 422, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#FF5A00';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px "Outfit", sans-serif';
  const initW = ctx.measureText(initial).width;
  ctx.fillText(initial, rightX + 22 - initW / 2, 429);

  ctx.fillStyle = '#001A4D';
  ctx.font = '700 18px "DM Sans", sans-serif';
  ctx.fillText(`Earned by ${userName || 'Public Says Voter'}`, rightX + 56, 417);

  ctx.fillStyle = '#5C6F91';
  ctx.font = '500 14px "DM Sans", sans-serif';
  ctx.fillText('Public Says · Civic Voter Collectible', rightX + 56, 439);

  return canvas.toDataURL('image/png');
}

async function generateWrappedPng({ user, stats, persona, unlockedCount, totalBadges }) {
  const logoImg = await loadPublicSaysLogo();
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');

  // Brand Wash Background
  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 630);
  bgGrad.addColorStop(0, '#FFF2EB');
  bgGrad.addColorStop(1, '#FFF5EB');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 630);

  // Main Card
  drawRoundedRect(ctx, 44, 40, 1112, 550, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFD5BF';
  ctx.stroke();

  // Top violet accent strip
  ctx.save();
  drawRoundedRect(ctx, 44, 40, 1112, 550, 28);
  ctx.clip();
  ctx.fillStyle = '#FF5A00';
  ctx.fillRect(44, 40, 1112, 12);
  ctx.restore();

  // Header with Official Logo
  drawBrandLogo(ctx, logoImg, 88, 72, 40);
  ctx.fillStyle = '#5C6F91';
  ctx.font = '600 18px "DM Sans", sans-serif';
  const wrapTag = 'Voter Wrapped';
  const wrapW = ctx.measureText(wrapTag).width;
  ctx.fillText(wrapTag, 1112 - wrapW, 99);

  // Persona pill
  drawRoundedRect(ctx, 88, 134, 300, 42, 21);
  ctx.fillStyle = '#FFF3E6';
  ctx.fill();
  ctx.fillStyle = '#D97214';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(persona, 110, 161);

  // Name & Location
  ctx.fillStyle = '#001A4D';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(user.name || 'Public Says Voter', 88, 232);

  ctx.fillStyle = '#73768C';
  ctx.font = '500 20px sans-serif';
  ctx.fillText(
    `${user.location ? `${user.location} · ` : ''}${unlockedCount} of ${totalBadges} Achievements Unlocked`,
    88,
    268
  );

  // 4 Stat Tiles
  const tiles = [
    { label: 'Polls Voted', value: String(stats.uniquePollsVoted || 0), bg: '#FFF2EB', fg: '#D94C00' },
    { label: 'Day Streak', value: `${user.streakCount || 0}d`, bg: '#FFF3E6', fg: '#D97214' },
    { label: 'Majority Match', value: `${stats.consensusRate || 0}%`, bg: '#FFF2EB', fg: '#D94C00' },
    { label: 'Comments', value: String(stats.commentsPosted || 0), bg: '#F8FAFC', fg: '#001A4D' },
  ];

  tiles.forEach((t, idx) => {
    const x = 88 + idx * 260;
    const y = 310;
    drawRoundedRect(ctx, x, y, 240, 160, 18);
    ctx.fillStyle = t.bg;
    ctx.fill();

    ctx.fillStyle = t.fg;
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(t.value, x + 24, y + 84);

    ctx.fillStyle = '#52556A';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(t.label, x + 24, y + 124);
  });

  // Footer
  ctx.fillStyle = '#73768C';
  ctx.font = '600 18px sans-serif';
  ctx.fillText(
    stats.topCategory
      ? `Top Category: ${stats.topCategory} · Join me on Public Says`
      : 'Join the conversation on Public Says',
    88,
    540
  );

  return canvas.toDataURL('image/png');
}

export default function ProfilePage() {
  const { user, openAuthModal, logout, refreshUser } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'settings'
  const [history, setHistory] = useState([]);
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [stats, setStats] = useState({
    uniquePollsVoted: 0,
    totalVoteEvents: 0,
    voteChanges: 0,
    commentsPosted: 0,
    categoriesExplored: 0,
    topCategory: null,
    majorityMatches: 0,
    consensusRate: 0,
  });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Share card modal
  const [shareOpen, setShareOpen] = useState(false);
  const [wrappedPng, setWrappedPng] = useState('');

  // Badge share modal
  const [badgeShareTarget, setBadgeShareTarget] = useState(null);
  const [badgeSharePng, setBadgeSharePng] = useState('');

  // Settings form state
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [followedCategories, setFollowedCategories] = useState([]);
  const [prefs, setPrefs] = useState({
    push: true,
    email: true,
    frequency: 'daily',
    newPolls: true,
    trending: true,
    recheckin: true,
  });

  useEffect(() => {
    api.categories
      .list({ activeOnly: 'true' })
      .then((cats) => {
        setCategories(Array.isArray(cats) ? cats : cats.items || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api.auth
      .me()
      .then((res) => {
        const u = res.user;
        setName(u.name || '');
        setLocation(u.location || '');
        setFollowedCategories((u.followedCategories || []).map((c) => c._id || c));
        if (u.notificationPrefs) setPrefs((p) => ({ ...p, ...u.notificationPrefs }));
        setHistory(res.opinionHistory || []);
        if (res.stats) setStats(res.stats);
        if (res.timelineEvents) setTimelineEvents(res.timelineEvents);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?._id]);

  const toggleCategory = (id) => {
    setFollowedCategories((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.auth.updateMe({
        name: name.trim(),
        location: location.trim(),
        followedCategories,
        notificationPrefs: prefs,
      });
      await refreshUser();
      addToast('Settings saved');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <PublicLayout>
        <div className="max-w-lg mx-auto bg-surface border border-border rounded-lg p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-md bg-brand-wash text-brand flex items-center justify-center mx-auto">
            <User className="w-6 h-6" />
          </div>
          <h1 className="font-display font-bold text-2xl text-ink">
            Sign in to view your Profile
          </h1>
          <p className="text-sm text-muted">
            Unlock your voter stats, collectible achievements, streaks, and manage your preferences.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="px-5 py-2.5 rounded-md bg-brand text-white text-sm font-semibold hover:bg-brand-dark"
          >
            Sign In / Verify
          </button>
        </div>
      </PublicLayout>
    );
  }

  // Compute Persona & Collectibles/Achievements
  const persona =
    stats.uniquePollsVoted >= 15
      ? 'Civic Trailblazer'
      : stats.uniquePollsVoted >= 5
      ? 'Pulse Regular'
      : stats.uniquePollsVoted >= 1
      ? 'Rising Voice'
      : 'Curious Reader';

  const achievements = [
    {
      id: 'first_voice',
      title: 'First Voice',
      desc: 'Cast your very first poll vote',
      milestone: '01 VOTE',
      badgeBg: '#FF4B4B',
      icon: Sparkles,
      current: stats.uniquePollsVoted,
      target: 1,
      accent: false,
    },
    {
      id: 'pulse_regular',
      title: 'Pulse Regular',
      desc: 'Vote in 5 different polls',
      milestone: '05 POLLS',
      badgeBg: '#B434B4',
      icon: Trophy,
      current: stats.uniquePollsVoted,
      target: 5,
      accent: true,
    },
    {
      id: 'poll_veteran',
      title: 'Poll Veteran',
      desc: 'Vote in 15 different polls',
      milestone: '15 POLLS',
      badgeBg: '#0078D4',
      icon: Award,
      current: stats.uniquePollsVoted,
      target: 15,
      accent: false,
    },
    {
      id: 'streak_7',
      title: '7-Day Streak',
      desc: 'Vote 7 days in a row',
      milestone: '7 DAYS',
      badgeBg: '#FD4040',
      icon: Flame,
      current: user.streakCount || 0,
      target: 7,
      accent: true,
    },
    {
      id: 'commentator',
      title: 'Civic Commentator',
      desc: 'Share your perspective in comments',
      milestone: 'COMMENT',
      badgeBg: '#FF5A00',
      icon: MessageSquare,
      current: stats.commentsPosted,
      target: 1,
      accent: false,
    },
    {
      id: 'open_mind',
      title: 'Open Mind',
      desc: 'Update a vote as new facts emerge',
      milestone: 'RETHINK',
      badgeBg: '#FD4040',
      icon: RefreshCw,
      current: stats.voteChanges,
      target: 1,
      accent: false,
    },
    {
      id: 'explorer',
      title: 'Category Explorer',
      desc: 'Vote across 3+ categories',
      milestone: '3+ TOPICS',
      badgeBg: '#FF2F75',
      icon: Compass,
      current: stats.categoriesExplored,
      target: 3,
      accent: false,
    },
    {
      id: 'majority_pulse',
      title: 'Majority Pulse',
      desc: 'Align with the leading view on 3+ polls',
      milestone: 'TOP 3X',
      badgeBg: '#001A4D',
      icon: TrendingUp,
      current: stats.majorityMatches,
      target: 3,
      accent: true,
    },
  ];

  const unlockedCount = achievements.filter((a) => a.current >= a.target).length;

  const openShareModal = async () => {
    setShareOpen(true);
    try {
      const png = await generateWrappedPng({
        user,
        stats,
        persona,
        unlockedCount,
        totalBadges: achievements.length,
      });
      setWrappedPng(png);
    } catch {
      setWrappedPng('');
    }
  };

  const shareText = encodeURIComponent(
    `My Public Says Voter Card: ${persona} · ${stats.uniquePollsVoted} polls voted, ${user.streakCount || 0}-day streak, ${unlockedCount}/${achievements.length} achievements!`
  );

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Profile Header & Tab Switcher */}
        <div className="bg-surface border border-border rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-brand text-white flex items-center justify-center font-display font-bold text-xl shrink-0">
              {(user.name || 'U')[0].toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display font-bold text-2xl text-ink">{user.name}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-accent/15 text-ink text-xs font-semibold">
                  {persona}
                </span>
              </div>
              <p className="text-xs text-caption mt-0.5">
                {user.phone || user.email} {user.location ? `· ${user.location}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-md bg-white border border-border">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
                  activeTab === 'overview'
                    ? 'bg-brand text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                Stats &amp; Badges
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
                  activeTab === 'settings'
                    ? 'bg-brand text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                Settings
              </button>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white border border-border text-xs font-semibold text-muted hover:text-ink"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* ─── TAB 1: STATS, WRAPPED CARD & ACHIEVEMENTS ─── */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Spotify-Wrapped-Style Highlight Card */}
            <section className="bg-white border border-brand-border rounded-lg p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-brand">
                    Your Civic Snapshot
                  </span>
                  <h2 className="font-display font-bold text-2xl text-ink mt-0.5">
                    {persona}
                  </h2>
                  <p className="text-xs text-caption mt-0.5">
                    {stats.topCategory
                      ? `Most active in ${stats.topCategory} · ${unlockedCount} of ${achievements.length} collectibles unlocked`
                      : `${unlockedCount} of ${achievements.length} collectibles unlocked`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openShareModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold transition-colors shrink-0 self-start sm:self-auto"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share My Voter Card
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-lg bg-brand-wash border border-brand-border p-4">
                  <p className="text-xs font-semibold text-brand-dark">Polls Voted</p>
                  <p className="font-display font-bold text-3xl text-ink mt-1">
                    {stats.uniquePollsVoted}
                  </p>
                  <p className="text-[11px] text-caption mt-0.5">
                    {stats.totalVoteEvents} total actions
                  </p>
                </div>

                <div className="rounded-lg bg-accent/15 border border-accent/30 p-4">
                  <p className="text-xs font-semibold text-ink flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-accent" /> Voting Streak
                  </p>
                  <p className="font-display font-bold text-3xl text-ink mt-1">
                    {user.streakCount || 0}d
                  </p>
                  <p className="text-[11px] text-caption mt-0.5">Keep the daily habit</p>
                </div>

                <div className="rounded-lg bg-brand-wash border border-brand-border p-4">
                  <p className="text-xs font-semibold text-brand-dark">Majority Match</p>
                  <p className="font-display font-bold text-3xl text-ink mt-1">
                    {stats.consensusRate}%
                  </p>
                  <p className="text-[11px] text-caption mt-0.5">
                    {stats.majorityMatches} leading picks
                  </p>
                </div>

                <div className="rounded-lg bg-surface border border-border p-4">
                  <p className="text-xs font-semibold text-muted">Comments Posted</p>
                  <p className="font-display font-bold text-3xl text-ink mt-1">
                    {stats.commentsPosted}
                  </p>
                  <p className="text-[11px] text-caption mt-0.5">
                    {stats.categoriesExplored} categories explored
                  </p>
                </div>
              </div>
            </section>

            {/* User Analytics: Voting Activity & Event Markers Graph */}
            <VotingTimelineChart
              opinionHistory={history}
              timelineEvents={timelineEvents}
            />

            {/* Collectibles & Achievements Grid */}
            <section className="bg-white border border-border rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-xl text-ink">
                    Collectibles &amp; Achievements
                  </h2>
                  <p className="text-xs text-caption mt-0.5">
                    Unlock badges as you vote, explore categories, and join discussions.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold">
                  {unlockedCount} / {achievements.length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {achievements.map((ach) => {
                  const Icon = ach.icon;
                  const unlocked = ach.current >= ach.target;
                  const pct = Math.min(100, Math.round((ach.current / ach.target) * 100));
                  const headerBg = unlocked ? ach.badgeBg : '#94A3B8';
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-2xl p-3.5 border bg-white flex flex-col justify-between gap-3.5 transition-all ${
                        unlocked
                          ? 'border-border shadow-sm hover:border-brand/50'
                          : 'border-border/80 opacity-85'
                      }`}
                    >
                      {/* Lanyard ID Badge Illustration */}
                      <div className="rounded-xl bg-surface/60 border border-border/50 py-5 px-4 flex items-center justify-center relative">
                        <div className="w-28 rounded-xl overflow-hidden shadow-md border border-black/5 bg-white">
                          <div
                            className="h-20 relative flex items-center justify-center"
                            style={{ backgroundColor: headerBg }}
                          >
                            {/* Lanyard Slot Cutout */}
                            <div className="w-7 h-2 rounded-full bg-white/95 absolute top-2 left-1/2 -translate-x-1/2 shadow-inner" />
                            <div className="mt-2">
                              {unlocked ? (
                                <Icon className="w-9 h-9 text-white drop-shadow-sm" />
                              ) : (
                                <Lock className="w-7 h-7 text-white/90" />
                              )}
                            </div>
                          </div>
                          <div className="bg-[#F1F5F9] py-1.5 px-2 text-center border-t border-black/5">
                            <span
                              className="font-mono font-extrabold text-xs tracking-wider"
                              style={{ color: unlocked ? ach.badgeBg : '#64748B' }}
                            >
                              {ach.milestone}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Badge Metadata + Eye & Share Actions */}
                      <div className="px-1 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-sm text-ink truncate">
                              {ach.title}
                            </h3>
                            <p className="text-xs text-muted mt-0.5 line-clamp-2">
                              {ach.desc}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <div className="relative group">
                              <button
                                type="button"
                                aria-label={`Unlock info for ${ach.title}`}
                                className="p-1.5 rounded-full bg-surface border border-border text-muted hover:text-brand hover:border-brand focus:outline-none focus:border-brand focus:text-brand transition-colors"
                              >
                                <Info className="w-3.5 h-3.5" />
                              </button>
                              <div className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute right-0 bottom-full mb-2 w-56 p-3 rounded-md bg-ink text-white shadow-lg z-30">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-light">
                                  How to Unlock
                                </p>
                                <p className="text-xs font-medium mt-0.5 leading-snug">
                                  {ach.desc}
                                </p>
                                <p className="text-[11px] text-white/75 mt-1.5 pt-1.5 border-t border-white/10">
                                  Progress:{' '}
                                  <strong className="text-white">
                                    {Math.min(ach.current, ach.target)} / {ach.target}
                                  </strong>
                                  {unlocked ? ' · Unlocked!' : ''}
                                </p>
                              </div>
                            </div>
                            {unlocked && (
                              <button
                                type="button"
                                onClick={async () => {
                                  setBadgeShareTarget(ach);
                                  setBadgeSharePng('');
                                  try {
                                    const png = await generateBadgeSharePng({
                                      ach,
                                      userName: user.name,
                                    });
                                    setBadgeSharePng(png);
                                  } catch {
                                    setBadgeSharePng('');
                                  }
                                }}
                                title="Share badge"
                                aria-label={`Share ${ach.title} badge`}
                                className="p-1.5 rounded-full bg-surface border border-border text-brand hover:bg-brand hover:text-white transition-colors"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px]">
                          <span className={unlocked ? 'font-semibold text-brand' : 'text-caption'}>
                            {unlocked ? 'Earned' : `Progress: ${Math.min(ach.current, ach.target)} / ${ach.target}`}
                          </span>
                          {!unlocked && <span className="text-caption">{pct}%</span>}
                        </div>
                        {!unlocked && (
                          <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
                            <div
                              className="h-full bg-brand rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ─── TAB 2: SETTINGS (Preferences, Following, Notifications & Opinion History) ─── */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Profile, Followed Categories/Tags & Notifications */}
            <form
              onSubmit={handleSave}
              className="bg-white border border-border rounded-lg p-6 space-y-5"
            >
              <h2 className="font-display font-bold text-lg text-ink">
                Account, Following &amp; Notifications
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Location (State/City)
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Maharashtra"
                    className="w-full px-3.5 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              {/* Follow Categories */}
              <div>
                <p className="text-xs font-semibold text-ink flex items-center gap-1.5 mb-2">
                  <FolderKanban className="w-3.5 h-3.5 text-brand" /> Follow Categories
                </p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => {
                    const active = followedCategories.includes(c._id);
                    return (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => toggleCategory(c._id)}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-brand-wash border-brand text-brand-dark'
                            : 'bg-surface border-border text-muted'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 text-brand" />}
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notifications */}
              <div className="pt-3 border-t border-border space-y-3">
                <p className="text-xs font-semibold text-ink flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-brand" /> Notification Settings
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { key: 'push', label: 'Push notifications' },
                    { key: 'email', label: 'Email alerts' },
                    { key: 'newPolls', label: 'New polls in followed topics' },
                    { key: 'trending', label: 'Trending polls' },
                    { key: 'recheckin', label: 'Re-check-in reminders (3 mo)' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2 text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(prefs[item.key])}
                        onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                        className="accent-brand"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-medium text-caption mb-1">
                    Notification Frequency
                  </label>
                  <CustomSelect
                    value={prefs.frequency}
                    onChange={(val) => setPrefs((p) => ({ ...p, frequency: val }))}
                    size="xs"
                    className="w-44"
                    ariaLabel="Notification Frequency"
                    options={[
                      { value: 'instant', label: 'Instant' },
                      { value: 'daily', label: 'Daily Digest' },
                      { value: 'weekly', label: 'Weekly Summary' },
                    ]}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-md bg-brand text-white text-sm font-semibold hover:bg-brand-dark disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save Settings'}
              </button>
            </form>

            {/* Opinion History */}
            <div className="bg-white border border-border rounded-lg p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                <History className="w-5 h-5 text-brand" />
                Opinion History
              </h2>
              <p className="text-xs text-caption">
                Only visible to you. Every vote and vote change is recorded with its timestamp.
              </p>

              {loading ? (
                <p className="text-sm text-caption py-6 text-center">Loading history…</p>
              ) : history.length === 0 ? (
                <div className="bg-surface border border-border rounded-md p-6 text-center text-sm text-caption">
                  You haven&apos;t voted on any polls yet.
                </div>
              ) : (
                <div className="divide-y divide-border border border-border rounded-md max-h-[520px] overflow-y-auto">
                  {history.map((ev) => (
                    <div key={ev._id} className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-brand-dark">
                          {ev.isChange ? 'Changed vote to:' : 'Voted:'} {ev.optionText}
                        </span>
                        <span className="text-[11px] text-caption">
                          {new Date(ev.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-ink">
                        {ev.pollId?.question || 'Poll'}
                      </p>
                      {ev.reason && (
                        <p className="text-xs text-muted italic">
                          Reason: &ldquo;{ev.reason}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Shareable Wrapped Card Modal */}
      {shareOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
          <div className="bg-white border border-border rounded-lg max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                <Share2 className="w-4 h-4 text-brand" />
                Share Your Voter Card
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {wrappedPng && (
              <div className="rounded-lg overflow-hidden border border-border bg-surface">
                <img src={wrappedPng} alt="Voter Wrapped Card" className="w-full h-auto block" />
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {wrappedPng && (
                <a
                  href={wrappedPng}
                  download="public-says-voter-card.png"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-brand text-white text-xs font-semibold hover:bg-brand-dark"
                >
                  <Download className="w-3.5 h-3.5" /> PNG
                </a>
              )}
              <a
                href={`https://wa.me/?text=${shareText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold text-center hover:bg-brand hover:text-white transition-colors"
              >
                WhatsApp
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${shareText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-md bg-surface border border-border text-ink text-xs font-semibold text-center hover:border-brand transition-colors"
              >
                Share on X
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.origin)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-md bg-surface border border-border text-ink text-xs font-semibold text-center hover:border-brand transition-colors"
              >
                LinkedIn
              </a>
            </div>
            {wrappedPng && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await shareImageWithText({
                      dataUrl: wrappedPng,
                      filename: 'public-says-voter-card.png',
                      title: 'My Public Says Voter Card',
                      text: decodeURIComponent(shareText),
                      url: window.location.origin,
                    });
                    if (res === 'copied_image') {
                      addToast('Voter card image copied! Paste it into WhatsApp, X, or LinkedIn.');
                    }
                  } catch {
                    // cancelled
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold"
              >
                <Share2 className="w-3.5 h-3.5" /> Share Image + Text
              </button>
            )}
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Share Earned Badge Modal */}
      {badgeShareTarget && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
          <div className="bg-white border border-border rounded-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                <Share2 className="w-4 h-4 text-brand" />
                Share Badge: {badgeShareTarget.title}
              </h3>
              <button
                type="button"
                onClick={() => setBadgeShareTarget(null)}
                className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {badgeSharePng && (
              <div className="rounded-lg overflow-hidden border border-border bg-surface">
                <img src={badgeSharePng} alt={badgeShareTarget.title} className="w-full h-auto block" />
              </div>
            )}

            {(() => {
              const badgeOgUrl = `${window.location.origin}/api/share/og/badge/${encodeURIComponent(
                badgeShareTarget.id
              )}?${new URLSearchParams({
                title: badgeShareTarget.title,
                desc: badgeShareTarget.desc,
                color: badgeShareTarget.badgeBg || '#FF5A00',
                user: user?.name || 'Voter',
              }).toString()}`;
              const badgeMsg = `I unlocked the "${badgeShareTarget.title}" badge on Public Says! (${badgeShareTarget.desc}) ${badgeOgUrl}`;
              return (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {badgeSharePng && (
                      <a
                        href={badgeSharePng}
                        download={`public-says-badge-${badgeShareTarget.id}.png`}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-brand text-white text-xs font-semibold hover:bg-brand-dark"
                      >
                        <Download className="w-3.5 h-3.5" /> PNG
                      </a>
                    )}
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(badgeMsg)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold text-center hover:bg-brand hover:text-white transition-colors"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                        `I unlocked the "${badgeShareTarget.title}" badge on Public Says!`
                      )}&url=${encodeURIComponent(badgeOgUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-md bg-surface border border-border text-ink text-xs font-semibold text-center hover:border-brand transition-colors"
                    >
                      Share on X
                    </a>
                    <a
                      href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(badgeOgUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-md bg-surface border border-border text-ink text-xs font-semibold text-center hover:border-brand transition-colors"
                    >
                      LinkedIn
                    </a>
                  </div>
                  {badgeSharePng && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await shareImageWithText({
                            dataUrl: badgeSharePng,
                            filename: `public-says-badge-${badgeShareTarget.id}.png`,
                            title: badgeShareTarget.title,
                            text: badgeMsg,
                            url: badgeOgUrl,
                          });
                          if (res === 'copied_image') {
                            addToast('Badge image copied! Paste it directly into WhatsApp, X, or LinkedIn.');
                          }
                        } catch {
                          // cancelled
                        }
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold"
                    >
                      <Share2 className="w-3.5 h-3.5" /> Share Badge Image + Text
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
        </ModalPortal>
      )}
    </PublicLayout>
  );
}
