import { useEffect, useState } from 'react';
import { X, Copy, Check, Share2, Code2, Download } from 'lucide-react';

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function generateResultCardPng(poll, shareUrl) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#F7F7FC';
  ctx.fillRect(0, 0, 1200, 630);

  // Inner white card
  drawRoundedRect(ctx, 48, 42, 1104, 546, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E0DEFB';
  ctx.stroke();

  // Top violet bar
  drawRoundedRect(ctx, 48, 42, 1104, 12, 6);
  ctx.fillStyle = '#6C63F5';
  ctx.fill();

  // Brand header
  ctx.fillStyle = '#6C63F5';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Public Says', 88, 106);

  const totalVotes = poll.totalVotes ?? 0;
  const metaRight = poll.chartsHidden
    ? 'Live Community Poll'
    : `${totalVotes} votes · Non-scientific poll`;
  ctx.fillStyle = '#73768C';
  ctx.font = '600 20px sans-serif';
  const metaWidth = ctx.measureText(metaRight).width;
  ctx.fillText(metaRight, 1112 - metaWidth, 106);

  // Poll Question
  ctx.fillStyle = '#18182E';
  ctx.font = 'bold 36px sans-serif';
  const qLines = wrapText(ctx, poll.question, 1020).slice(0, 2);
  let y = 170;
  for (const line of qLines) {
    ctx.fillText(line, 88, y);
    y += 46;
  }

  // Option bars (up to 4)
  y += 18;
  const options = (poll.options || []).slice(0, 4);
  const barColors = ['#6C63F5', '#F28C28', '#8B85FC', '#5149D6'];

  options.forEach((opt, idx) => {
    const votes = opt.votes || 0;
    const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

    // Option box
    drawRoundedRect(ctx, 88, y, 1024, 66, 12);
    ctx.fillStyle = '#F8F8FC';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E6E6F2';
    ctx.stroke();

    // Option text
    ctx.fillStyle = '#18182E';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(String(opt.text).slice(0, 58), 110, y + 30);

    if (!poll.chartsHidden) {
      const pctLabel = `${pct}%`;
      const pw = ctx.measureText(pctLabel).width;
      ctx.fillText(pctLabel, 1090 - pw, y + 30);

      // Bar track
      drawRoundedRect(ctx, 110, y + 42, 980, 10, 5);
      ctx.fillStyle = '#E8E7FA';
      ctx.fill();

      // Bar fill
      const fillW = Math.max(16, Math.round((980 * pct) / 100));
      drawRoundedRect(ctx, 110, y + 42, fillW, 10, 5);
      ctx.fillStyle = barColors[idx % barColors.length];
      ctx.fill();
    }

    y += 80;
  });

  // Footer link
  ctx.fillStyle = '#73768C';
  ctx.font = '500 18px sans-serif';
  ctx.fillText(`Vote & join the discussion: ${shareUrl}`, 88, 558);

  return canvas.toDataURL('image/png');
}

export default function ShareEmbedModal({ open, onClose, poll, articleUrl }) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [cardImageUrl, setCardImageUrl] = useState('');

  const shareUrl = articleUrl || window.location.href;

  useEffect(() => {
    if (open && poll) {
      try {
        setCardImageUrl(generateResultCardPng(poll, shareUrl));
      } catch {
        setCardImageUrl('');
      }
    }
  }, [open, poll, shareUrl]);

  if (!open || !poll) return null;

  const embedUrl = `${window.location.origin}/embed/poll/${poll._id}`;
  const embedCode = `<iframe src="${embedUrl}" width="100%" height="380" style="border:1px solid #E5E7EB;border-radius:14px;" title="${poll.question}"></iframe>\n<p style="font-size:12px;">Powered by <a href="${window.location.origin}" target="_blank" rel="noopener">Public Says</a></p>`;

  const shareText = encodeURIComponent(`${poll.question} — Vote now on Public Says: ${shareUrl}`);
  const whatsappUrl = `https://wa.me/?text=${shareText}`;
  const xUrl = `https://twitter.com/intent/tweet?text=${shareText}`;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-border rounded-lg max-w-xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
            <Share2 className="w-5 h-5 text-brand" />
            Share Result Card &amp; Embed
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
          <div className="space-y-2.5">
            <div className="rounded-lg overflow-hidden border border-border bg-surface">
              <img
                src={cardImageUrl}
                alt="Shareable poll result card"
                className="w-full h-auto block"
              />
            </div>
            <div className="flex justify-end">
              <a
                href={cardImageUrl}
                download={`public-says-poll-${poll._id}.png`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download Result Image (PNG)
              </a>
            </div>
          </div>
        )}

        {/* Social Share Buttons */}
        <div className="grid grid-cols-3 gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-md bg-brand text-white text-xs font-semibold text-center hover:bg-brand-dark transition-colors"
          >
            WhatsApp
          </a>
          <a
            href={xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-md bg-surface border border-border text-ink text-xs font-semibold text-center hover:border-brand transition-colors"
          >
            Share on X
          </a>
          <button
            type="button"
            onClick={() => copyText(shareUrl, setCopiedLink)}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedLink ? 'Copied' : 'Copy Link'}
          </button>
        </div>

        {/* Embed Code */}
        <div className="space-y-2 pt-2 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <Code2 className="w-4 h-4 text-brand" />
              Embed on Partner Sites
            </span>
            <button
              type="button"
              onClick={() => copyText(embedCode, setCopiedEmbed)}
              className="text-xs font-semibold text-brand hover:underline"
            >
              {copiedEmbed ? 'Copied!' : 'Copy Embed Code'}
            </button>
          </div>
          <pre className="p-3 rounded-md bg-surface border border-border text-[11px] text-muted overflow-x-auto">
            {embedCode}
          </pre>
        </div>
      </div>
    </div>
  );
}
