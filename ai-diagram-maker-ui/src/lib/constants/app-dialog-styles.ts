import { cn } from '@/lib/utils'

/** Shared shell: padding, background, scroll — pair with width classes per dialog. */
export const appMarketingDialogContentBase =
  'max-h-[90vh] overflow-y-auto p-4 sm:p-6 lg:p-8 bg-background'

export const appMarketingDialogTitleClass =
  'text-xl sm:text-2xl text-center text-foreground'

export const appMarketingDialogDescriptionClass =
  'text-sm sm:text-base text-center text-muted-foreground'

/** Primary CTA aligned with pricing modal plan buttons. */
export const appMarketingDialogPrimaryCtaClass =
  'bg-gradient-to-r from-primary to-primary-600 hover:from-primary-600 hover:to-primary-700 text-primary-foreground shadow-sm transition-all duration-200 hover:shadow-md text-sm sm:text-base'

export function pricingModalDialogContentClassName() {
  return cn(
    appMarketingDialogContentBase,
    '!max-w-[1400px] w-[95vw] sm:w-[90vw] lg:w-[50vw]'
  )
}

export function subscriptionPortalDialogContentClassName() {
  return cn(appMarketingDialogContentBase, 'w-[95vw] sm:max-w-lg border-border')
}
