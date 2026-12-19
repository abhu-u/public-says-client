import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Megaphone, ExternalLink, Calendar, ArrowRight } from 'lucide-react';
import { api } from '../api/client';
import LazyImage from './LazyImage';

export default function SponsoredSpotlight({ placement, categoryId = '' }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api.sponsorships
      .public({ placement, categoryId })
      .then((res) => setItems(Array.isArray(res) ? res : []))
      .catch(() => setItems([]));
  }, [placement, categoryId]);

  if (items.length === 0) return null;

  return (
    <section className="space-y-2.5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.slice(0, 2).map((sp) => {
          const isEvent = Boolean(sp.eventId?.slug);
          const title = sp.eventId
            ? sp.eventId.customTitle || sp.eventId.name
            : sp.sponsorName;
          const desc = sp.tagline || sp.eventId?.description || '';
          const image = sp.eventId?.heroImage || sp.logoUrl;

          const cardContent = (
            <div className="flex items-center justify-between gap-4 w-full">
              <div className="flex items-center gap-3.5 min-w-0">
                {image && (
                  <LazyImage
                    src={image}
                    alt={title}
                    className="w-16 h-14 rounded-xl object-cover border border-accent/25 bg-white shrink-0 shadow-sm"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-ink text-[10px] font-semibold border border-accent/30 shadow-sm">
                      <Megaphone className="w-3 h-3 text-accent" />
                      {sp.contentType || 'Sponsored'}
                    </span>
                    <span className="text-[11px] font-semibold text-caption">
                      by {sp.sponsorName}
                    </span>
                  </div>
                  <p className="font-display font-bold text-base text-ink mt-1 truncate">
                    {title}
                  </p>
                  {desc && (
                    <p className="text-xs text-muted line-clamp-1 mt-0.5">{desc}</p>
                  )}
                </div>
              </div>

              <span className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-accent/35 text-xs font-semibold text-ink shadow-sm">
                {isEvent ? (
                  <>
                    <Calendar className="w-3.5 h-3.5 text-accent" />
                    View Event
                  </>
                ) : (
                  <>
                    Explore <ArrowRight className="w-3.5 h-3.5 text-accent" />
                  </>
                )}
              </span>
            </div>
          );

          if (isEvent) {
            return (
              <Link
                key={sp._id}
                to={`/event/${sp.eventId.slug}`}
                className="bg-gradient-to-r from-[#FFF0F5] via-[#FFF7FA] to-white border border-brand-border rounded-2xl p-4 shadow-[0_8px_24px_-14px_rgba(255,47,117,0.24)] hover:border-brand/55 hover:-translate-y-px transition-all flex items-center"
              >
                {cardContent}
              </Link>
            );
          }

          if (sp.websiteUrl) {
            return (
              <a
                key={sp._id}
                href={sp.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-to-r from-[#FFF0F5] via-[#FFF7FA] to-white border border-brand-border rounded-2xl p-4 shadow-[0_8px_24px_-14px_rgba(255,47,117,0.24)] hover:border-brand/55 hover:-translate-y-px transition-all flex items-center"
              >
                <div className="flex items-center justify-between gap-4 w-full">
                  {cardContent}
                  <ExternalLink className="w-3.5 h-3.5 text-caption shrink-0 hidden" />
                </div>
              </a>
            );
          }

          return (
            <div
              key={sp._id}
              className="bg-gradient-to-r from-[#FFF0F5] via-[#FFF7FA] to-white border border-brand-border rounded-2xl p-4 shadow-[0_8px_24px_-14px_rgba(255,47,117,0.22)] flex items-center"
            >
              {cardContent}
            </div>
          );
        })}
      </div>
    </section>
  );
}

