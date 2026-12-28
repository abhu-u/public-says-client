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

function loadHtmlImage(src, { crossOrigin = true } = {}) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (crossOrigin) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function isSameOriginUrl(src) {
  try {
    const resolved = new URL(src, window.location.origin);
    return resolved.origin === window.location.origin;
  } catch {
    return true;
  }
}

async function loadImageViaFetchBlob(src) {
  try {
    const res = await fetch(src, { mode: 'cors', cache: 'reload' });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob || !blob.type.startsWith('image/')) return null;
    const objUrl = URL.createObjectURL(blob);
    try {
      return await loadHtmlImage(objUrl, { crossOrigin: false });
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  } catch {
    return null;
  }
}

async function loadImageForCanvas(src) {
  if (!src) return null;

  // Same-origin images load directly with zero proxy overhead
  if (isSameOriginUrl(src)) {
    return loadHtmlImage(src, { crossOrigin: true });
  }

  // For cross-origin URLs (e.g. S3/CDN), use a fresh CORS fetch first to avoid
  // Chrome's cached opaque/non-CORS response trap when the page already rendered <img>.
  const direct = await loadImageViaFetchBlob(src);
  if (direct) return direct;

  // Fallback through same-origin proxy when the image host lacks CORS headers
  const proxyUrl = `/api/og/image?url=${encodeURIComponent(src)}`;
  return loadHtmlImage(proxyUrl, { crossOrigin: true });
}

function fitWrappedLines(ctx, text, maxWidth, maxLines = 2) {
  const lines = wrapText(ctx, String(text || ''), maxWidth);
  if (lines.length <= maxLines) return lines;
  const trimmed = lines.slice(0, maxLines);
  let last = trimmed[maxLines - 1] || '';
  while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
    last = last.slice(0, -1).trimEnd();
  }
  trimmed[maxLines - 1] = `${last}…`;
  return trimmed;
}

function drawBlurredCoverImage(ctx, img, x, y, w, h) {
  const coverScale = Math.max(w / img.width, h / img.height);
  const covW = img.width * coverScale;
  const covH = img.height * coverScale;
  const sx = x + (w - covW) / 2;
  const sy = y + (h - covH) / 2;

  // Downscale to a tiny offscreen canvas first so the blur works identically in Safari/iOS/older browsers
  // where CanvasRenderingContext2D.filter is unsupported and silently ignored.
  try {
    const tiny = document.createElement('canvas');
    const tinyW = 48;
    const tinyH = Math.max(18, Math.round((tinyW * h) / w));
    tiny.width = tinyW;
    tiny.height = tinyH;
    const tCtx = tiny.getContext('2d');
    if (tCtx) {
      tCtx.imageSmoothingEnabled = true;
      tCtx.imageSmoothingQuality = 'high';
      tCtx.drawImage(
        img,
        ((w - covW) / 2) * (tinyW / w),
        ((h - covH) / 2) * (tinyH / h),
        covW * (tinyW / w),
        covH * (tinyH / h)
      );
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(tiny, x - 16, y - 16, w + 32, h + 32);
      ctx.restore();
      return;
    }
  } catch {
    // Fallback below if offscreen draw fails
  }

  ctx.save();
  ctx.filter = 'blur(20px) brightness(0.85)';
  ctx.drawImage(img, sx, sy, covW, covH);
  ctx.restore();
}

async function generateResultCardPng(poll, shareUrl, selectedImageUrl = '') {
  const [logoImg, bannerImg] = await Promise.all([
    loadPublicSaysLogo(),
    selectedImageUrl ? loadImageForCanvas(selectedImageUrl) : Promise.resolve(null),
  ]);
  const hasBanner = Boolean(bannerImg);
  const cardW = 1200;
  const cardH = 630;
  const outerX = 36;
  const outerY = 28;
  const outerW = cardW - 72; // 1128
  const outerH = cardH - 56; // 574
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
    // Compact 1200x630 side-by-side layout:
    // Left: Exact 16:10 featured image box (544x340) so preferred 16:10 images fill edge-to-edge with zero side bars.
    // Right: Poll question + options.
    const padX = 32;
    const headerY = outerY + 26;
    drawBrandLogo(ctx, logoImg, outerX + padX, headerY, 34);

    ctx.font = '600 15px "DM Sans", sans-serif';
    const metaTextWidth = ctx.measureText(metaText).width;
    const pillW = metaTextWidth + 28;
    const pillX = outerX + outerW - padX - pillW;
    drawRoundedRect(ctx, pillX, headerY + 1, pillW, 32, 16);
    ctx.fillStyle = isPrediction ? '#EEF2FF' : closed ? '#F1F5F9' : '#FFF0F5';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isPrediction ? '#C7D2FE' : closed ? '#CBD5E1' : '#FFC2D8';
    ctx.stroke();
    ctx.fillStyle = isPrediction ? '#001A4D' : closed ? '#334770' : '#D91B5C';
    ctx.fillText(metaText, pillX + 14, headerY + 22);

    const bodyTop = headerY + 52;
    const footerY = outerY + outerH - 58;
    const bodyH = footerY - bodyTop - 16;

    // Left 16:10 featured image frame
    const imgW = 544;
    const imgH = 340; // exact 16:10
    const imgX = outerX + padX;
    const imgY = bodyTop + Math.max(0, Math.round((bodyH - imgH) / 2));

    ctx.save();
    drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 18);
    ctx.clip();

    const frameRatio = imgW / imgH;
    const natRatio = bannerImg.width > 0 && bannerImg.height > 0 ? bannerImg.width / bannerImg.height : frameRatio;
    const isCloseRatio = Math.abs(natRatio / frameRatio - 1) <= 0.14;

    if (isCloseRatio) {
      // Fill edge-to-edge cleanly when image matches (or is close to) the preferred 16:10 ratio
      const coverScale = Math.max(imgW / bannerImg.width, imgH / bannerImg.height);
      const drawW = bannerImg.width * coverScale;
      const drawH = bannerImg.height * coverScale;
      ctx.drawImage(bannerImg, imgX + (imgW - drawW) / 2, imgY + (imgH - drawH) / 2, drawW, drawH);
    } else {
      // Cross-browser blurred backdrop + crisp uncropped image for portrait/ultrawide ratios
      drawBlurredCoverImage(ctx, bannerImg, imgX, imgY, imgW, imgH);
      ctx.fillStyle = 'rgba(0, 26, 77, 0.16)';
      ctx.fillRect(imgX, imgY, imgW, imgH);

      const containScale = Math.min(imgW / bannerImg.width, imgH / bannerImg.height);
      const drawW = bannerImg.width * containScale;
      const drawH = bannerImg.height * containScale;
      ctx.drawImage(bannerImg, imgX + (imgW - drawW) / 2, imgY + (imgH - drawH) / 2, drawW, drawH);
    }
    ctx.restore();

    drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 18);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E4E8F2';
    ctx.stroke();

    // Right column: Poll Question + Options (pixel-measured wrapping, zero hard slicing)
    const rightX = imgX + imgW + 28;
    const rightW = outerX + outerW - padX - rightX;

    ctx.fillStyle = '#001A4D';
    let qFontSize = 23;
    let qLineHeight = 28;
    ctx.font = `bold ${qFontSize}px "Outfit", "DM Sans", sans-serif`;
    let qLines = wrapText(ctx, poll.question, rightW);
    if (qLines.length > 3) {
      qFontSize = 20;
      qLineHeight = 25;
      ctx.font = `bold ${qFontSize}px "Outfit", "DM Sans", sans-serif`;
      qLines = fitWrappedLines(ctx, poll.question, rightW, 4);
    }

    const options = (poll.options || []).slice(0, 4);
    const totalVotes = Number(poll.totalVotes || 0);
    const rowGap = 8;
    const qBlockH = qLines.length * qLineHeight;
    const qToOptGap = 14;
    const maxOptAreaH = Math.max(120, bodyH - qBlockH - qToOptGap - 4);

    // Pre-wrap each option based on exact available pixel width (accounting for dot + badges/pct)
    const optFontSize = options.length >= 4 && qLines.length >= 3 ? 14 : 15;
    const optLineH = optFontSize + 4;
    const preparedOpts = options.map((opt, idx) => {
      const isCorrect = Boolean(revealedCorrectId && String(opt._id) === revealedCorrectId);
      const barColor = getPollOptionColor(idx, { isCorrect });
      const pct =
        typeof opt.percentage === 'number'
          ? opt.percentage
          : totalVotes > 0
            ? Math.round(((opt.votes || 0) / totalVotes) * 100)
            : 0;
      const rightReserve =
        (showResults ? 52 : 0) + (resultsPublic && isCorrect ? 90 : 0) + 16;
      const textX = rightX + 30;
      const maxTextW = Math.max(120, rightX + rightW - rightReserve - textX);
      ctx.font = `600 ${optFontSize}px "DM Sans", sans-serif`;
      const lines = fitWrappedLines(ctx, opt.text, maxTextW, 2);
      const desiredH = lines.length > 1 ? Math.max(52, optLineH * 2 + 16) : 44;
      return { opt, isCorrect, barColor, pct, textX, lines, desiredH };
    });

    const totalDesiredOptH =
      preparedOpts.reduce((s, o) => s + o.desiredH, 0) + rowGap * Math.max(0, options.length - 1);
    const heightScale = totalDesiredOptH > maxOptAreaH ? maxOptAreaH / totalDesiredOptH : 1;
    const scaledHeights = preparedOpts.map((o) => Math.max(36, Math.floor(o.desiredH * heightScale)));
    const actualOptH =
      scaledHeights.reduce((s, h) => s + h, 0) + rowGap * Math.max(0, options.length - 1);
    const contentTotalH = qBlockH + qToOptGap + actualOptH;

    let y = bodyTop + Math.max(6, Math.round((bodyH - Math.min(bodyH, contentTotalH)) / 2)) + qFontSize - 2;
    ctx.fillStyle = '#001A4D';
    ctx.font = `bold ${qFontSize}px "Outfit", "DM Sans", sans-serif`;
    for (const line of qLines) {
      ctx.fillText(line, rightX, y);
      y += qLineHeight;
    }

    let rowY = y - qLineHeight + qToOptGap + 8;
    preparedOpts.forEach((item, idx) => {
      const rowH = scaledHeights[idx];
      const { isCorrect, barColor, pct, textX, lines } = item;

      drawRoundedRect(ctx, rightX, rowY, rightW, rowH, 12);
      ctx.fillStyle = isCorrect && resultsPublic ? '#ECFDF5' : '#F7F8FC';
      ctx.fill();

      if (showResults && pct > 0) {
        ctx.save();
        drawRoundedRect(ctx, rightX, rowY, rightW, rowH, 12);
        ctx.clip();
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = barColor;
        ctx.fillRect(rightX, rowY, Math.max(20, Math.round((rightW * pct) / 100)), rowH);
        ctx.restore();
      }

      drawRoundedRect(ctx, rightX, rowY, rightW, rowH, 12);
      ctx.lineWidth = isCorrect && resultsPublic ? 2 : 1.5;
      ctx.strokeStyle = isCorrect && resultsPublic ? '#10B981' : '#E4E8F2';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rightX + 16, rowY + rowH / 2, 5, 0, Math.PI * 2);
      ctx.fillStyle = barColor;
      ctx.fill();

      ctx.fillStyle = '#001A4D';
      ctx.font = `600 ${optFontSize}px "DM Sans", sans-serif`;
      const textBlockH = lines.length * optLineH;
      let ly = rowY + (rowH - textBlockH) / 2 + optFontSize - 1;
      for (const line of lines) {
        ctx.fillText(line, textX, ly);
        ly += optLineH;
      }

      if (resultsPublic && isCorrect) {
        const badgeX = showResults ? rightX + rightW - 146 : rightX + rightW - 92;
        const badgeY = rowY + rowH / 2 - 11;
        drawRoundedRect(ctx, badgeX, badgeY, 80, 22, 11);
        ctx.fillStyle = '#10B981';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11px "DM Sans", sans-serif';
        ctx.fillText('✓ Correct', badgeX + 11, rowY + rowH / 2 + 4);
      }

      if (showResults) {
        const pctText = `${pct}%`;
        ctx.font = '700 15px "DM Sans", sans-serif';
        ctx.fillStyle = '#001A4D';
        const pctW = ctx.measureText(pctText).width;
        ctx.fillText(pctText, rightX + rightW - 14 - pctW, rowY + rowH / 2 + 5);
      }

      rowY += rowH + rowGap;
    });

    // Footer divider & CTA (full width)
    const contentX = outerX + padX;
    const contentW = outerW - padX * 2;
    ctx.strokeStyle = '#E4E8F2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(contentX, footerY);
    ctx.lineTo(contentX + contentW, footerY);
    ctx.stroke();

    const cleanUrl = String(shareUrl || '').replace(/^https?:\/\//, '');
    const maxUrlText = cleanUrl.length > 62 ? `${cleanUrl.slice(0, 59)}…` : cleanUrl;

    ctx.fillStyle = '#5C6D91';
    ctx.font = '500 15px "DM Sans", sans-serif';
    const footerPrefix = resultsPublic
      ? 'Final results'
      : closed
        ? 'Poll closed'
        : 'Vote & join the discussion';
    ctx.fillText(`${footerPrefix} · ${maxUrlText}`, contentX, footerY + 34);

    const ctaLabel = resultsPublic
      ? 'View Results →'
      : closed
        ? 'View Poll →'
        : 'Cast Your Vote →';
    ctx.font = '700 15px "DM Sans", sans-serif';
    const ctaW = ctx.measureText(ctaLabel).width + 30;
    const ctaX = contentX + contentW - ctaW;
    drawRoundedRect(ctx, ctaX, footerY + 12, ctaW, 32, 16);
    const ctaGrad = ctx.createLinearGradient(ctaX, footerY + 12, ctaX + ctaW, footerY + 12);
    ctaGrad.addColorStop(0, '#FF2F75');
    ctaGrad.addColorStop(1, '#FD4040');
    ctx.fillStyle = ctaGrad;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(ctaLabel, ctaX + 15, footerY + 33);

    return { dataUrl: canvas.toDataURL('image/png'), imageLoaded: true };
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
    ctx.font = '600 19px "DM Sans", sans-serif';
    const rightReserve = (showResults ? 68 : 0) + (resultsPublic && isCorrect ? 156 : 0) + 20;
    const optTextX = contentX + 40;
    const maxOptW = Math.max(200, 1116 - rightReserve - optTextX);
    const optLines = fitWrappedLines(ctx, opt.text, maxOptW, 2);
    const lineH = 22;
    let ly = rowY + (rowH - optLines.length * lineH) / 2 + 16;
    for (const line of optLines) {
      ctx.fillText(line, optTextX, ly);
      ly += lineH;
    }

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

  return { dataUrl: canvas.toDataURL('image/png'), imageLoaded: false };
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
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [sharingBundle, setSharingBundle] = useState(false);
  const [shareHint, setShareHint] = useState('');

  const imageChoices = useMemo(() => {
    const seen = new Set();
    const list = [];
    const candidates = [
      ...(Array.isArray(availableImages) ? availableImages : []),
      ...(bannerImage ? [{ label: 'Featured Image', url: bannerImage }] : []),
    ];
    for (const item of candidates) {
      const cleanUrl = String(item?.url || '').trim();
      if (!cleanUrl || seen.has(cleanUrl)) continue;
      seen.add(cleanUrl);
      list.push({ label: item.label || 'Image', url: cleanUrl });
    }
    return list;
  }, [bannerImage, availableImages]);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const safeImageIdx = selectedImageIdx < imageChoices.length ? selectedImageIdx : 0;
  const activeImageUrl = imageChoices[safeImageIdx]?.url || '';
  const hasAnyImage = imageChoices.length > 0;
  const [includeImage, setIncludeImage] = useState(true);
  const selectedShareImage = includeImage ? activeImageUrl : '';

  const shareUrl = articleUrl || window.location.href;

  useEffect(() => {
    if (!open) {
      setShowEmbed(false);
      setImageLoadFailed(false);
    } else {
      setSelectedImageIdx(0);
      setIncludeImage(hasAnyImage);
      setImageLoadFailed(false);
    }
  }, [open, hasAnyImage]);

  useEffect(() => {
    let active = true;
    if (open && poll) {
      generateResultCardPng(poll, shareUrl, selectedShareImage)
        .then((result) => {
          if (!active) return;
          setCardImageUrl(result.dataUrl);
          setImageLoadFailed(Boolean(selectedShareImage && !result.imageLoaded));
        })
        .catch(() => {
          if (!active) return;
          setCardImageUrl('');
          setImageLoadFailed(Boolean(selectedShareImage));
        });
    } else {
      setCardImageUrl('');
      setImageLoadFailed(false);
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

        {/* Simple With Image / Poll Only Toggle + Image Picker */}
        {poll && hasAnyImage && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-brand" />
                Card Format
              </span>
              <div className="inline-flex p-0.5 rounded-lg bg-surface border border-border">
                <button
                  type="button"
                  onClick={() => setIncludeImage(true)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    includeImage
                      ? 'bg-brand text-white shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  With Image
                </button>
                <button
                  type="button"
                  onClick={() => setIncludeImage(false)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    !includeImage
                      ? 'bg-brand text-white shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Poll Only
                </button>
              </div>
            </div>

            {includeImage && imageChoices.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                {imageChoices.map((img, idx) => {
                  const selected = idx === safeImageIdx;
                  return (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      className={`group flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-lg border text-xs font-medium shrink-0 transition-colors ${
                        selected
                          ? 'border-brand bg-brand-wash text-brand-dark'
                          : 'border-border bg-surface text-muted hover:border-brand/50 hover:text-ink'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={img.label}
                        className="w-10 h-7 rounded object-cover border border-border/60 shrink-0"
                      />
                      <span className="whitespace-nowrap">{img.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {includeImage && imageLoadFailed && (
              <p className="text-[11px] text-brand-dark bg-brand-wash border border-brand-border rounded-md px-3 py-1.5">
                Could not embed the selected image into the card preview; showing poll-only layout instead.
              </p>
            )}
          </div>
        )}

        {/* Share Actions Row (Share first, equal-width buttons) */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              disabled={sharingBundle}
              onClick={handleShareImageAndLink}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60 whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>{sharingBundle ? 'Sharing…' : 'Share'}</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-surface border border-border text-ink text-xs font-semibold hover:border-brand hover:text-brand transition-colors whitespace-nowrap"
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
              className="inline-flex items-center justify-center py-2.5 px-3 rounded-lg bg-surface border border-border text-ink hover:border-brand hover:text-brand transition-colors"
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
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-brand-wash border border-brand-border text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white hover:border-brand transition-colors whitespace-nowrap"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
              <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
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
