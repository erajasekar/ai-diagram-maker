/**
 * GitHub App Installation Success Route
 * 
 * This route displays a success page that:
 * 1. Notifies the opener window (via postMessage) that installation is complete
 * 2. Redirects to the return URL or closes the window
 * 
 * This enables the "install in new tab" flow where the main app window
 * can detect when installation completes and refresh its connection list.
 */

import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const connectionId = searchParams.get('connection_id')
  const returnUrl = searchParams.get('return_url')

  console.log('[RAJA] GitHub App installation success page:', {
    connectionId,
    returnUrl,
  })

  // Build the success HTML page
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GitHub Connected - AI Diagram Maker</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }
    .container {
      text-align: center;
      padding: 2rem;
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(10px);
      border-radius: 1rem;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
      max-width: 500px;
    }
    .icon {
      width: 64px;
      height: 64px;
      margin: 0 auto 1rem;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32px;
    }
    h1 {
      margin: 0 0 0.5rem;
      font-size: 2rem;
      font-weight: 600;
    }
    p {
      margin: 0 0 1rem;
      opacity: 0.9;
      font-size: 1.1rem;
    }
    .spinner {
      border: 3px solid rgba(255, 255, 255, 0.3);
      border-top-color: white;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      animation: spin 1s linear infinite;
      margin: 1rem auto;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .details {
      margin-top: 1.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid rgba(255, 255, 255, 0.2);
      font-size: 0.9rem;
      opacity: 0.8;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">✓</div>
    <h1>GitHub Connected!</h1>
    <p>Your GitHub account has been successfully connected.</p>
    <div class="spinner"></div>
    <p id="status">Returning to AI Diagram Maker...</p>
    <div class="details">
      <p>This window will close automatically.</p>
    </div>
  </div>

  <script>
    (function() {
      const connectionId = ${JSON.stringify(connectionId)};
      const returnUrl = ${JSON.stringify(returnUrl)};
      
      console.log('[RAJA] SUCCESS PAGE LOADED');
      console.log('[RAJA] GitHub installation success - notifying opener:', { connectionId, returnUrl });
      console.log('[RAJA] window.opener exists?', !!window.opener);
      console.log('[RAJA] window.opener closed?', window.opener ? window.opener.closed : 'N/A');
      console.log('[RAJA] window.location.origin:', window.location.origin);

      // Notify the opener window that installation is complete
      if (window.opener && !window.opener.closed) {
        console.log('[RAJA] Sending message to opener window');
        try {
          window.opener.postMessage(
            {
              type: 'github-installation-complete',
              connectionId: connectionId,
            },
            window.location.origin
          );
          console.log('[RAJA] Message sent successfully');
        } catch (error) {
          console.error('[RAJA] Error sending message:', error);
        }
      } else {
        console.log('[RAJA] No opener window found or opener is closed');
      }

      // Wait a moment for the message to be processed, then redirect or close
      setTimeout(function() {
        console.log('[RAJA] Timeout completed, handling next step');
        if (returnUrl) {
          console.log('[RAJA] Redirecting to:', returnUrl);
          window.location.href = returnUrl;
        } else if (window.opener && !window.opener.closed) {
          console.log('[RAJA] Attempting to close window');
          window.close();
          
          // If window.close() doesn't work (some browsers prevent it), show a message
          setTimeout(function() {
            console.log('[RAJA] Window still open, showing close message');
            document.getElementById('status').textContent = 'You can close this window now.';
          }, 500);
        } else {
          // No opener and no return URL, redirect to home
          console.log('[RAJA] Redirecting to home');
          window.location.href = '/';
        }
      }, 1500);
    })();
  </script>
</body>
</html>
  `

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, must-revalidate',
    },
  })
}

