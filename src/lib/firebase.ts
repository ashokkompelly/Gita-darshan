import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  getDocs,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AudioVoiceId } from '../data/audioVoices';
import {
  MAX_DISPLAY_NAME_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_PHOTO_URL_LENGTH,
  sanitizeBookmarkNote,
  calculateStreak,
  formatLocalDateKey,
  type LanguageCode,
} from '../utils/gitaLogic';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

// Run startup connectivity probe
void testConnection();

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  preferredLanguage: LanguageCode;
  audioVoice?: AudioVoiceId;
  darkMode: boolean;
  currentStreak: number;
  longestStreak: number;
  lastReadDate: string;
  totalVersesRead: number;
  lastChapter: number;
  lastVerse: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface BookmarkDoc {
  userId: string;
  verseId: string;
  chapter: number;
  verse: number;
  note: string;
  savedAt?: Timestamp;
  updatedAt?: Timestamp;
}

const googleProvider = new GoogleAuthProvider();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function ensureUserProfile(
  user: User,
  defaults: { preferredLanguage: LanguageCode; audioVoice: AudioVoiceId; darkMode: boolean; chapter: number; verse: number },
): Promise<UserProfileDoc> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfileDoc;
    }

    const displayName = (user.displayName || 'Seeker').trim().slice(0, MAX_DISPLAY_NAME_LENGTH);
    const email = (user.email || '').trim().slice(0, MAX_EMAIL_LENGTH);
    const profilePayload: Record<string, unknown> = {
      uid: user.uid,
      displayName: displayName || 'Seeker',
      email: email || 'user@example.com',
      preferredLanguage: defaults.preferredLanguage,
      audioVoice: defaults.audioVoice,
      darkMode: defaults.darkMode,
      currentStreak: 0,
      longestStreak: 0,
      lastReadDate: '',
      totalVersesRead: 0,
      lastChapter: defaults.chapter,
      lastVerse: defaults.verse,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL) {
      profilePayload.photoURL = user.photoURL.slice(0, MAX_PHOTO_URL_LENGTH);
    }

    await setDoc(ref, profilePayload);
    return {
      uid: user.uid,
      displayName: displayName || 'Seeker',
      email: email || 'user@example.com',
      photoURL: user.photoURL ? user.photoURL.slice(0, MAX_PHOTO_URL_LENGTH) : undefined,
      preferredLanguage: defaults.preferredLanguage,
      audioVoice: defaults.audioVoice,
      darkMode: defaults.darkMode,
      currentStreak: 0,
      longestStreak: 0,
      lastReadDate: '',
      totalVersesRead: 0,
      lastChapter: defaults.chapter,
      lastVerse: defaults.verse,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  patch: Partial<Pick<UserProfileDoc, 'preferredLanguage' | 'audioVoice' | 'darkMode' | 'lastChapter' | 'lastVerse'>>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserProgressIds(uid: string): Promise<Set<string>> {
  const path = `users/${uid}/progress`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(700));
    const snap = await getDocs(q);
    const ids = new Set<string>();
    snap.forEach((d) => {
      ids.add(d.id);
    });
    return ids;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserBookmarks(uid: string): Promise<BookmarkDoc[]> {
  const path = `users/${uid}/bookmarks`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(200));
    const snap = await getDocs(q);
    const items: BookmarkDoc[] = [];
    snap.forEach((d) => {
      items.push(d.data() as BookmarkDoc);
    });
    return items.sort((a, b) => a.chapter - b.chapter || a.verse - b.verse);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markVerseReadRemote(
  uid: string,
  chapter: number,
  verse: number,
  currentProfile: UserProfileDoc,
  nextTotalCount: number,
): Promise<{ currentStreak: number; longestStreak: number; lastReadDate: string; totalVersesRead: number }> {
  const verseId = `${chapter}_${verse}`;
  const progressPath = `users/${uid}/progress/${verseId}`;
  const todayKey = formatLocalDateKey(new Date());
  const streak = calculateStreak(
    currentProfile.lastReadDate,
    currentProfile.currentStreak,
    currentProfile.longestStreak,
    todayKey,
  );
  const clampedTotal = Math.max(0, Math.min(700, nextTotalCount));

  try {
    await setDoc(doc(db, 'users', uid, 'progress', verseId), {
      userId: uid,
      verseId,
      chapter,
      verse,
      readAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, progressPath);
  }

  const profilePath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      lastReadDate: streak.lastReadDate,
      totalVersesRead: clampedTotal,
      lastChapter: chapter,
      lastVerse: verse,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }

  return {
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    lastReadDate: streak.lastReadDate,
    totalVersesRead: clampedTotal,
  };
}

export async function unmarkVerseReadRemote(
  uid: string,
  chapter: number,
  verse: number,
  nextTotalCount: number,
): Promise<void> {
  const verseId = `${chapter}_${verse}`;
  const progressPath = `users/${uid}/progress/${verseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'progress', verseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, progressPath);
  }

  const profilePath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      totalVersesRead: Math.max(0, Math.min(700, nextTotalCount)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export async function upsertBookmarkRemote(
  uid: string,
  chapter: number,
  verse: number,
  note: string,
  alreadyExists: boolean,
): Promise<void> {
  const verseId = `${chapter}_${verse}`;
  const path = `users/${uid}/bookmarks/${verseId}`;
  const cleanNote = sanitizeBookmarkNote(note);
  try {
    if (alreadyExists) {
      await updateDoc(doc(db, 'users', uid, 'bookmarks', verseId), {
        note: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid, 'bookmarks', verseId), {
        userId: uid,
        verseId,
        chapter,
        verse,
        note: cleanNote,
        savedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      alreadyExists ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function deleteBookmarkRemote(uid: string, chapter: number, verse: number): Promise<void> {
  const verseId = `${chapter}_${verse}`;
  const path = `users/${uid}/bookmarks/${verseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', verseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
