import { StrictMode, Suspense } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { Splash, router } from '@/app/router'
import { UpdatePrompt } from '@/app/update-prompt'
import { TooltipProvider } from '@/components/ui/tooltip'
import { queryClient } from '@/lib/query'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>
        <Suspense fallback={<Splash />}>
          <RouterProvider router={router} />
        </Suspense>
        <Toaster
          position="top-center"
          containerAriaLabel="Avisos"
          toastOptions={{
            classNames: {
              toast: '!bg-popover !text-popover-foreground !border-border !rounded-md !font-sans',
              actionButton: '!bg-primary !text-primary-foreground',
            },
          }}
        />
        <UpdatePrompt />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
)
