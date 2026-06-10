import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'استبيان متطلبات موقع',
  description: 'استبيان متطلبات بناء موقع',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased bg-accent text-white min-h-screen">
        {children}
      </body>
    </html>
  )
}
