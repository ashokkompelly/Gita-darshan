import type { UiCopy } from '../data/uiCopy';

type SignInCopy = Pick<UiCopy['toasts'], 'signInClosed' | 'signInFailed'>;

const AUTH_CODE_PATTERN = /^auth\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

function getAuthErrorCode(error: unknown): string | null {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = error.code;
    if (typeof code === 'string' && code.length <= 80 && AUTH_CODE_PATTERN.test(code)) {
      return code;
    }
  }

  // Older wrappers may retain Firebase's code only in its standard Error text.
  if (error instanceof Error) {
    const code = error.message.match(/\((auth\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*)\)/)?.[1];
    if (code && code.length <= 80) return code;
  }

  return null;
}

/** Display actionable local setup errors without exposing provider error text. */
export function getGoogleSignInErrorMessage(
  error: unknown,
  copy: SignInCopy,
  hostname: string,
  isDevelopment: boolean,
): string {
  const code = getAuthErrorCode(error);
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return copy.signInClosed;
  }

  const failure = `${copy.signInFailed}${code ? ` (${code})` : ''}`;
  if (!isDevelopment) return failure;

  let guidance: string;
  switch (code) {
    case 'auth/unauthorized-domain': {
      const safeHostname = /^[a-z0-9.:[\]-]{1,253}$/i.test(hostname) ? hostname : 'this hostname';
      guidance = `Add ${safeHostname} in Firebase Console > Authentication > Settings > Authorized domains, then retry sign-in.`;
      break;
    }
    case 'auth/operation-not-allowed':
      guidance = 'Enable Google in Firebase Console > Authentication > Sign-in method, then retry sign-in.';
      break;
    case 'auth/popup-blocked':
      guidance = 'Allow popups for this site in your browser, then press Continue with Google again.';
      break;
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
    case 'auth/invalid-app-credential':
    case 'auth/invalid-credential':
    case 'auth/configuration-not-found':
      guidance = 'Check the Firebase web app settings in firebase-applet-config.json and the project API key restrictions. Use settings from the same Firebase project.';
      break;
    case 'auth/network-request-failed':
      guidance = 'Check your internet connection and whether browser extensions or a firewall block Firebase or Google sign-in, then retry.';
      break;
    case 'auth/web-storage-unsupported':
      guidance = 'Allow browser storage for this site, or try a regular browser window with site storage enabled.';
      break;
    default:
      return failure;
  }

  return `${failure} ${guidance}`;
}
