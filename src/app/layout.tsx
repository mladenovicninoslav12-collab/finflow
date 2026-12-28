import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://finflow-tau-blue.vercel.app'),
  title: 'FinFlow — Besplatni tracker finansija i budžeta (RSD, EUR, USD)',
  description:
    'Pametna web aplikacija za praćenje ličnih prihoda, rashoda i budžeta na srpskom i engleskom jeziku. Podrška za RSD, EUR i USD uz kurs uživo, grafikone, filter po mesecu i godini i CSV izvoz.',
  keywords: [
    'FinFlow',
    'FinFlow Srbija',
    'tracker finansija',
    'praćenje budžeta',
    'lične finansije',
    'troškovi i prihodi',
    'kućni budžet aplikacija',
    'RSD EUR USD kurs',
  ],
  verification: {
    google: 'No_2o-c8YkPQQaCiUvy3FBPBMTEgCIM05VLmG4g8d4I',
  },
  openGraph: {
    title: 'FinFlow — Besplatni tracker finansija i budžeta',
    description:
      'Prati prihode, rashode i štednju na telefonu i računaru. Privatni nalozi, kurs uživo (RSD/EUR/USD), grafikoni i CSV izvoz.',
    url: 'https://finflow-tau-blue.vercel.app',
    siteName: 'FinFlow',
    locale: 'sr_RS',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="sr" className="dark">
      <body className={`${inter.className} bg-zinc-950 text-zinc-100 antialiased`}>
        {children}
      </body>
    </html>
  );
}
