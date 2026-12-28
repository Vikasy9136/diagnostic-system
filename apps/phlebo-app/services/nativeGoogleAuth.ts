import { Platform, TurboModuleRegistry } from 'react-native';
import Constants from 'expo-constants';
import {
  GoogleAuthProvider,
  signInWithCredential,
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
    return {
      status: 'error',
      errorCode: 'NATIVE_MODULE_UNAVAILABLE',
      userMessage:
        'Native Google Sign-In requires the LabSetu Android development or release build (not Expo Go). Please install the native APK or sign in with Email & Password / Email OTP.',
    };
  }

  if (!GOOGLE_WEB_CLIENT_ID) {
    return {
      status: 'error',
      errorCode: 'OAUTH_CONFIGURATION_REQUIRED',
      userMessage:
        'Google Sign-In is not configured correctly (missing Web OAuth Client ID). Please contact LabSetu support.',
    };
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

    // Clear cached selection so Android always presents the native Google Account Picker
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
        userMessage: 'Please select a Google account to continue.',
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
      return {
        status: 'error',
        errorCode: 'MISSING_ID_TOKEN',
        userMessage:
          'Google Sign-In did not return a valid verification token. Please try again or contact support.',
      };
    }

    const firebaseCredential = GoogleAuthProvider.credential(idToken);
    const userCredential = await signInWithCredential(auth, firebaseCredential);
    return {
      status: 'success',
      credential: userCredential,
    };
  } catch (err: unknown) {
    const rawCode = (err as { code?: unknown })?.code;
    const rawMessage = err instanceof Error ? err.message : String(err);
    console.error('[nativeGoogleAuth] Raw Google/Firebase sign-in error:', {
      code: rawCode,
      message: rawMessage,
      err,
    });

    if (isErrorWithCode && isErrorWithCode(err)) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED) {
        return {
          status: 'cancelled',
          errorCode: 'USER_CANCELLED',
          userMessage: 'Please select a Google account to continue.',
        };
      }
      if (err.code === statusCodes.IN_PROGRESS) {
        return {
          status: 'error',
          errorCode: 'IN_PROGRESS',
          userMessage: 'Google Sign-In is already in progress. Please wait.',
        };
      }
      if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return {
          status: 'error',
          errorCode: 'PLAY_SERVICES_NOT_AVAILABLE',
          userMessage: 'Google Play Services needs an update or is unavailable on this device.',
        };
      }
      if (
        String(err.code) === '10' ||
        String(err.message || '').includes('DEVELOPER_ERROR')
      ) {
        console.error('[nativeGoogleAuth] DEVELOPER_ERROR (code 10): SHA-1 or Web Client ID mismatch.');
        return {
          status: 'error',
          errorCode: 'OAUTH_CONFIGURATION_REQUIRED',
          userMessage:
            'Google Sign-In is not configured correctly for this app signature. Please use Email & Password or Email OTP, or update from the official app build.',
        };
      }
    }

    const fbCode = (err as { code?: string })?.code || '';
    if (fbCode === 'auth/account-exists-with-different-credential') {
      return {
        status: 'error',
        errorCode: 'ACCOUNT_EXISTS_DIFFERENT_CREDENTIAL',
        userMessage:
          'This email is already linked to another sign-in method. Please sign in with Email & Password or Email OTP.',
      };
    }
    if (fbCode === 'auth/user-disabled') {
      return {
        status: 'error',
        errorCode: 'ACCOUNT_DISABLED',
        userMessage: 'Your account has been paused by Platform Admin. Please contact support.',
      };
    }
    if (fbCode === 'auth/invalid-credential') {
      return {
        status: 'error',
        errorCode: 'INVALID_CREDENTIAL',
        userMessage: 'Your Google account could not be verified. Please try again.',
      };
    }
    if (fbCode === 'auth/network-request-failed') {
      return {
        status: 'error',
        errorCode: 'NETWORK_ERROR',
        userMessage: 'Unable to connect. Please check your internet connection and try again.',
      };
    }

    const rawMsg = err instanceof Error ? err.message : '';
    if (
      rawMsg.includes('RNGoogleSignin') ||
      rawMsg.includes('TurboModuleRegistry') ||
      rawMsg.includes('configure')
    ) {
      return {
        status: 'error',
        errorCode: 'NATIVE_MODULE_UNAVAILABLE',
        userMessage:
          'Native Google Sign-In requires the LabSetu Android development or release build (not Expo Go).',
      };
    }
    if (
      rawMsg.toLowerCase().includes('no saved credential') ||
      rawMsg.toLowerCase().includes('no google account')
    ) {
      return {
        status: 'error',
        errorCode: 'NO_GOOGLE_ACCOUNT',
        userMessage: 'No Google account is signed in on this device. Please add one in Android Settings.',
      };
    }
    if (rawMsg.toLowerCase().includes('network') || rawMsg.toLowerCase().includes('internet')) {
      return {
        status: 'error',
        errorCode: 'NETWORK_ERROR',
        userMessage: 'Unable to connect. Please check your internet connection and try again.',
      };
    }

    console.error('[nativeGoogleAuth] Native sign-in error:', rawMsg);
    return {
      status: 'error',
      errorCode: 'GOOGLE_SIGNIN_FAILED',
      userMessage: 'Your account could not be verified with Google. Please try again or use Email OTP.',
    };
  } finally {
    signInInProgress = false;
  }
}
