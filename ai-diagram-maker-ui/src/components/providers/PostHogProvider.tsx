'use client';

import { useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import posthog from 'posthog-js';
import { PostHogProvider as PHProvider } from 'posthog-js/react';
import { config } from '@/lib/config';
import { createClient } from '@/lib/supabase/client';

/**
 * PostHog Analytics Provider Wrapper
 * 
 * Wraps the official PostHog React provider with production-only logic.
 * Only initializes and sends events in production environment (not on local machine).
 * 
 * Environment Variables Required:
 * - NEXT_PUBLIC_POSTHOG_KEY: PostHog API key
 * - NEXT_PUBLIC_POSTHOG_HOST: PostHog host URL
 */
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  // Get PostHog configuration
  const posthogKey = config.analytics.posthog.key;
  const posthogHost = config.analytics.posthog.host;
  const isProduction = config.env.isProduction;

  // Only initialize PostHog if we have the required config and we're in production
  const shouldTrack = isProduction && posthogKey && posthogHost;

  useEffect(() => {
    if (!shouldTrack) {
      console.log('[PostHog] Tracking disabled (not in production or missing config)');
      return;
    }

    // Initialize PostHog for production
    if (typeof window !== 'undefined' && !posthog.__loaded) {
      posthog.init(posthogKey, {
        api_host: posthogHost,
        person_profiles: 'identified_only', // Only create profiles for identified users
        capture_pageview: false, // We'll handle pageviews manually via PostHogPageview
        capture_pageleave: true, // Track when users leave pages
        session_recording: {
          maskAllInputs: true, // Mask sensitive input fields
          maskTextSelector: '[data-sensitive]', // Mask elements with data-sensitive attribute
        },
      });

      console.log('[PostHog] Initialized in production mode');
    }
  }, [shouldTrack, posthogKey, posthogHost]);

  // Link PostHog person to Supabase auth user id (same as Users.id in the database)
  useEffect(() => {
    if (!shouldTrack) return;

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        posthog.reset();
        return;
      }

      const user = session?.user;
      if (
        !user ||
        !posthog.__loaded ||
        (event !== 'SIGNED_IN' &&
          event !== 'INITIAL_SESSION' &&
          event !== 'USER_UPDATED')
      ) {
        return;
      }

      const { id, email, user_metadata } = user;
      posthog.identify(id, {
        email,
        name: user_metadata?.full_name ?? user_metadata?.name,
      });
      console.log('[PostHog] User identified from auth:', id);
    });

    return () => subscription.unsubscribe();
  }, [shouldTrack]);

  // If not tracking, just return children without PostHog provider
  if (!shouldTrack) {
    return <>{children}</>;
  }

  // Use the official PostHog React provider
  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PostHogPageview />
      </Suspense>
      {children}
    </PHProvider>
  );
}

/**
 * Component to track pageviews on route changes
 */
function PostHogPageview() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (pathname && posthog.__loaded) {
      let url = window.origin + pathname;
      if (searchParams && searchParams.toString()) {
        url = url + `?${searchParams.toString()}`;
      }
      
      posthog.capture('$pageview', {
        $current_url: url,
      });
      
      console.log('[PostHog] Pageview tracked:', url);
    }
  }, [pathname, searchParams]);

  return null;
}

/**
 * PostHog helper functions for custom event tracking
 * These can be imported and used throughout the application
 * 
 * Note: For component usage, prefer the usePostHog() hook from 'posthog-js/react'
 * These helper functions are useful for non-component contexts (server actions, utilities, etc.)
 */

/**
 * Track a custom event
 * Will only send events in production
 */
export function trackEvent(eventName: string, properties?: Record<string, unknown>) {
  if (typeof window !== 'undefined' && posthog.__loaded && config.env.isProduction) {
    posthog.capture(eventName, properties);
    console.log('[PostHog] Event tracked:', eventName, properties);
  }
}

/**
 * Identify a user
 * Will only send in production
 */
export function identifyUser(userId: string, properties?: Record<string, unknown>) {
  if (typeof window !== 'undefined' && posthog.__loaded && config.env.isProduction) {
    posthog.identify(userId, properties);
    console.log('[PostHog] User identified:', userId);
  }
}

/**
 * Reset the user session (useful for logout)
 * Will only send in production
 */
export function resetUser() {
  if (typeof window !== 'undefined' && posthog.__loaded && config.env.isProduction) {
    posthog.reset();
    console.log('[PostHog] User session reset');
  }
}

/**
 * Set user properties
 * Will only send in production
 */
export function setUserProperties(properties: Record<string, unknown>) {
  if (typeof window !== 'undefined' && posthog.__loaded && config.env.isProduction) {
    posthog.setPersonProperties(properties);
    console.log('[PostHog] User properties set:', properties);
  }
}

/**
 * Get the PostHog instance for advanced usage
 * Returns null if not loaded or not in production
 * 
 * For React components, prefer using the usePostHog() hook from 'posthog-js/react'
 */
export function getPostHog() {
  if (typeof window !== 'undefined' && posthog.__loaded && config.env.isProduction) {
    return posthog;
  }
  return null;
}

/**
 * Re-export the usePostHog hook from the official PostHog library
 * This hook provides access to the PostHog instance in React components
 * 
 * @example
 * import { usePostHog } from '@/components/providers/PostHogProvider';
 * 
 * function MyComponent() {
 *   const posthog = usePostHog();
 *   
 *   const handleClick = () => {
 *     posthog?.capture('button_clicked', { buttonName: 'submit' });
 *   };
 *   
 *   return <button onClick={handleClick}>Submit</button>;
 * }
 */
export { usePostHog } from 'posthog-js/react';

