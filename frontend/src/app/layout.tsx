import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Full-Stack Auth System',
  description: 'Next.js + NestJS + TypeORM + PostgreSQL Authentication System',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
