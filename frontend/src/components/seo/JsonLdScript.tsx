import React from 'react';
import { serializeJsonLd } from '@/lib/seo';

interface JsonLdScriptProps {
  data: unknown;
  id?: string;
}

/**
 * Server/Client-safe invisible JSON-LD structured data script component.
 * Renders zero visual DOM elements while providing Schema.org entity graphs to search & AI engines.
 */
export function JsonLdScript({ data, id }: JsonLdScriptProps) {
  if (!data) return null;

  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
