import { useEffect, useMemo, useState } from 'react';
import { X, Copy, Check, Share2, Code2, Download, ChevronDown, Image as ImageIcon } from 'lucide-react';
import ModalPortal from './ModalPortal';
import {
  drawBrandLogo,
  drawRoundedRect,
  loadPublicSaysLogo,
  wrapText,
} from '../utils/brandCanvas';
import { getPollOptionColor } from '../utils/pollColors';
import { isPollClosed, isPredictionPoll } from '../utils/pollPresentation';

function loadImageForCanvas(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function generateResultCardPng(poll, shareUrl, selectedImageUrl = '') {
  const [logoImg, bannerImg] = await Promise.all([
    loadPublicSaysLogo(),
    selectedImageUrl ? loadImageForCanvas(selectedImageUrl) : Promise.resolve(null),
  ]);
  const hasBanner = Boolean(bannerImg);
  const cardW = 1200;
  const outerX = 44;
  const outerY = hasBanner ? 28 : 38;
  const outerW = cardW - 88;
  const heroW = outerW - 56; // 1056
  // Match the frame height to the image's natural aspect ratio, capped compactly (300–420px)
  // so shared cards stay sleek and landscape-friendly while blurred backdrop handles taller images.
  const naturalHeroH =
    hasBanner && bannerImg.width > 0 && bannerImg.height > 0
      ? Math.round((heroW * bannerImg.height) / bannerImg.width)
      : 0;
  const heroH = hasBanner ? Math.min(420, Math.max(300, naturalHeroH)) : 0;
  const cardH = hasBanner ? heroH + 490 : 630;
  const canvas = document.createElement('canvas');
  canvas.width = cardW;
  canvas.height = cardH;
  const ctx = canvas.getContext('2d');

  // Soft branded gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, cardW, cardH);
  bgGrad.addColorStop(0, '#FFF0F5');
  bgGrad.addColorStop(0.55, '#F7F8FC');
  bgGrad.addColorStop(1, '#FFF5F5');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, cardW, cardH);

  // Subtle decorative ambient glows
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#FF2F75';
  ctx.beginPath();
  ctx.arc(cardW - 80, 90, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FD4040';
  ctx.beginPath();
  ctx.arc(80, cardH - 70, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const outerH = hasBanner ? cardH - 56 : cardH - 76;

  // Elevated white card with soft drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 26, 77, 0.12)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, outerX, outerY, outerW, outerH, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, outerX, outerY, outerW, outerH, 28);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E4E8F2';
  ctx.stroke();

  // Top brand accent ribbon (clipped to card corners)
  ctx.save();
  drawRoundedRect(ctx, outerX, outerY, outerW, outerH, 28);
  ctx.clip();
  const barGrad = ctx.createLinearGradient(outerX, outerY, outerX + outerW, outerY);
  barGrad.addColorStop(0, '#FF2F75');
  barGrad.addColorStop(0.5, '#FD4040');
  barGrad.addColorStop(1, '#FF5A00');
  ctx.fillStyle = barGrad;
  ctx.fillRect(outerX, outerY, outerW, 10);
  ctx.restore();

  const isPrediction = isPredictionPoll(poll);
  const closed = isPollClosed(poll);
  const resultsPublic = closed && poll.resultsVisible !== false;
  const showResults = resultsPublic && !poll.chartsHidden;
  const revealedCorrectId =
    resultsPublic &&
    poll.isAnswerRevealed &&
    poll.correctAnswerConfig?.correctOptionId
      ? String(poll.correctAnswerConfig.correctOptionId)
      : null;

  const metaText = isPrediction
    ? closed
      ? 'Prediction Poll · Closed'
      : 'Prediction Poll'
    : closed
      ? resultsPublic
        ? 'Closed Poll · Results'
        : 'Closed Poll'
      : 'Live Community Poll';

  if (hasBanner) {
    // Top featured image area sized compactly (300–420px) with blurred backdrop for non-matching ratios
    const heroX = outerX + 28;
    const heroY = outerY + 22;

    ctx.save();
    drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 22);
    ctx.clip();

    // Ambient blurred backdrop using the same image so any aspect ratio looks rich
    const coverScale = Math.max(heroW / bannerImg.width, heroH / bannerImg.height);
    const covW = bannerImg.width * coverScale;
    const covH = bannerImg.height * coverScale;
    ctx.save();
    ctx.filter = 'blur(22px) brightness(0.85)';
    ctx.drawImage(bannerImg, heroX + (heroW - covW) / 2, heroY + (heroH - covH) / 2, covW, covH);
    ctx.restore();

    // Soft dark scrim for contrast
    ctx.fillStyle = 'rgba(0, 26, 77, 0.14)';
    ctx.fillRect(heroX, heroY, heroW, heroH);

    // Crisp uncropped full image centered inside the hero frame
    const containScale = Math.min(heroW / bannerImg.width, heroH / bannerImg.height);
    const drawW = bannerImg.width * containScale;
    const drawH = bannerImg.height * containScale;
    const dx = heroX + (heroW - drawW) / 2;
    const dy = heroY + (heroH - drawH) / 2;
    ctx.drawImage(bannerImg, dx, dy, drawW, drawH);

    ctx.restore();

    drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 22);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E4E8F2';
    ctx.stroke();

    // Header row below hero image
    const headerY = heroY + heroH + 16;
    drawBrandLogo(ctx, logoImg, outerX + 40, headerY, 36);

    ctx.font = '600 16px "DM Sans", sans-serif';
    const metaTextWidth = ctx.measureText(metaText).width;
    const pillW = metaTextWidth + 32;
    const pillX = outerX + outerW - 40 - pillW;
    drawRoundedRect(ctx, pillX, headerY + 1, pillW, 34, 17);
    ctx.fillStyle = isPrediction ? '#EEF2FF' : closed ? '#F1F5F9' : '#FFF0F5';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isPrediction ? '#C7D2FE' : closed ? '#CBD5E1' : '#FFC2D8';
    ctx.stroke();
    ctx.fillStyle = isPrediction ? '#001A4D' : closed ? '#334770' : '#D91B5C';
    ctx.fillText(metaText, pillX + 16, headerY + 23);

    // Poll Question
    const contentX = outerX + 40;
    const contentW = outerW - 80;
    ctx.fillStyle = '#001A4D';
    ctx.font = 'bold 30px "Outfit", "DM Sans", sans-serif';
    const qLines = wrapText(ctx, poll.question, contentW).slice(0, 2);
    let y = headerY + 66;
    for (const line of qLines) {
      ctx.fillText(line, contentX, y);
      y += 36;
    }

    // Options
    const options = (poll.options || []).slice(0, 4);
    const startY = y + 4;
    const footerY = outerY + outerH - 56;
    const availableH = footerY - 12 - startY;
    const rowGap = 8;
    const rowH = Math.min(
      52,
      Math.floor((availableH - rowGap * Math.max(0, options.length - 1)) / Math.max(1, options.length))
    );
    const totalVotes = Number(poll.totalVotes || 0);

    options.forEach((opt, idx) => {
      const rowY = startY + idx * (rowH + rowGap);
      const isCorrect = Boolean(revealedCorrectId && String(opt._id) === revealedCorrectId);
      const barColor = getPollOptionColor(idx, { isCorrect });
      const pct =
        typeof opt.percentage === 'number'
          ? opt.percentage
          : totalVotes > 0
            ? Math.round(((opt.votes || 0) / totalVotes) * 100)
            : 0;

      drawRoundedRect(ctx, contentX, rowY, contentW, rowH, 14);
      ctx.fillStyle = isCorrect && resultsPublic ? '#ECFDF5' : '#F7F8FC';
      ctx.fill();

      if (showResults && pct > 0) {
        ctx.save();
        drawRoundedRect(ctx, contentX, rowY, contentW, rowH, 14);
        ctx.clip();
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = barColor;
        ctx.fillRect(contentX, rowY, Math.max(24, Math.round((contentW * pct) / 100)), rowH);
        ctx.restore();
      }

      drawRoundedRect(ctx, contentX, rowY, contentW, rowH, 14);
      ctx.lineWidth = isCorrect && resultsPublic ? 2 : 1.5;
      ctx.strokeStyle = isCorrect && resultsPublic ? '#10B981' : '#E4E8F2';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(contentX + 24, rowY + rowH / 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = barColor;
      ctx.fill();

      ctx.fillStyle = '#001A4D';
      ctx.font = '600 19px "DM Sans", sans-serif';
      const maxChars = showResults || (resultsPublic && isCorrect) ? 44 : 58;
      const labelText = String(opt.text || '').slice(0, maxChars);
      ctx.fillText(labelText, contentX + 42, rowY + rowH / 2 + 6);

      if (resultsPublic && isCorrect) {
        const badgeX = showResults ? contentX + contentW - 224 : contentX + contentW - 154;
        const badgeY = rowY + rowH / 2 - 14;
        drawRoundedRect(ctx, badgeX, badgeY, 138, 28, 14);
        ctx.fillStyle = '#10B981';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px "DM Sans", sans-serif';
        ctx.fillText('✓ Correct Answer', badgeX + 14, rowY + rowH / 2 + 5);
      }

      if (showResults) {
        const pctText = `${pct}%`;
        ctx.font = '700 19px "DM Sans", sans-serif';
        ctx.fillStyle = '#001A4D';
        const pctW = ctx.measureText(pctText).width;
        ctx.fillText(pctText, contentX + contentW - 20 - pctW, rowY + rowH / 2 + 6);
      }
    });

    // Footer divider & CTA
    ctx.strokeStyle = '#E4E8F2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(contentX, footerY);
    ctx.lineTo(contentX + contentW, footerY);
    ctx.stroke();

    const cleanUrl = String(shareUrl || '').replace(/^https?:\/\//, '');
    const maxUrlText = cleanUrl.length > 58 ? `${cleanUrl.slice(0, 55)}…` : cleanUrl;

    ctx.fillStyle = '#5C6D91';
    ctx.font = '500 16px "DM Sans", sans-serif';
    const footerPrefix = resultsPublic
      ? 'Final results'
      : closed
        ? 'Poll closed'
        : 'Vote & join the discussion';
    ctx.fillText(`${footerPrefix} · ${maxUrlText}`, contentX, footerY + 36);

    const ctaLabel = resultsPublic
      ? 'View Results →'
      : closed
        ? 'View Poll →'
        : 'Cast Your Vote →';
    ctx.font = '700 16px "DM Sans", sans-serif';
    const ctaW = ctx.measureText(ctaLabel).width + 32;
    const ctaX = contentX + contentW - ctaW;
    drawRoundedRect(ctx, ctaX, footerY + 13, ctaW, 34, 17);
    const ctaGrad = ctx.createLinearGradient(ctaX, footerY + 13, ctaX + ctaW, footerY + 13);
    ctaGrad.addColorStop(0, '#FF2F75');
    ctaGrad.addColorStop(1, '#FD4040');
    ctx.fillStyle = ctaGrad;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(ctaLabel, ctaX + 16, footerY + 35);

    return canvas.toDataURL('image/png');
  }

  // Poll-only card layout (1200x630)
  const contentX = 84;
  const contentW = 1032;
  drawBrandLogo(ctx, logoImg, contentX, 72, 42);

  ctx.font = '600 16px "DM Sans", sans-serif';
  const metaTextWidth = ctx.measureText(metaText).width;
  const pillW = metaTextWidth + 32;
  const pillX = 1116 - pillW;
  drawRoundedRect(ctx, pillX, 74, pillW, 36, 18);
  ctx.fillStyle = isPrediction ? '#EEF2FF' : closed ? '#F1F5F9' : '#FFF0F5';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isPrediction ? '#C7D2FE' : closed ? '#CBD5E1' : '#FFC2D8';
  ctx.stroke();

  ctx.fillStyle = isPrediction ? '#001A4D' : closed ? '#334770' : '#D91B5C';
  ctx.fillText(metaText, pillX + 16, 97);

  ctx.fillStyle = '#001A4D';
  ctx.font = 'bold 34px "Outfit", "DM Sans", sans-serif';
  const qLines = wrapText(ctx, poll.question, contentW - 8).slice(0, 2);
  let y = 158;
  for (const line of qLines) {
    ctx.fillText(line, contentX, y);
    y += 42;
  }

  const options = (poll.options || []).slice(0, 4);
  const startY = y + 14;
  const availableH = 516 - startY;
  const rowGap = 10;
  const rowH = Math.min(
    64,
    Math.floor((availableH - rowGap * Math.max(0, options.length - 1)) / Math.max(1, options.length))
  );
  const totalVotes = Number(poll.totalVotes || 0);

  options.forEach((opt, idx) => {
    const rowY = startY + idx * (rowH + rowGap);
    const isCorrect = Boolean(revealedCorrectId && String(opt._id) === revealedCorrectId);
    const barColor = getPollOptionColor(idx, { isCorrect });
    const pct =
      typeof opt.percentage === 'number'
        ? opt.percentage
        : totalVotes > 0
          ? Math.round(((opt.votes || 0) / totalVotes) * 100)
          : 0;

    drawRoundedRect(ctx, contentX, rowY, contentW, rowH, 14);
    ctx.fillStyle = isCorrect && resultsPublic ? '#ECFDF5' : '#F7F8FC';
    ctx.fill();

    if (showResults && pct > 0) {
      ctx.save();
      drawRoundedRect(ctx, contentX, rowY, contentW, rowH, 14);
      ctx.clip();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = barColor;
      ctx.fillRect(contentX, rowY, Math.max(24, Math.round((contentW * pct) / 100)), rowH);
      ctx.restore();
    }

    drawRoundedRect(ctx, contentX, rowY, contentW, rowH, 14);
    ctx.lineWidth = isCorrect && resultsPublic ? 2 : 1.5;
    ctx.strokeStyle = isCorrect && resultsPublic ? '#10B981' : '#E4E8F2';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(contentX + 22, rowY + rowH / 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = barColor;
    ctx.fill();

    ctx.fillStyle = '#001A4D';
    ctx.font = '600 20px "DM Sans", sans-serif';
    const maxChars = showResults || (resultsPublic && isCorrect) ? 40 : 54;
    const labelText = String(opt.text || '').slice(0, maxChars);
    ctx.fillText(labelText, contentX + 40, rowY + rowH / 2 + 6);

    if (resultsPublic && isCorrect) {
      const badgeX = showResults ? 1116 - 216 : 1116 - 154;
      const badgeY = rowY + rowH / 2 - 14;
      drawRoundedRect(ctx, badgeX, badgeY, 138, 28, 14);
      ctx.fillStyle = '#10B981';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 13px "DM Sans", sans-serif';
      ctx.fillText('✓ Correct Answer', badgeX + 14, rowY + rowH / 2 + 5);
    }

    if (showResults) {
      const pctText = `${pct}%`;
      ctx.font = '700 19px "DM Sans", sans-serif';
      ctx.fillStyle = '#001A4D';
      const pctW = ctx.measureText(pctText).width;
      ctx.fillText(pctText, 1116 - 20 - pctW, rowY + rowH / 2 + 6);
    }
  });

  ctx.strokeStyle = '#E4E8F2';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(contentX, 526);
  ctx.lineTo(1116, 526);
  ctx.stroke();

  const cleanUrl = String(shareUrl || '').replace(/^https?:\/\//, '');
  const maxUrlText = cleanUrl.length > 58 ? `${cleanUrl.slice(0, 55)}…` : cleanUrl;

  ctx.fillStyle = '#5C6D91';
  ctx.font = '500 16px "DM Sans", sans-serif';
  const footerPrefix = resultsPublic
    ? 'Final results'
    : closed
      ? 'Poll closed'
      : 'Vote now';
  ctx.fillText(`${footerPrefix} · ${maxUrlText}`, contentX, 561);

  const ctaLabel = resultsPublic
    ? 'View Results →'
    : closed
      ? 'View Poll →'
      : 'Cast Your Vote →';
  ctx.font = '700 15px "DM Sans", sans-serif';
  const ctaW = ctx.measureText(ctaLabel).width + 30;
  const ctaX = 1116 - ctaW;
  drawRoundedRect(ctx, ctaX, 539, ctaW, 34, 17);
  const ctaGrad = ctx.createLinearGradient(ctaX, 539, ctaX + ctaW, 539);
  ctaGrad.addColorStop(0, '#FF2F75');
  ctaGrad.addColorStop(1, '#FD4040');
  ctx.fillStyle = ctaGrad;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(ctaLabel, ctaX + 15, 561);

  return canvas.toDataURL('image/png');
}

export default function ShareEmbedModal({
  open,
  onClose,
  poll,
  articleUrl,
  articleTitle = '',
  bannerImage = '',
  availableImages = [],
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);
  const [cardImageUrl, setCardImageUrl] = useState('');
  const [sharingBundle, setSharingBundle] = useState(false);
  const [shareHint, setShareHint] = useState('');

  const imageChoices = useMemo(() => {
    const seen = new Set();
    const list = [];
    const candidates = [
      ...(bannerImage ? [{ label: 'Featured Image', url: bannerImage }] : []),
      ...(Array.isArray(availableImages) ? availableImages : []),
    ];
    for (const item of candidates) {
      const cleanUrl = String(item?.url || '').trim();
      if (!cleanUrl || seen.has(cleanUrl)) continue;
      seen.add(cleanUrl);
      list.push({ label: item.label || 'Image', url: cleanUrl });
    }
    return list;
  }, [bannerImage, availableImages]);

  const [selectedShareImage, setSelectedShareImage] = useState('');

  const shareUrl = articleUrl || window.location.href;

  useEffect(() => {
    if (!open) {
      setShowEmbed(false);
    } else {
      setSelectedShareImage(imageChoices[0]?.url || '');
    }
  }, [open, imageChoices]);

  useEffect(() => {
    let active = true;
    if (open && poll) {
      generateResultCardPng(poll, shareUrl, selectedShareImage)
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
  }, [open, poll, shareUrl, selectedShareImage]);

  if (!open || (!poll && !articleTitle)) return null;

  const embedUrl = poll ? `${window.location.origin}/embed/poll/${poll._id}` : '';
  const embedCode = poll
    ? `<iframe src="${embedUrl}" width="100%" height="380" style="border:1px solid #E5E7EB;border-radius:14px;" title="${poll.question}"></iframe>\n<p style="font-size:12px;">Powered by <a href="${window.location.origin}" target="_blank" rel="noopener">Public Says</a></p>`
    : '';

  const headline = poll?.question || articleTitle;
  const articleSlugMatch = String(shareUrl).match(/\/article\/([^/?#]+)/i);
  const articleSlug = articleSlugMatch ? decodeURIComponent(articleSlugMatch[1]) : '';
  const socialShareUrl = articleSlug
    ? `${window.location.origin}/api/share/article/${encodeURIComponent(articleSlug)}`
    : poll?._id
      ? `${window.location.origin}/api/share/poll/${poll._id}`
      : shareUrl;

  const isClosed = isPollClosed(poll);
  const canSharePublicResults = Boolean(poll && isClosed && poll.resultsVisible !== false);
  let closedShareSummary = '';
  if (canSharePublicResults) {
    const parts = [];
    if (!poll.chartsHidden && Array.isArray(poll.options)) {
      const totalV = Number(poll.totalVotes || 0);
      const breakdown = poll.options
        .slice(0, 4)
        .map((opt) => {
          const pct =
            typeof opt.percentage === 'number'
              ? opt.percentage
              : totalV > 0
                ? Math.round(((opt.votes || 0) / totalV) * 100)
                : 0;
          return `${opt.text} (${pct}%)`;
        })
        .join(', ');
      if (breakdown) parts.push(`Results: ${breakdown}`);
    }
    if (poll.isAnswerRevealed && poll.correctAnswerConfig?.correctOptionId && Array.isArray(poll.options)) {
      const correctOpt = poll.options.find(
        (o) => String(o._id) === String(poll.correctAnswerConfig.correctOptionId)
      );
      if (correctOpt?.text) parts.push(`Correct Answer: ${correctOpt.text}`);
    }
    closedShareSummary = parts.join(' | ');
  }

  const shareTextPrefix = poll
    ? canSharePublicResults
      ? `${headline} — Poll Closed${closedShareSummary ? ` | ${closedShareSummary}` : ''} · View on Public Says:`
      : isClosed
        ? `${headline} — Poll Closed · View on Public Says:`
        : `${headline} — Vote now on Public Says:`
    : `${headline} — Read on Public Says:`;

  const shareMessage = `${shareTextPrefix} ${socialShareUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareTextPrefix
  )}&url=${encodeURIComponent(socialShareUrl)}`;

  const copyText = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleShareImageAndLink = async () => {
    setShareHint('');
    setSharingBundle(true);
    try {
      let file = null;
      if (cardImageUrl) {
        const res = await fetch(cardImageUrl);
        const blob = await res.blob();
        file = new File([blob], `public-says-poll-${poll?._id || 'card'}.png`, {
          type: 'image/png',
        });
      }

      if (navigator.share) {
        if (file && navigator.canShare?.({ files: [file] })) {
          // Copy caption without awaiting so user gesture is preserved on iOS/Android;
          // apps like LinkedIn ignore prefilled text when an image file is attached.
          navigator.clipboard?.writeText(shareMessage).catch(() => {});
          // Pass only files + text (which already includes the link) so apps send 1 combined message instead of splitting URL into a 2nd message
          await navigator.share({
            files: [file],
            title: headline,
            text: shareMessage,
          });
          setShareHint('Caption & link copied too — paste if an app (like LinkedIn) omits text.');
          return;
        }
        navigator.clipboard?.writeText(shareMessage).catch(() => {});
        await navigator.share({
          title: headline,
          text: shareMessage,
        });
        return;
      }

      // Desktop fallback: copy message + link and trigger PNG download so user can attach immediately
      await navigator.clipboard?.writeText(shareMessage).catch(() => {});
      if (cardImageUrl) {
        const a = document.createElement('a');
        a.href = cardImageUrl;
        a.download = `public-says-poll-${poll?._id || 'card'}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      setShareHint('Message & link copied + PNG downloaded — ready to paste & attach.');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setShareHint('Could not open system share sheet; use WhatsApp, X, or Download PNG below.');
      }
    } finally {
      setSharingBundle(false);
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-border rounded-lg max-w-xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
            <Share2 className="w-5 h-5 text-brand" />
            {poll ? 'Share Poll Card' : 'Share Article'}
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
              alt="Shareable poll card"
              className="w-full h-auto block"
            />
          </div>
        )}

        {/* Choose Share Card Image */}
        {poll && imageChoices.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-brand" />
              Choose Share Card Image
            </p>
            <div className="flex flex-wrap gap-2">
              {imageChoices.map((img) => {
                const isSelected = selectedShareImage === img.url;
                return (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setSelectedShareImage(img.url)}
                    className={`flex items-center gap-2 p-1.5 pr-3 rounded-lg border text-xs font-semibold transition-all ${
                      isSelected
                        ? 'border-brand bg-brand-wash text-brand-dark ring-1 ring-brand/30'
                        : 'border-border bg-surface text-muted hover:text-ink hover:border-brand/50'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.label}
                      className="w-8 h-8 rounded object-cover border border-border shrink-0"
                    />
                    <span>{img.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedShareImage('')}
                className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${
                  selectedShareImage === ''
                    ? 'border-brand bg-brand-wash text-brand-dark ring-1 ring-brand/30'
                    : 'border-border bg-surface text-muted hover:text-ink hover:border-brand/50'
                }`}
              >
                Poll Only (No Image)
              </button>
            </div>
          </div>
        )}

        {/* Share Actions Row (Share first, WhatsApp, X logo-only, Copy Link) */}
        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_1fr_auto_1fr] gap-2">
            <button
              type="button"
              disabled={sharingBundle}
              onClick={handleShareImageAndLink}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>{sharingBundle ? 'Sharing…' : 'Share'}</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-surface border border-border text-ink text-xs font-semibold hover:border-brand hover:text-brand transition-colors"
            >
              <svg
                className="w-3.5 h-3.5 text-[#16A34A] shrink-0"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12.03 2a9.97 9.97 0 0 0-8.48 15.22L2 22l4.94-1.5A10 10 0 1 0 12.03 2zm5.82 14.12c-.25.7-1.45 1.33-2 1.41-.51.07-1.15.1-1.85-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.38.79-.38h.57c.18 0 .43-.07.67.51.25.6.84 2.07.92 2.22.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.61.18.3.78 1.29 1.67 2.09 1.15 1.02 2.12 1.34 2.42 1.49.3.15.48.12.66-.07.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.08.13.08.73-.17 1.43z" />
              </svg>
              <span>WhatsApp</span>
            </a>
            <a
              href={xUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on X"
              title="Share on X"
              className="inline-flex items-center justify-center py-2.5 px-3.5 rounded-md bg-surface border border-border text-ink hover:border-brand hover:text-brand transition-colors"
            >
              <svg
                className="w-3.5 h-3.5 text-ink shrink-0"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <button
              type="button"
              onClick={() => copyText(socialShareUrl, setCopiedLink)}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-brand-wash border border-brand-border text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white hover:border-brand transition-colors"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copied' : 'Copy Link'}
            </button>
          </div>
          {shareHint && (
            <p className="text-[11px] text-brand-dark bg-brand-wash border border-brand-border rounded-md px-3 py-1.5">
              {shareHint}
            </p>
          )}
        </div>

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
