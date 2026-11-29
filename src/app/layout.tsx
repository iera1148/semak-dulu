import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Semak Dulu',
  description: 'Before you reply, semak dulu.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
