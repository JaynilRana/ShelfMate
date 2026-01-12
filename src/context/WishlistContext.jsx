import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { db } from '../firebase';
import { doc, updateDoc, arrayUnion, arrayRemove, onSnapshot, getDoc, setDoc } from 'firebase/firestore';

const WishlistContext = createContext();

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};

export const WishlistProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  // Initialize or fetch user's wishlist
  useEffect(() => {
    if (!currentUser) {
      setWishlist([]);
      setLoading(false);
      return;
    }

    const userProfileRef = doc(db, 'userProfiles', currentUser.uid);

    // Subscribe to wishlist changes
    const unsubscribe = onSnapshot(userProfileRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setWishlist(data.wishlist || []);
      } else {
        // Initialize user profile if it doesn't exist
        setDoc(userProfileRef, {
          wishlist: [],
          wishlistCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }).catch(error => {
          console.error('Error initializing user profile:', error);
        });
      }
      setLoading(false);
    }, (error) => {
      console.error('Error fetching wishlist:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const isInWishlist = (bookId) => {
    return wishlist.some(item => item.id === bookId);
  };

  const addToWishlist = async (book) => {
    if (!currentUser) throw new Error('User must be logged in');
    if (isInWishlist(book.id)) return;

    const userProfileRef = doc(db, 'userProfiles', currentUser.uid);

    try {
      // Get current wishlist count
      const docSnap = await getDoc(userProfileRef);
      const currentCount = docSnap.exists() ? (docSnap.data().wishlistCount || 0) : 0;

      // Add book to wishlist and update count
      await updateDoc(userProfileRef, {
        wishlist: arrayUnion({
          id: book.id,
          title: book.title,
          author: book.author,
          coverImage: book.coverImage,
          averageRating: book.averageRating,
          addedAt: new Date().toISOString()
        }),
        wishlistCount: currentCount + 1,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error adding to wishlist:', error);
      throw error;
    }
  };

  const removeFromWishlist = async (bookId) => {
    if (!currentUser) throw new Error('User must be logged in');

    const bookToRemove = wishlist.find(item => item.id === bookId);
    if (!bookToRemove) return;

    const userProfileRef = doc(db, 'userProfiles', currentUser.uid);

    try {
      // Get current wishlist count
      const docSnap = await getDoc(userProfileRef);
      const currentCount = docSnap.exists() ? (docSnap.data().wishlistCount || 0) : 0;

      // Remove book from wishlist and update count
      await updateDoc(userProfileRef, {
        wishlist: arrayRemove(bookToRemove),
        wishlistCount: Math.max(currentCount - 1, 0),
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error removing from wishlist:', error);
      throw error;
    }
  };

  const value = {
    wishlist,
    loading,
    isInWishlist,
    addToWishlist,
    removeFromWishlist,
    wishlistCount: wishlist.length
  };

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}; 