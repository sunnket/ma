import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Sidebar from '@/components/layout/Sidebar'
import GlobalPlayer from '@/components/player/GlobalPlayer'
import { Toaster } from 'sonner' // Requires npm install sonner

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Neumorphic Music Room',
  description: 'A modern music collaboration dashboard',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-[#f4f7fb] text-slate-800 antialiased overflow-hidden`}>
        <div className="flex h-screen w-screen relative">
          {/* Left Fixed Sidebar */}
          <div className="w-[280px] flex-shrink-0 h-full p-4 md:p-6 pb-28 border-r border-slate-200/50">
            <Sidebar />
          </div>

          {/* Main Area */}
          <main className="flex-1 flex flex-col h-full overflow-hidden pb-24">
            {children}
          </main>

          {/* Bottom Fixed Player */}
          <div className="fixed bottom-0 left-0 right-0 h-[100px] bg-white/80 backdrop-blur-3xl border-t border-slate-200 shadow-[0_-10px_40px_rgba(0,0,0,0.03)] z-50">
            <GlobalPlayer />
          </div>
        </div>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  )
}
