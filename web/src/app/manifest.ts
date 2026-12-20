import type { MetadataRoute } from 'next';

/** Lets people add the site to their phone's home screen, where it opens without browser bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'HealthCare',
    short_name: 'HealthCare',
    description: 'Book doctor appointments, see your medical records and print prescriptions.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f3f5f7',
    theme_color: '#0f5673',
    icons: [192, 512].map(size => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
  };
}
