import { useEffect, useRef, useState } from 'react';

/**
 * Image element with native lazy loading, async decoding, and a smooth
 * full-frame fade-in once the image has finished downloading and decoding
 * so images never paint progressively from top to bottom.
 */
export default function LazyImage({
  src,
  alt = '',
  eager = false,
  className = '',
  onLoad,
  onError,
  ...rest
}) {
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  const reveal = (img) => {
    if (!img) return;
    if (typeof img.decode === 'function') {
      img
        .decode()
        .catch(() => {})
        .finally(() => {
          if (imgRef.current === img) {
            setLoaded(true);
          }
        });
    } else {
      setLoaded(true);
    }
  };

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
      return;
    }
    setLoaded(false);
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      data-loaded={loaded ? 'true' : 'false'}
      onLoad={(e) => {
        reveal(e.currentTarget);
        onLoad?.(e);
      }}
      onError={(e) => {
        setLoaded(true);
        onError?.(e);
      }}
      className={`lazy-img ${className}`}
      {...rest}
    />
  );
}
