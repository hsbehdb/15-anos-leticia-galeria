import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  onSnapshot,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  ADMIN_EMAILS,
  MASTER_ADMIN_CODE,
  isFirebaseConfigured,
} from '../firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    let unsubscribeProfile = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(firebaseUser);
      const emailLower = (firebaseUser.email || '').toLowerCase().trim();
      const isDefaultAdmin = ADMIN_EMAILS.includes(emailLower);
      const userRef = doc(db, 'users', firebaseUser.uid);

      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initialProfile = {
            uid: firebaseUser.uid,
            nome: firebaseUser.displayName || emailLower.split('@')[0] || 'Convidado(a)',
            email: emailLower,
            role: isDefaultAdmin ? 'admin' : 'guest',
            status: 'active',
            lgpdAccepted: true,
            createdAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);
        } else if (isDefaultAdmin && snap.data().role !== 'admin') {
          await updateDoc(userRef, { role: 'admin' });
        }
      } catch (err) {
        console.error('Erro ao sincronizar perfil:', err);
      }

      unsubscribeProfile = onSnapshot(
        userRef,
        (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setProfile({
              ...data,
              role: isDefaultAdmin ? 'admin' : data.role || 'guest',
            });
          } else {
            setProfile({
              uid: firebaseUser.uid,
              nome: firebaseUser.displayName || 'Convidado(a)',
              email: emailLower,
              role: isDefaultAdmin ? 'admin' : 'guest',
              status: 'active',
            });
          }
          setLoading(false);
        },
        () => {
          setLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const loginWithEmail = async (email, password, remember = true) => {
    await setPersistence(
      auth,
      remember ? browserLocalPersistence : browserSessionPersistence
    );
    return signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerWithEmail = async ({ nome, email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = nome.trim();
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await updateProfile(cred.user, { displayName: cleanName });

    const isDefaultAdmin = ADMIN_EMAILS.includes(cleanEmail);
    await setDoc(doc(db, 'users', cred.user.uid), {
      uid: cred.user.uid,
      nome: cleanName,
      email: cleanEmail,
      role: isDefaultAdmin ? 'admin' : 'guest',
      status: 'active',
      lgpdAccepted: true,
      createdAt: serverTimestamp(),
    });
    return cred;
  };

  const loginWithGoogle = async () => {
    return signInWithPopup(auth, googleProvider);
  };

  const resetPassword = async (email) => {
    return sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    return signOut(auth);
  };

  const elevateToAdminWithCode = async (code) => {
    if (!user) throw new Error('Faça login primeiro.');
    if ((code || '').trim().toUpperCase() !== MASTER_ADMIN_CODE) {
      throw new Error('Código de organizador inválido.');
    }
    await updateDoc(doc(db, 'users', user.uid), { role: 'admin' });
    return true;
  };

  const isAdmin = profile?.role === 'admin';
  const isBlocked = profile?.status === 'blocked';
  const displayName =
    profile?.nome || user?.displayName || user?.email?.split('@')[0] || 'Convidado';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isBlocked,
        displayName,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        elevateToAdminWithCode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
