import { useEffect, useRef, useState } from 'react';

/**
 * Image element with native lazy loading, async decoding, and a subtle
 * pulse placeholder until the image finishes loading.
 */
export default function LazyImage({ src, alt = '', eager = false, className = '', ...rest }) {
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(Boolean(imgRef.current?.complete && imgRef.current?.naturalWidth > 0));
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
      className={`${className} ${loaded ? '' : 'bg-[#E4E8F2]/70 animate-pulse'}`}
      {...rest}
    />
  );
}
