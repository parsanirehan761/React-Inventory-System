import type { PropsWithChildren } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'

export function Providers({ children }: PropsWithChildren) {
  return (
    <BrowserRouter>
      {children}
      <Toaster richColors position="top-right" />
    </BrowserRouter>
  )
}
