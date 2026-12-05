import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'CARATS — Personal AI Operations Manager',
    template: '%s | CARATS',
  },
  description:
    'One intelligent workspace. Your entire life, under control. AI-powered tasks, scheduling, projects, notes, document intelligence, and automations.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full bg-[var(--bg-canvas)] text-[var(--text-primary)] selection:bg-blue-500/30 selection:text-white">
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#111520',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#f4f6fb',
            },
          }}
        />
      </body>
    </html>
  );
}
