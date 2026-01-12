import { createContext, useContext, useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function signup(email, password, displayName) {
    try {
      // Create auth user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Update display name
      await updateProfile(user, { displayName });

      // Initialize user profile in Firestore with all data in a single document
      const userProfileRef = doc(db, 'userProfiles', user.uid);
      const profileSnapshot = await getDoc(userProfileRef);

      if (!profileSnapshot.exists()) {
        await setDoc(userProfileRef, {
          uid: user.uid,
          email: user.email,
          displayName: displayName,
          photoURL: '',
          bio: '',
          books: [],
          bookshelves: [],
          ratings: [],
          reviews: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }

      return user;
    } catch (error) {
      console.error('Error in signup:', error);
      throw error;
    }
  }

  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  function logout() {
    return signOut(auth);
  }

  async function updateUserProfile(updates) {
    if (!currentUser) throw new Error('No user logged in');

    try {
      // Update auth profile if display name or photo URL is provided
      if (updates.displayName || updates.photoURL) {
        await updateProfile(currentUser, {
          displayName: updates.displayName,
          photoURL: updates.photoURL
        });
      }

      // Update Firestore profile
      const userProfileRef = doc(db, 'userProfiles', currentUser.uid);
      await setDoc(userProfileRef, {
        ...updates,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Check if user profile exists in Firestore
        const userProfileRef = doc(db, 'userProfiles', user.uid);
        const profileSnapshot = await getDoc(userProfileRef);

        // Create profile if it doesn't exist
        if (!profileSnapshot.exists()) {
          await setDoc(userProfileRef, {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || '',
            photoURL: user.photoURL || '',
            bio: '',
            books: [],
            bookshelves: [],
            ratings: [],
            reviews: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        }
      }
      setCurrentUser(user);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    signup,
    login,
    logout,
    updateUserProfile,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}