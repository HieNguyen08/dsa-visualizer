import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, JetBrains_Mono } from 'next/font/google';
import { Footer } from '@/components/navigation/footer';
import { Navbar } from '@/components/navigation/navbar';
import { SessionProvider } from '@/components/session-provider';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/toast';
import { ALGORITHMS } from '@/lib/algorithms';
import { SITE_URL } from '@/lib/utils';
import './globals.css';

const sans = Be_Vietnam_Pro({
  variable: '--font-be-vietnam',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
});
const mono = JetBrains_Mono({ variable: '--font-jetbrains', subsets: ['latin', 'vietnamese'] });

const description = `Học cấu trúc dữ liệu và giải thuật bằng cách nhìn chúng chạy: ${ALGORITHMS.length} bài trực quan hóa tương tác, từ Stack đến Suffix Tree.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'DSA Visualizer: xem thuật toán chạy từng bước', template: '%s | DSA Visualizer' },
  description,
  applicationName: 'DSA Visualizer',
  openGraph: { type: 'website', siteName: 'DSA Visualizer', locale: 'vi_VN', description },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7fbfc' },
    { media: '(prefers-color-scheme: dark)', color: '#0b161b' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <ThemeProvider>
          <SessionProvider>
            <a
              href="#noi-dung"
              className="sr-only z-[60] rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
            >
              Bỏ qua đến nội dung
            </a>
            <Navbar />
            <main id="noi-dung" tabIndex={-1} className="flex-1 outline-none">
              {children}
            </main>
            <Footer />
            <Toaster />
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
