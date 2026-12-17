import { useEffect, useRef, useState } from 'react';
import { X, Crop, Check, RotateCcw, Scissors } from 'lucide-react';
import ModalPortal from './ModalPortal';
import BusyLabel from './BusyLabel';
import { api } from '../api/client';
import { useToast } from './ToastContext';

function parsePosition(pos) {
  const parts = String(pos || '50% 50%')
    .trim()
    .split(/\s+/);
  const parsePct = (val) => {
    const n = parseFloat(val);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 50;
  };
  return {
    x: parsePct(parts[0] ?? '50%'),
    y: parsePct(parts[1] ?? parts[0] ?? '50%'),
  };
}

export default function ImageCropModal({
  open,
  imageUrl,
  position = '50% 50%',
  aspect = 16 / 10,
  aspectLabel = '16:10 Card Frame',
  title = 'Choose Crop Area',
  onApplyPosition,
  onApplyCroppedUrl,
  onClose,
}) {
  const { addToast } = useToast();
  const containerRef = useRef(null);
  const draggingRef = useRef(false);

  const [pos, setPos] = useState(() => parsePosition(position));
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [croppingFile, setCroppingFile] = useState(false);

  useEffect(() => {
    if (open) {
      setPos(parsePosition(position));
    }
  }, [open, position, imageUrl]);

  if (!open || !imageUrl) return null;

  const natRatio =
    naturalSize.width > 0 && naturalSize.height > 0
      ? naturalSize.width / naturalSize.height
      : aspect;

  // Compute exact kept fraction along X and Y when fitted with object-cover at `aspect`
  let keepW = 1;
  let keepH = 1;
  let cropAxis = 'none';
  if (natRatio > aspect + 0.015) {
    keepW = aspect / natRatio;
    cropAxis = 'horizontal';
  } else if (natRatio < aspect - 0.015) {
    keepH = natRatio / aspect;
    cropAxis = 'vertical';
  }

  const leftFrac = (1 - keepW) * (pos.x / 100);
  const topFrac = (1 - keepH) * (pos.y / 100);
  const rightFrac = Math.max(0, 1 - leftFrac - keepW);
  const bottomFrac = Math.max(0, 1 - topFrac - keepH);

  const updateFromClientPoint = (clientX, clientY) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const relX = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const relY = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));

    // Map pointer center to valid crop range so the box follows the cursor naturally
    let nextX = pos.x;
    let nextY = pos.y;
    if (keepW < 0.999) {
      const clampedLeft = Math.min(1 - keepW, Math.max(0, relX - keepW / 2));
      nextX = (clampedLeft / (1 - keepW)) * 100;
    } else {
      nextX = Math.round(relX * 100);
    }
    if (keepH < 0.999) {
      const clampedTop = Math.min(1 - keepH, Math.max(0, relY - keepH / 2));
      nextY = (clampedTop / (1 - keepH)) * 100;
    } else {
      nextY = Math.round(relY * 100);
    }

    setPos({
      x: Math.round(Math.min(100, Math.max(0, nextX))),
      y: Math.round(Math.min(100, Math.max(0, nextY))),
    });
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerUp = (e) => {
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const handleSavePosition = () => {
    onApplyPosition(`${Math.round(pos.x)}% ${Math.round(pos.y)}%`);
    onClose();
  };

  const handleHardCropUpload = async () => {
    if (!naturalSize.width || !naturalSize.height) return;
    setCroppingFile(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = imageUrl;
      });

      const sx = Math.round(leftFrac * img.naturalWidth);
      const sy = Math.round(topFrac * img.naturalHeight);
      const sw = Math.max(1, Math.round(keepW * img.naturalWidth));
      const sh = Math.max(1, Math.round(keepH * img.naturalHeight));

      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
      if (!blob) throw new Error('Could not export cropped image');

      const file = new File([blob], `cropped-${Date.now()}.jpg`, { type: 'image/jpeg' });
      const res = await api.uploadImage(file);
      if (res?.url) {
        onApplyCroppedUrl?.(res.url);
        addToast('Cropped image saved and uploaded');
        onClose();
      }
    } catch {
      addToast(
        'Direct pixel crop is blocked for this external URL. Saved your crop focal area instead!',
        'warning'
      );
      onApplyPosition(`${Math.round(pos.x)}% ${Math.round(pos.y)}%`);
      onClose();
    } finally {
      setCroppingFile(false);
    }
  };

  const posStr = `${Math.round(pos.x)}% ${Math.round(pos.y)}%`;
  const croppedPct =
    cropAxis === 'horizontal'
      ? Math.round((1 - keepW) * 100)
      : cropAxis === 'vertical'
      ? Math.round((1 - keepH) * 100)
      : 0;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-[2px] p-4">
        <div className="bg-white border border-border rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4 shrink-0">
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-ink flex items-center gap-2">
                <Crop className="w-5 h-5 text-brand" />
                {title}
              </h2>
              <p className="text-xs text-caption mt-0.5">
                Darkened regions will be cropped out in the <strong className="text-ink">{aspectLabel}</strong>. Drag or click the bright frame to choose what stays visible.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-caption hover:text-ink hover:bg-surface transition-colors"
              aria-label="Close crop modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive Image Crop Area */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between text-xs text-caption">
                <span>
                  Original:{' '}
                  {naturalSize.width
                    ? `${naturalSize.width} × ${naturalSize.height} px`
                    : 'Loading…'}
                </span>
                <span className="font-semibold text-brand">
                  {cropAxis === 'none'
                    ? 'Exact fit (0% cropped)'
                    : `${croppedPct}% ${cropAxis}ly cropped out`}
                </span>
              </div>

              <div className="rounded-xl bg-[#0F172A] p-3 flex items-center justify-center border border-border min-h-[260px]">
                <div
                  ref={containerRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="relative inline-block max-w-full max-h-[380px] select-none cursor-grab active:cursor-grabbing touch-none overflow-hidden rounded-lg"
                >
                  <img
                    src={imageUrl}
                    alt="Crop source"
                    onLoad={(e) =>
                      setNaturalSize({
                        width: e.currentTarget.naturalWidth,
                        height: e.currentTarget.naturalHeight,
                      })
                    }
                    draggable={false}
                    className="block max-w-full max-h-[380px] w-auto h-auto object-contain pointer-events-none"
                  />

                  {/* Darkened cropped-out overlays */}
                  {cropAxis === 'horizontal' && (
                    <>
                      <div
                        className="absolute inset-y-0 left-0 bg-black/65 pointer-events-none"
                        style={{ width: `${leftFrac * 100}%` }}
                      />
                      <div
                        className="absolute inset-y-0 right-0 bg-black/65 pointer-events-none"
                        style={{ width: `${rightFrac * 100}%` }}
                      />
                    </>
                  )}
                  {cropAxis === 'vertical' && (
                    <>
                      <div
                        className="absolute inset-x-0 top-0 bg-black/65 pointer-events-none"
                        style={{ height: `${topFrac * 100}%` }}
                      />
                      <div
                        className="absolute inset-x-0 bottom-0 bg-black/65 pointer-events-none"
                        style={{ height: `${bottomFrac * 100}%` }}
                      />
                    </>
                  )}

                  {/* Active kept crop frame */}
                  <div
                    className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(255,47,117,0.9)] pointer-events-none transition-[left,top] duration-75"
                    style={{
                      left: `${leftFrac * 100}%`,
                      top: `${topFrac * 100}%`,
                      width: `${keepW * 100}%`,
                      height: `${keepH * 100}%`,
                    }}
                  >
                    {/* Rule-of-thirds grid */}
                    <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
                      {Array.from({ length: 9 }).map((_, idx) => (
                        <div key={idx} className="border border-white/20" />
                      ))}
                    </div>
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-brand text-white text-[10px] font-bold shadow">
                      Visible Area
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick align & slider controls */}
              <div className="bg-surface border border-border rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    Quick Align ({cropAxis === 'horizontal' ? 'Horizontal' : cropAxis === 'vertical' ? 'Vertical' : 'Focal Point'})
                  </span>
                  <div className="flex items-center gap-1.5">
                    {cropAxis === 'horizontal' ? (
                      [
                        { label: 'Left', x: 0, y: 50 },
                        { label: 'Center', x: 50, y: 50 },
                        { label: 'Right', x: 100, y: 50 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setPos({ x: preset.x, y: preset.y })}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                            Math.abs(pos.x - preset.x) <= 2
                              ? 'bg-brand text-white border-brand'
                              : 'bg-white text-ink border-border hover:border-brand'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))
                    ) : (
                      [
                        { label: 'Top', x: 50, y: 0 },
                        { label: 'Center', x: 50, y: 50 },
                        { label: 'Bottom', x: 50, y: 100 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setPos({ x: preset.x, y: preset.y })}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                            Math.abs(pos.y - preset.y) <= 2
                              ? 'bg-brand text-white border-brand'
                              : 'bg-white text-ink border-border hover:border-brand'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))
                    )}
                    <button
                      type="button"
                      onClick={() => setPos({ x: 50, y: 50 })}
                      className="p-1.5 rounded-md bg-white border border-border text-caption hover:text-ink"
                      title="Reset to center"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-caption">
                      <span>Horizontal Offset</span>
                      <span className="tabular-nums text-ink font-semibold">{Math.round(pos.x)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={pos.x}
                      onChange={(e) => setPos((p) => ({ ...p, x: Number(e.target.value) }))}
                      className="w-full accent-brand"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-caption">
                      <span>Vertical Offset</span>
                      <span className="tabular-nums text-ink font-semibold">{Math.round(pos.y)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={pos.y}
                      onChange={(e) => setPos((p) => ({ ...p, y: Number(e.target.value) }))}
                      className="w-full accent-brand"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Live Card Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-surface border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink">
                    Live Cropped Preview
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[10px] font-semibold">
                    {aspectLabel}
                  </span>
                </div>

                <div
                  className="w-full rounded-xl overflow-hidden border border-border bg-white shadow-sm"
                  style={{ aspectRatio: String(aspect) }}
                >
                  <img
                    src={imageUrl}
                    alt="Cropped preview"
                    className="w-full h-full object-cover"
                    style={{ objectPosition: posStr }}
                  />
                </div>

                <p className="text-[11px] text-caption leading-relaxed">
                  Position saved as <code className="px-1 py-0.5 rounded bg-white border border-border text-ink font-mono">{posStr}</code>. This controls which part of the image remains centered when displayed in cropped frames.
                </p>
              </div>

              {onApplyCroppedUrl && (
                <div className="bg-brand-wash/40 border border-brand-border/70 rounded-xl p-4 space-y-2">
                  <p className="text-xs font-semibold text-ink">
                    Want to permanently trim the image file?
                  </p>
                  <p className="text-[11px] text-muted leading-relaxed">
                    You can also save a hard-cropped image copy directly to your uploads (works for uploaded images and CORS-enabled URLs).
                  </p>
                  <button
                    type="button"
                    disabled={croppingFile || !naturalSize.width}
                    onClick={handleHardCropUpload}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-brand-border text-xs font-semibold text-brand-dark hover:bg-brand hover:text-white hover:border-brand transition-colors disabled:opacity-50"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    {croppingFile ? <BusyLabel>Cropping &amp; Uploading…</BusyLabel> : 'Crop & Save as New File'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border bg-surface flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-white border border-border text-xs font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSavePosition}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold transition-colors"
            >
              <Check className="w-4 h-4" />
              Save Crop Area
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
