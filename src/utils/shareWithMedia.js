export async function dataUrlToPngBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function shareImageWithText({ dataUrl, filename = 'public-says-share.png', title, text, url }) {
  if (!dataUrl) {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return 'shared';
    }
    return 'unsupported';
  }

  const blob = await dataUrlToPngBlob(dataUrl);
  const file = new File([blob], filename, { type: 'image/png' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({
      files: [file],
      title,
      text,
      url,
    });
    return 'shared_with_image';
  }

  // Fallback for desktop browsers without Web Share file support: copy PNG image + text
  if (navigator.clipboard && window.ClipboardItem) {
    await navigator.clipboard.write([
      new window.ClipboardItem({ 'image/png': blob }),
    ]);
    return 'copied_image';
  }

  return 'unsupported';
}

