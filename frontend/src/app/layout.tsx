import type { Metadata } from 'next';
import { ConsolePatch } from './ConsolePatch';
import './globals.css';

export const metadata: Metadata = {
  title: 'Aura Try-On | AI Virtual Fitting Room',
  description:
    'Editorial AI-powered virtual try-on studio for eyewear, apparel, and full outfits using real-time MediaPipe pose and face tracking.',
  keywords: 'virtual try-on, AR fashion, AI fitting room, glasses try-on, clothes try-on',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-[#04060b] text-[#f4f6fb] antialiased selection:bg-purple-500/30">
        <ConsolePatch />
        {children}
      </body>
    </html>
  );
}
