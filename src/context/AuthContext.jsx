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
  collection,
  query,
  where,
  getDocs,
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
          // Primeiro acesso: cria o perfil sem preencher nome automaticamente,
          // garantindo que o modal "Coloque seu nome completo" abra imediatamente.
          const initialProfile = {
            uid: firebaseUser.uid,
            nome: '',
            hasChosenName: false,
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
              nome: '',
              hasChosenName: false,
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
    const newProfile = {
      uid: cred.user.uid,
      nome: cleanName,
      hasChosenName: true,
      email: cleanEmail,
      role: isDefaultAdmin ? 'admin' : 'guest',
      status: 'active',
      lgpdAccepted: true,
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), newProfile);
    setProfile(newProfile);
    return cred;
  };

  const loginWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const firebaseUser = cred.user;
    const emailLower = (firebaseUser.email || '').toLowerCase().trim();
    const isDefaultAdmin = ADMIN_EMAILS.includes(emailLower);
    const userRef = doc(db, 'users', firebaseUser.uid);

    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const firstTimeProfile = {
          uid: firebaseUser.uid,
          nome: '',
          hasChosenName: false,
          email: emailLower,
          role: isDefaultAdmin ? 'admin' : 'guest',
          status: 'active',
          lgpdAccepted: true,
          createdAt: serverTimestamp(),
        };
        await setDoc(userRef, firstTimeProfile);
        setProfile(firstTimeProfile);
      } else {
        const data = snap.data();
        setProfile({
          ...data,
          role: isDefaultAdmin ? 'admin' : data.role || 'guest',
        });
      }
    } catch {
      setProfile({
        uid: firebaseUser.uid,
        nome: '',
        hasChosenName: false,
        email: emailLower,
        role: isDefaultAdmin ? 'admin' : 'guest',
        status: 'active',
      });
    }

    return cred;
  };

  const resetPassword = async (email) => {
    return sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    return signOut(auth);
  };

  const saveChosenUsername = async (chosenName) => {
    if (!user) throw new Error('Faça login primeiro.');
    const cleanName = (chosenName || '').trim().replace(/\s+/g, ' ');
    if (cleanName.length < 3) {
      throw new Error('Por favor, coloque seu nome completo.');
    }

    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        nome: cleanName,
        hasChosenName: true,
        email: (user.email || '').toLowerCase().trim(),
        lgpdAccepted: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    setProfile((prev) => ({
      ...(prev || {}),
      uid: user.uid,
      nome: cleanName,
      hasChosenName: true,
    }));

    try {
      await updateProfile(user, { displayName: cleanName });
    } catch {
      // Silencioso caso updateProfile falhe
    }

    // Atualiza também o nome nas publicações anteriores deste usuário
    try {
      const qMine = query(collection(db, 'publications'), where('userId', '==', user.uid));
      const snap = await getDocs(qMine);
      const updates = snap.docs.map((d) =>
        updateDoc(doc(db, 'publications', d.id), { userName: cleanName })
      );
      await Promise.all(updates);
    } catch {
      // Silencioso
    }

    return cleanName;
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
  const hasChosenName = Boolean(
    profile &&
      typeof profile.nome === 'string' &&
      profile.nome.trim().length >= 3 &&
      profile.hasChosenName === true
  );
  const needsUsername = Boolean(user && !loading && profile !== null && !hasChosenName);
  const displayName = hasChosenName ? profile.nome.trim() : 'Coloque seu nome completo';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isBlocked,
        hasChosenName,
        needsUsername,
        displayName,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        saveChosenUsername,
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
