import { Link } from 'react-router-dom';
import { getHeroPollDescription } from '../utils/articleDisplay';

/**
 * Renders a concise preview of a hero poll's underlying story description below the poll title,
 * appending an inline "View more" button to the article page when truncated.
 */
export default function HeroPollDescription({ slide, maxChars = 115 }) {
  if (!slide?.pollId?.options?.length) return null;
  const { text, isTruncated } = getHeroPollDescription(slide, maxChars);
  if (!text) return null;

  return (
    <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
      {text}
      {isTruncated && (
        <>
          {' '}
          <Link
            to={`/article/${slide.slug}`}
            className="font-semibold text-brand hover:text-brand-dark hover:underline transition-colors whitespace-nowrap"
          >
            View more
          </Link>
        </>
      )}
    </p>
  );
}
