import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../../firebase';
import {
  ADMIN_LOGOUT_STORAGE_KEY,
  evaluateAdminAuthorization,
  mapAuthErrorMessage,
  type AdminUserProfile,
} from '../utils/adminAuthVerification';

export type { AdminUserProfile };

interface AdminAuthContextValue {
  currentUser: User | null;
  adminProfile: AdminUserProfile | null;
  isAuthorized: boolean;
  role: string | null;
  loading: boolean;
  authError: string;
  login: (email: string, password: string) => Promise<AdminUserProfile>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

async function verifyAdminClaimsAndDoc(
  user: User,
  forceRefreshToken = true
): Promise<{ authorized: true; profile: AdminUserProfile } | { authorized: false; reason: string }> {
  const tokenResult = await user.getIdTokenResult(forceRefreshToken);
  const claims = (tokenResult?.claims || {}) as Record<string, unknown>;

  let adminDocExists = false;
  let adminDocData: Record<string, unknown> | null = null;
  let adminDocReadErrorCode: string | null = null;

  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists()) {
      adminDocExists = true;
      adminDocData = (adminSnap.data() || {}) as Record<string, unknown>;
    }
  } catch (err) {
    adminDocReadErrorCode = (err as { code?: string })?.code || 'unknown';
  }

  const outcome = evaluateAdminAuthorization({
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    claims,
    adminDocExists,
    adminDocData,
    adminDocReadErrorCode,
  });

  if (!outcome.authorized && !adminDocExists) {
    const project = FIREBASE_PROJECT_ID || 'prime-housing-72330';
    const databaseId = FIRESTORE_DATABASE_ID || '(default)';
    return {
      authorized: false,
      reason: `${outcome.reason} Signed-in UID: ${user.uid} | Project: ${project} | Database: ${databaseId}. Create document admins/${user.uid} with role "admin" or "editor" and active: true.`,
    };
  }

  return outcome;
}

function broadcastCrossTabLogout() {
  try {
    window.localStorage.setItem(ADMIN_LOGOUT_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage unavailability
  }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const lastFocusVerifyRef = useRef(0);

  const forceClearUnauthorized = useCallback(async (message: string) => {
    await signOut(auth).catch(() => undefined);
    setCurrentUser(null);
    setAdminProfile(null);
    setAuthError(message);
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        setCurrentUser(null);
        setAdminProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const verification = await verifyAdminClaimsAndDoc(user, true);
        if (!active) return;

        if (!verification.authorized) {
          await forceClearUnauthorized(verification.reason);
        } else {
          setCurrentUser(user);
          setAdminProfile(verification.profile);
          setAuthError('');
        }
      } catch (err) {
        console.error('[AdminAuth:verify]', err);
        if (!active) return;
        await forceClearUnauthorized('Unable to verify administrator session. Please sign in again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [forceClearUnauthorized]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === ADMIN_LOGOUT_STORAGE_KEY && event.newValue) {
        void forceClearUnauthorized('');
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      const user = auth.currentUser;
      if (!user) return;
      const now = Date.now();
      if (now - lastFocusVerifyRef.current < 15000) return;
      lastFocusVerifyRef.current = now;

      void verifyAdminClaimsAndDoc(user, true)
        .then((verification) => {
          if (!verification.authorized) {
            return forceClearUnauthorized(verification.reason);
          }
          setCurrentUser(user);
          setAdminProfile(verification.profile);
          return undefined;
        })
        .catch(() => forceClearUnauthorized('Administrator session expired. Please sign in again.'));
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [forceClearUnauthorized]);

  const login = async (emailInput: string, passwordInput: string): Promise<AdminUserProfile> => {
    setAuthError('');
    const email = (emailInput || '').trim().toLowerCase();
    const password = passwordInput || '';

    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const verification = await verifyAdminClaimsAndDoc(credential.user, true);
      if (!verification.authorized) {
        await signOut(auth).catch(() => undefined);
        setCurrentUser(null);
        setAdminProfile(null);
        throw new Error(verification.reason);
      }
      setCurrentUser(credential.user);
      setAdminProfile(verification.profile);
      return verification.profile;
    } catch (error) {
      const friendly = mapAuthErrorMessage(error);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      broadcastCrossTabLogout();
      setCurrentUser(null);
      setAdminProfile(null);
      setAuthError('');
    } finally {
      setLoading(false);
    }
  };

  const isAuthorized = Boolean(
    currentUser &&
      adminProfile &&
      currentUser.uid === adminProfile.uid
  );

  return (
    <AdminAuthContext.Provider
      value={{
        currentUser,
        adminProfile,
        isAuthorized,
        role: isAuthorized ? adminProfile?.role || null : null,
        loading,
        authError,
        login,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
