import test from 'node:test';
import assert from 'node:assert/strict';
import { getGoogleSignInErrorMessage } from './authErrors.ts';

const copy = { signInClosed: 'Localized popup closed.', signInFailed: 'Localized sign-in failure.' };

test('explains the exact unauthorized hostname during local development', () => {
  for (const hostname of ['localhost', '127.0.0.1']) {
    const message = getGoogleSignInErrorMessage({ code: 'auth/unauthorized-domain' }, copy, hostname, true);
    assert.ok(message.includes(`Add ${hostname} in Firebase Console > Authentication > Settings > Authorized domains`));
    assert.ok(message.includes('(auth/unauthorized-domain)'));
  }
});

test('uses localized text for closed and cancelled popup requests', () => {
  for (const code of ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']) {
    for (const isDevelopment of [true, false]) {
      assert.equal(getGoogleSignInErrorMessage({ code }, copy, 'localhost', isDevelopment), copy.signInClosed);
    }
  }
});

test('gives actionable development guidance for common sign-in blockers', () => {
  const expectedGuidance = {
    'auth/operation-not-allowed': 'Enable Google',
    'auth/popup-blocked': 'Allow popups',
    'auth/invalid-api-key': 'firebase-applet-config.json',
    'auth/app-not-authorized': 'API key restrictions',
    'auth/network-request-failed': 'internet connection',
    'auth/web-storage-unsupported': 'Allow browser storage',
  };
  for (const [code, guidance] of Object.entries(expectedGuidance)) {
    assert.ok(getGoogleSignInErrorMessage({ code }, copy, 'localhost', true).includes(guidance));
  }
});

test('production shows only localized failure and a sanitized code', () => {
  const error = {
    code: 'auth/unauthorized-domain',
    message: 'Private user@example.com token=secret provider detail',
  };
  assert.equal(
    getGoogleSignInErrorMessage(error, copy, 'localhost', false),
    `${copy.signInFailed} (auth/unauthorized-domain)`,
  );
});

test('does not show arbitrary error text, malformed codes, or hostnames', () => {
  const privateText = 'Private user@example.com token=secret';
  for (const error of [new Error(privateText), { message: privateText }, { code: privateText }, privateText, null]) {
    assert.equal(getGoogleSignInErrorMessage(error, copy, 'localhost', true), copy.signInFailed);
  }
  const message = getGoogleSignInErrorMessage(
    { code: 'auth/unauthorized-domain' }, copy, privateText, true,
  );
  assert.ok(message.includes('Add this hostname'));
  assert.ok(!message.includes(privateText));
});

test('can recover only a constrained Firebase code from a standard Error', () => {
  assert.equal(
    getGoogleSignInErrorMessage(new Error('Firebase: Error (auth/network-request-failed). Private token=secret'), copy, 'localhost', false),
    `${copy.signInFailed} (auth/network-request-failed)`,
  );
  assert.equal(
    getGoogleSignInErrorMessage(new Error('Firebase: Error (auth/user@example.com).'), copy, 'localhost', false),
    copy.signInFailed,
  );
});

test('prefers a valid code property and safely handles unknown auth codes', () => {
  const error = Object.assign(new Error('Firebase: Error (auth/unauthorized-domain).'), { code: 'auth/popup-blocked' });
  assert.equal(getGoogleSignInErrorMessage(error, copy, 'localhost', false), `${copy.signInFailed} (auth/popup-blocked)`);
  assert.equal(
    getGoogleSignInErrorMessage({ code: 'auth/something-new', message: 'secret' }, copy, 'localhost', true),
    `${copy.signInFailed} (auth/something-new)`,
  );
});
