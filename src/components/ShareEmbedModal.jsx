import { useEffect, useState } from 'react';
import { X, Copy, Check, Share2, Code2, Download, ChevronDown } from 'lucide-react';
import ModalPortal from './ModalPortal';
import {
  drawBrandLogo,
  drawRoundedRect,
  loadPublicSaysLogo,
  wrapText,
} from '../utils/brandCanvas';
import { POLL_OPTION_COLORS } from '../utils/pollColors';
import { shareImageWithText } from '../utils/shareWithMedia';
import { useToast } from './ToastContext';

async function generateArticleCardPng(title, shareUrl) {
  const logoImg = await loadPublicSaysLogo();
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFF2EB';
  ctx.fillRect(0, 0, 1200, 630);
  drawRoundedRect(ctx, 44, 38, 1112, 554, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = '#FF5A00';
  ctx.fillRect(44, 38, 1112, 10);
  drawBrandLogo(ctx, logoImg, 84, 72, 42);
  ctx.fillStyle = '#001A4D';
  ctx.font = 'bold 42px Outfit, sans-serif';
  const lines = wrapText(ctx, title || 'Public Says Story', 1020, 4);
  lines.forEach((line, i) => ctx.fillText(line, 84, 200 + i * 56));
  ctx.fillStyle = '#5C6F91';
  ctx.font = '500 22px sans-serif';
  ctx.fillText(shareUrl.replace(/^https?:\/\//, ''), 84, 535);
  return canvas.toDataURL('image/png');
}

async function generateResultCardPng(poll, shareUrl) {
  const logoImg = await loadPublicSaysLogo();
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');

  // Soft branded gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 630);
  bgGrad.addColorStop(0, '#FFF2EB');
  bgGrad.addColorStop(0.55, '#F8FAFC');
  bgGrad.addColorStop(1, '#FFF5EB');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle decorative ambient glows
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#FF5A00';
  ctx.beginPath();
  ctx.arc(1120, 90, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FD4040';
  ctx.beginPath();
  ctx.arc(80, 560, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Elevated white card with soft drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(15, 13, 30, 0.10)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, 44, 38, 1112, 554, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, 44, 38, 1112, 554, 28);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFD5BF';
  ctx.stroke();

  // Top brand accent ribbon (clipped to card corners)
  ctx.save();
  drawRoundedRect(ctx, 44, 38, 1112, 554, 28);
  ctx.clip();
  const barGrad = ctx.createLinearGradient(44, 38, 1156, 38);
  barGrad.addColorStop(0, '#FF5A00');
  barGrad.addColorStop(0.75, '#FF8540');
  barGrad.addColorStop(1, '#FD4040');
  ctx.fillStyle = barGrad;
  ctx.fillRect(44, 38, 1112, 10);
  ctx.restore();

  // Header: Official Public Says Logo + Meta Pill
  drawBrandLogo(ctx, logoImg, 84, 72, 42);

  const totalVotes = poll.totalVotes ?? 0;
  const metaText = poll.chartsHidden
    ? 'Live Community Poll'
    : `${totalVotes.toLocaleString()} ${totalVotes === 1 ? 'vote' : 'votes'} · Live Poll`;
  ctx.font = '600 18px "DM Sans", sans-serif';
  const metaTextWidth = ctx.measureText(metaText).width;
  const pillW = metaTextWidth + 36;
  const pillX = 1116 - pillW;
  drawRoundedRect(ctx, pillX, 74, pillW, 38, 19);
  ctx.fillStyle = '#FFF2EB';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#FFD5BF';
  ctx.stroke();

  ctx.fillStyle = '#D94C00';
  ctx.fillText(metaText, pillX + 18, 99);

  // Poll Question
  ctx.fillStyle = '#001A4D';
  ctx.font = 'bold 34px "Outfit", "DM Sans", sans-serif';
  const qLines = wrapText(ctx, poll.question, 1024).slice(0, 2);
  let y = 166;
  for (const line of qLines) {
    ctx.fillText(line, 84, y);
    y += 42;
  }

  // Option bars (up to 4)
  const options = (poll.options || []).slice(0, 4);
  const maxVotes = Math.max(0, ...options.map((o) => o.votes || 0));
  const barColors = POLL_OPTION_COLORS;

  const startY = qLines.length > 1 ? y + 10 : y + 20;
  const availableH = 516 - startY;
  const rowGap = 12;
  const rowH = Math.min(68, Math.floor((availableH - rowGap * Math.max(0, options.length - 1)) / Math.max(1, options.length)));

  options.forEach((opt, idx) => {
    const rowY = startY + idx * (rowH + rowGap);
    const votes = opt.votes || 0;
    const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
    const isLeader = !poll.chartsHidden && totalVotes > 0 && votes === maxVotes;

    drawRoundedRect(ctx, 84, rowY, 1032, rowH, 14);
    ctx.fillStyle = isLeader ? '#F6F5FF' : '#F8FAFC';
    ctx.fill();
    ctx.lineWidth = isLeader ? 2 : 1.5;
    ctx.strokeStyle = isLeader ? '#B8B3FA' : '#E2E8F0';
    ctx.stroke();

    // Option text
    ctx.fillStyle = '#001A4D';
    ctx.font = `${isLeader ? '700' : '600'} 20px "DM Sans", sans-serif`;
    const labelText = String(opt.text || '').slice(0, 56);
    ctx.fillText(labelText, 108, rowY + (poll.chartsHidden ? rowH / 2 + 7 : 28));

    if (!poll.chartsHidden) {
      const pctLabel = `${pct}%`;
      ctx.font = '700 20px "Outfit", "DM Sans", sans-serif';
      ctx.fillStyle = isLeader ? '#D94C00' : '#001A4D';
      const pw = ctx.measureText(pctLabel).width;
      ctx.fillText(pctLabel, 1092 - pw, rowY + 28);

      // Progress track
      const trackY = rowY + rowH - 22;
      drawRoundedRect(ctx, 108, trackY, 984, 10, 5);
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();

      // Progress fill
      if (pct > 0) {
        const fillW = Math.max(14, Math.round((984 * pct) / 100));
        drawRoundedRect(ctx, 108, trackY, fillW, 10, 5);
        ctx.fillStyle = isLeader ? '#FF5A00' : barColors[idx % barColors.length];
        ctx.fill();
      }
    }
  });

  // Footer divider & CTA
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, 526);
  ctx.lineTo(1116, 526);
  ctx.stroke();

  const cleanUrl = String(shareUrl || '').replace(/^https?:\/\//, '');
  const maxUrlText =
    cleanUrl.length > 58 ? `${cleanUrl.slice(0, 55)}…` : cleanUrl;

  ctx.fillStyle = '#5C6F91';
  ctx.font = '500 17px "DM Sans", sans-serif';
  ctx.fillText(`Vote & join the discussion · ${maxUrlText}`, 84, 562);

  // Right-side CTA pill
  const ctaLabel = 'Cast Your Vote →';
  ctx.font = '700 16px "DM Sans", sans-serif';
  const ctaW = ctx.measureText(ctaLabel).width + 32;
  const ctaX = 1116 - ctaW;
  drawRoundedRect(ctx, ctaX, 539, ctaW, 34, 17);
  ctx.fillStyle = '#FF5A00';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(ctaLabel, ctaX + 16, 561);

  return canvas.toDataURL('image/png');
}

export default function ShareEmbedModal({ open, onClose, poll, articleUrl, articleTitle = '' }) {
  const { addToast } = useToast();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);
  const [cardImageUrl, setCardImageUrl] = useState('');

  const shareUrl = articleUrl || window.location.href;
  const articleSlugMatch = shareUrl.match(/\/article\/([^/?#]+)/);
  const ogShareUrl = articleSlugMatch
    ? `${window.location.origin}/api/share/og/article/${articleSlugMatch[1]}`
    : poll?._id
    ? `${window.location.origin}/api/share/og/poll/${poll._id}`
    : shareUrl;

  useEffect(() => {
    if (!open) setShowEmbed(false);
  }, [open]);

  useEffect(() => {
    let active = true;
    if (open && poll) {
      generateResultCardPng(poll, shareUrl)
        .then((url) => {
          if (active) setCardImageUrl(url);
        })
        .catch(() => {
          if (active) setCardImageUrl('');
        });
    } else if (open && articleTitle) {
      generateArticleCardPng(articleTitle, shareUrl)
        .then((url) => {
          if (active) setCardImageUrl(url);
        })
        .catch(() => {
          if (active) setCardImageUrl('');
        });
    } else {
      setCardImageUrl('');
    }
    return () => {
      active = false;
    };
  }, [open, poll, articleTitle, shareUrl]);

  if (!open || (!poll && !articleTitle)) return null;

  const embedUrl = poll ? `${window.location.origin}/embed/poll/${poll._id}` : '';
  const embedCode = poll
    ? `<iframe src="${embedUrl}" width="100%" height="380" style="border:1px solid #E5E7EB;border-radius:14px;" title="${poll.question}"></iframe>\n<p style="font-size:12px;">Powered by <a href="${window.location.origin}" target="_blank" rel="noopener">Public Says</a></p>`
    : '';

  const headline = poll?.question || articleTitle;
  const plainShareText = poll
    ? `${headline} — Vote now on Public Says: ${ogShareUrl}`
    : `${headline} — Read on Public Says: ${ogShareUrl}`;
  const shareText = encodeURIComponent(plainShareText);
  const whatsappUrl = `https://wa.me/?text=${shareText}`;
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    poll ? `${headline} — Vote now on Public Says` : `${headline} — Read on Public Says`
  )}&url=${encodeURIComponent(ogShareUrl)}`;
  const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(ogShareUrl)}`;

  const handleNativeMediaShare = async () => {
    try {
      const result = await shareImageWithText({
        dataUrl: cardImageUrl,
        filename: poll ? `public-says-poll-${poll._id}.png` : 'public-says-article.png',
        title: headline,
        text: plainShareText,
        url: ogShareUrl,
      });
      if (result === 'copied_image') {
        await navigator.clipboard.writeText(plainShareText).catch(() => {});
        addToast('Share card image copied! Paste directly into X, WhatsApp, or LinkedIn.');
      }
    } catch {
      // user cancelled
    }
  };

  const copyText = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-border rounded-lg max-w-xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
            <Share2 className="w-5 h-5 text-brand" />
            {poll ? 'Share Result Card' : 'Share Article'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Generated Shareable Image Preview */}
        {cardImageUrl && (
          <div className="rounded-lg overflow-hidden border border-border bg-surface">
            <img
              src={cardImageUrl}
              alt="Shareable poll result card"
              className="w-full h-auto block"
            />
          </div>
        )}

        {/* Social Share Buttons (X, WhatsApp, LinkedIn + Image+Text Share) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-md bg-surface border border-border text-ink text-xs font-semibold text-center hover:border-brand hover:text-brand transition-colors"
          >
            WhatsApp
          </a>
          <a
            href={xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-md bg-surface border border-border text-ink text-xs font-semibold text-center hover:border-brand hover:text-brand transition-colors"
          >
            Share on X
          </a>
          <a
            href={linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-md bg-surface border border-border text-ink text-xs font-semibold text-center hover:border-brand hover:text-brand transition-colors"
          >
            LinkedIn
          </a>
          <button
            type="button"
            onClick={() => copyText(ogShareUrl, setCopiedLink)}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-brand-wash border border-brand-border text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white hover:border-brand transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedLink ? 'Copied' : 'Copy Link'}
          </button>
        </div>

        {cardImageUrl && (
          <button
            type="button"
            onClick={handleNativeMediaShare}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold transition-colors shadow-sm"
          >
            <Share2 className="w-4 h-4" />
            Share Image + Text (WhatsApp / X / LinkedIn)
          </button>
        )}

        {/* Download & Embed Action Row (for poll-linked articles) */}
        {poll && (
          <div className="pt-3 border-t border-border space-y-3">
            <div className={`grid gap-2.5 ${cardImageUrl ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <button
                type="button"
                onClick={() => setShowEmbed((v) => !v)}
                aria-expanded={showEmbed}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md border text-xs font-semibold transition-colors ${
                  showEmbed
                    ? 'bg-brand-wash border-brand text-brand-dark'
                    : 'bg-surface border-border text-ink hover:border-brand hover:text-brand'
                }`}
              >
                <Code2 className="w-4 h-4 text-brand shrink-0" />
                <span>Embed Code</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-caption transition-transform duration-150 ${
                    showEmbed ? 'rotate-180 text-brand' : ''
                  }`}
                />
              </button>

              {cardImageUrl && (
                <a
                  href={cardImageUrl}
                  download={`public-says-poll-${poll._id}.png`}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold transition-colors shadow-sm"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Download PNG</span>
                </a>
              )}
            </div>

            {showEmbed && (
              <div className="rounded-md bg-surface border border-border p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    Embed on Partner Sites
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(embedCode, setCopiedEmbed)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-white border border-border text-[11px] font-semibold text-brand hover:border-brand transition-colors"
                  >
                    {copiedEmbed ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedEmbed ? 'Copied!' : 'Copy Code'}
                  </button>
                </div>
                <pre className="p-2.5 rounded-sm bg-white border border-border text-[11px] text-muted overflow-x-auto">
                  {embedCode}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
    </ModalPortal>
  );
}
