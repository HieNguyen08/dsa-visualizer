import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'DSA Visualizer',
    short_name: 'DSA Visualizer',
    description: 'Xem thuật toán và cấu trúc dữ liệu chạy từng bước.',
    lang: 'vi',
    start_url: '/',
    display: 'standalone',
    background_color: '#f7fbfc',
    theme_color: '#f7fbfc',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
