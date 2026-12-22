'use client';

import Image from 'next/image';
import { useState } from 'react';

// next/image wrapper with a graceful fallback so a broken URL never shows a broken image.
export default function FoodImage({ src, alt, className = '', sizes = '(max-width: 768px) 100vw, 33vw', priority = false }) {
  const [failed, setFailed] = useState(false);
  const safeSrc = !src || failed ? '/images/produce.jpg' : src;
  return (
    <Image
      src={safeSrc}
      alt={alt || 'Food donation'}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
