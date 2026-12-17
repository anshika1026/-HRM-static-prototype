'use client';

import { useEffect, useState } from 'react';
import { apiFetch, resolveApiRequestPath } from '@/lib/http';

export function PrivateImage({ src, alt = '', className = '' }: { src: string; alt?: string; className?: string }) {
  const [image, setImage] = useState('');

  useEffect(() => {
    let active = true;
    let objectUrl = '';

    // Local public assets and external images must render directly.
    // Only mock API image references should be fetched as protected images.
    if (!src.startsWith('/__mock_api__/')) {
      setImage(src);
      return () => {
        active = false;
      };
    }

    const path = resolveApiRequestPath(src);

    if (!path) {
      setImage(src);
      return () => {
        active = false;
      };
    }

    setImage('');

    void apiFetch(path)
      .then(async (response) => {
        if (!response.ok) return;

        objectUrl = URL.createObjectURL(await response.blob());

        if (active) setImage(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  return image ? <img src={image} alt={alt} className={className} /> : null;
}