/**
 * Determine the headline to show on article/poll cards.
 * Uses the linked poll question only when the poll belongs to a single published article;
 * when multiple published articles share the same poll, shows the article's own title.
 */
export function isPollSharedAcrossArticles(art) {
  if (!art?.pollId) return false;
  const count = art.pollArticleCount ?? art.pollId?.linkedArticleCount ?? 1;
  return count > 1;
}

export function getCardDisplayTitle(art) {
  if (!art) return '';
  if (art.pollId?.question && !isPollSharedAcrossArticles(art)) {
    return art.pollId.question;
  }
  return art.title || art.pollId?.question || '';
}

function stripHtmlToText(html) {
  if (!html) return '';
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function getHeroPollDescription(art, maxChars = 115) {
  if (!art) return { text: '', isTruncated: false };
  const raw = (art.excerpt || '').trim() || stripHtmlToText(art.content);
  if (!raw) return { text: '', isTruncated: false };
  if (raw.length <= maxChars) {
    return { text: raw, isTruncated: false };
  }
  const slice = raw.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(' ');
  const shortened = (lastSpace > maxChars * 0.6 ? slice.slice(0, lastSpace) : slice).replace(
    /[.,;:!?-]+$/,
    ''
  );
  return { text: `${shortened}…`, isTruncated: true };
}

export function getImageFitClass(fit = 'cover') {
  if (fit === 'fill') return 'object-fill';
  if (fit === 'contain') return 'object-contain';
  return 'object-cover';
}

export function getFeaturedImageProps(art) {
  if (!art) return { src: '', fitClass: 'object-cover', objectPosition: '50% 50%' };
  const fit = art.featuredImageFit || 'cover';
  return {
    src: art.featuredImage || '',
    fitClass: getImageFitClass(fit),
    objectPosition: fit === 'cover' ? art.featuredImagePosition || '50% 50%' : '50% 50%',
  };
}

export function getHeroImageProps(art) {
  if (!art) return { src: '', fitClass: 'object-cover', objectPosition: '50% 50%' };
  if (art.heroImage) {
    const fit = art.heroImageFit || 'cover';
    return {
      src: art.heroImage,
      fitClass: getImageFitClass(fit),
      objectPosition: fit === 'cover' ? art.heroImagePosition || '50% 50%' : '50% 50%',
    };
  }
  return getFeaturedImageProps(art);
}
