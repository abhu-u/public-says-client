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
