/**
 * Session-scoped consent store for audio recording data storage.
 *
 * Consent is stored ONLY in memory (never AsyncStorage).
 * When the user logs out, the module is never reset by the app restart —
 * but since a new JS bundle context is created on fresh login, the module
 * singleton resets automatically. We also expose a `reset()` method that
 * the auth flow can call on logout.
 */

type ConsentState = 'UNKNOWN' | 'GRANTED' | 'DENIED';

let _consent: ConsentState = 'UNKNOWN';
let _remembered: boolean = false;

export const consentStore = {
  /** Current consent decision for this session */
  get consent(): ConsentState {
    return _consent;
  },

  /** Whether the user chose to remember their answer for this session */
  get remembered(): boolean {
    return _remembered;
  },

  /** Whether we need to show the consent dialog */
  get needsPrompt(): boolean {
    return _consent === 'UNKNOWN' || !_remembered;
  },

  /** Call when the user makes a decision */
  setConsent(granted: boolean, rememberForSession: boolean): void {
    _consent = granted ? 'GRANTED' : 'DENIED';
    _remembered = rememberForSession;
  },

  /** Reset on logout — call this in your auth logout handler */
  reset(): void {
    _consent = 'UNKNOWN';
    _remembered = false;
  },
};
