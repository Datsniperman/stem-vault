import type { Metadata } from 'next';

const SITE_NAME = 'The Mixing Vault';
const DEFAULT_DESCRIPTION =
  'Download studio multitracks, stream recorded mixing sessions, share plugin chains, and enter community mix competitions on The Mixing Vault.';

export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || 'https://beta.mixingvault.com';
}

export interface BuildMetadataOptions {
  title: string;
  description?: string;
  path?: string;
  image?: string | null;
  imageAlt?: string;
  type?: 'website' | 'article' | 'music.song' | 'video.other' | 'profile';
}

/**
 * Builds consistent OpenGraph + Twitter metadata for Discord and social link embeds.
 */
export function buildMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image,
  imageAlt,
  type = 'website',
}: BuildMetadataOptions): Metadata {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const cleanDescription = description.slice(0, 200);
  const images = image
    ? [
        {
          url: image,
          width: 1280,
          height: 720,
          alt: imageAlt || fullTitle,
        },
      ]
    : undefined;

  return {
    title: fullTitle,
    description: cleanDescription,
    openGraph: {
      title: fullTitle,
      description: cleanDescription,
      type,
      siteName: SITE_NAME,
      ...(path ? { url: path } : {}),
      ...(images ? { images } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title: fullTitle,
      description: cleanDescription,
      ...(image ? { images: [image] } : {}),
    },
  };
}
