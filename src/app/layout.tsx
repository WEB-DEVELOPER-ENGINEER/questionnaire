import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'استبيان متطلبات نظام CRM',
  description: 'استبيان متطلبات بناء نظام CRM متكامل مع WhatsApp API',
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
