import { Platform, TurboModuleRegistry } from 'react-native';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithCustomToken,
  type UserCredential,
} from 'firebase/auth';
import { auth } from '../firebase';

declare const process:
  | {
      env?: Record<string, string | undefined>;
    }
  | undefined;

const DEFAULT_GOOGLE_WEB_CLIENT_ID =
  '125622512041-3cl3caegco0hbu8sadqd2960q41c5sql.apps.googleusercontent.com';

const GOOGLE_WEB_CLIENT_ID =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim()) ||
  DEFAULT_GOOGLE_WEB_CLIENT_ID;

const DEFAULT_API_BASE =
  'https://us-central1-labsetu-diagnostics.cloudfunctions.net/api/api/v1';

const API_BASE_URL = (
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL?.trim()) ||
  DEFAULT_API_BASE
).replace(/\/$/, '');

const MOBILE_GOOGLE_BRIDGE_URL =
  'https://labsetu-diagnostics.web.app/mobile-google-auth';

let configured = false;
let signInInProgress = false;

export interface NativeGoogleSignInResult {
  status: 'success' | 'cancelled' | 'error';
  credential?: UserCredential;
  errorCode?: string;
  userMessage?: string;
}

async function getGoogleSigninModule() {
  if (Platform.OS === 'web') return null;
  if (Constants.appOwnership === 'expo' || !TurboModuleRegistry.get('RNGoogleSignin')) {
    return null;
  }
  try {
    const mod = await import('@react-native-google-signin/google-signin');
    if (!mod?.GoogleSignin || typeof mod.GoogleSignin.configure !== 'function') {
      return null;
    }
    return mod;
  } catch (err) {
    console.warn('[nativeGoogleAuth] Native GoogleSignin module unavailable:', err);
    return null;
  }
}

async function signInWithWebGoogleBridge(): Promise<NativeGoogleSignInResult> {
  try {
    const redirectUri = Linking.createURL('google-auth');
    const authUrl = `${MOBILE_GOOGLE_BRIDGE_URL}?role=PHLEBOTOMIST&redirect_uri=${encodeURIComponent(
      redirectUri
    )}`;
    const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);

    if (result.type === 'cancel' || result.type === 'dismiss') {
      return {
        status: 'cancelled',
        errorCode: 'USER_CANCELLED',
        userMessage: 'Google sign-in was cancelled.',
      };
    }

    if (result.type !== 'success' || !result.url) {
      return {
        status: 'error',
        errorCode: 'GOOGLE_BRIDGE_FAILED',
        userMessage: 'Could not complete Google Sign-In. Please try again or use Email OTP.',
      };
    }

    const parsed = Linking.parse(result.url);
    const params = (parsed.queryParams || {}) as Record<string, string | undefined>;

    if (params.authErrorMessage || params.authErrorCode) {
      return {
        status: 'error',
        errorCode: params.authErrorCode || 'AUTH_REJECTED',
        userMessage:
          params.authErrorMessage || 'Could not sign in with this Google account.',
      };
    }

    const code = params.code?.trim();
    if (!code) {
      return {
        status: 'error',
        errorCode: 'MISSING_AUTH_CODE',
        userMessage: 'Google sign-in did not return an authentication code. Please try again.',
      };
    }

    const redeemRes = await fetch(`${API_BASE_URL}/auth/mobile-google-redeem`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': 'mobile',
      },
      body: JSON.stringify({ code }),
    });

    const redeemJson = (await redeemRes.json().catch(() => null)) as {
      success?: boolean;
      data?: { customToken?: string };
      error?: { message?: string };
      message?: string;
    } | null;

    if (!redeemRes.ok || !redeemJson?.success || !redeemJson.data?.customToken) {
      return {
        status: 'error',
        errorCode: 'REDEEM_FAILED',
        userMessage:
          redeemJson?.error?.message ||
          redeemJson?.message ||
          'Unable to verify Google sign-in session. Please try again.',
      };
    }

    const userCredential = await signInWithCustomToken(auth, redeemJson.data.customToken);
    return {
      status: 'success',
      credential: userCredential,
    };
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : '';
    return {
      status: 'error',
      errorCode: 'GOOGLE_BRIDGE_ERROR',
      userMessage: rawMsg || 'Could not complete Google Sign-In. Please try again.',
    };
  }
}

export async function signOutNativeGoogle(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const mod = await getGoogleSigninModule();
    if (!mod) return;
    await mod.GoogleSignin.signOut();
  } catch {
    // Non-fatal
  }
}

export async function signInWithNativeGoogle(): Promise<NativeGoogleSignInResult> {
  if (signInInProgress) {
    return {
      status: 'error',
      errorCode: 'IN_PROGRESS',
      userMessage: 'Google Sign-In is already in progress. Please wait.',
    };
  }

  const mod = await getGoogleSigninModule();
  if (!mod) {
    return await signInWithWebGoogleBridge();
  }

  const { GoogleSignin, statusCodes, isErrorWithCode, isSuccessResponse, isCancelledResponse } = mod;

  signInInProgress = true;
  try {
    if (!configured) {
      GoogleSignin.configure({
        webClientId: GOOGLE_WEB_CLIENT_ID,
        offlineAccess: false,
      });
      configured = true;
    }

    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    // Sign out any cached Google selection so Android shows the native Account Picker cleanly
    try {
      await GoogleSignin.signOut();
    } catch {
      // Ignore if not signed in yet
    }

    const response = await GoogleSignin.signIn();

    if (isCancelledResponse && isCancelledResponse(response)) {
      return {
        status: 'cancelled',
        errorCode: 'USER_CANCELLED',
        userMessage: 'Google sign-in was cancelled.',
      };
    }

    let idToken = '';
    if (isSuccessResponse && isSuccessResponse(response)) {
      idToken = response.data?.idToken || '';
    } else {
      idToken =
        (response as unknown as { idToken?: string; data?: { idToken?: string } })?.idToken ||
        (response as unknown as { data?: { idToken?: string } })?.data?.idToken ||
        '';
    }

    if (!idToken) {
      return await signInWithWebGoogleBridge();
    }

    const firebaseCredential = GoogleAuthProvider.credential(idToken);
    const userCredential = await signInWithCredential(auth, firebaseCredential);
    return {
      status: 'success',
      credential: userCredential,
    };
  } catch (err: unknown) {
    if (isErrorWithCode && isErrorWithCode(err)) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED) {
        return {
          status: 'cancelled',
          errorCode: 'USER_CANCELLED',
          userMessage: 'Google sign-in was cancelled.',
        };
      }
      if (err.code === statusCodes.IN_PROGRESS) {
        return {
          status: 'error',
          errorCode: 'IN_PROGRESS',
          userMessage: 'Google Sign-In is already in progress.',
        };
      }
      if (
        err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE ||
        String(err.code) === '10' ||
        String(err.message || '').includes('DEVELOPER_ERROR')
      ) {
        console.warn('[nativeGoogleAuth] Native GoogleSignin unavailable/re-signed; falling back to web OAuth bridge.');
        return await signInWithWebGoogleBridge();
      }
    }

    const rawMsg = err instanceof Error ? err.message : '';
    if (
      rawMsg.includes('RNGoogleSignin') ||
      rawMsg.includes('TurboModuleRegistry') ||
      rawMsg.includes('configure')
    ) {
      return await signInWithWebGoogleBridge();
    }
    if (rawMsg.toLowerCase().includes('network') || rawMsg.toLowerCase().includes('internet')) {
      return {
        status: 'error',
        errorCode: 'NETWORK_ERROR',
        userMessage: 'No internet connection. Please check your network and try again.',
      };
    }

    console.error('[nativeGoogleAuth] Sign-in error:', rawMsg);
    return {
      status: 'error',
      errorCode: 'GOOGLE_SIGNIN_FAILED',
      userMessage: 'Could not complete Google Sign-In. Please try again or use Email OTP.',
    };
  } finally {
    signInInProgress = false;
  }
}
