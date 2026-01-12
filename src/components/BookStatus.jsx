import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { BookmarkIcon, BookOpenIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon } from '@heroicons/react/24/solid';

const BookStatus = ({ bookId, book }) => {
  const { user } = useAuth();
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchStatus();
    } else {
      setIsLoading(false);
    }
  }, [user, bookId]);

  const fetchStatus = async () => {
    try {
      const statusDoc = await getDoc(doc(db, 'userBooks', `${user.uid}_${bookId}`));
      if (statusDoc.exists()) {
        setStatus(statusDoc.data().status);
      }
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching book status:', error);
      setIsLoading(false);
    }
  };

  const updateStatus = async (newStatus) => {
    if (!user) return;

    try {
      const userBookRef = doc(db, 'userBooks', `${user.uid}_${bookId}`);
      if (newStatus === null) {
        await deleteDoc(userBookRef);
      } else {
        await setDoc(userBookRef, {
          userId: user.uid,
          bookId,
          status: newStatus,
          book: {
            id: book.id,
            title: book.title,
            author: book.author,
            coverImage: book.coverImage,
            genre: book.genre
          },
          updatedAt: new Date()
        });
      }
      setStatus(newStatus);
    } catch (error) {
      console.error('Error updating book status:', error);
    }
  };

  if (isLoading) {
    return <div className="animate-pulse h-10 bg-gray-200 dark:bg-gray-700 rounded-md"></div>;
  }

  if (!user) {
    return (
      <div className="text-sm text-gray-500 dark:text-gray-400">
        Please log in to manage your reading status
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-4">
      <button
        onClick={() => updateStatus(status === 'wishlist' ? null : 'wishlist')}
        className={`flex items-center space-x-2 px-3 py-2 rounded-md ${
          status === 'wishlist'
            ? 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200'
            : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
        }`}
      >
        {status === 'wishlist' ? (
          <BookmarkSolidIcon className="h-5 w-5" />
        ) : (
          <BookmarkIcon className="h-5 w-5" />
        )}
        <span>Wishlist</span>
      </button>

      <button
        onClick={() => updateStatus(status === 'reading' ? null : 'reading')}
        className={`flex items-center space-x-2 px-3 py-2 rounded-md ${
          status === 'reading'
            ? 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200'
            : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
        }`}
      >
        <BookOpenIcon className="h-5 w-5" />
        <span>Reading</span>
      </button>

      <button
        onClick={() => updateStatus(status === 'finished' ? null : 'finished')}
        className={`flex items-center space-x-2 px-3 py-2 rounded-md ${
          status === 'finished'
            ? 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200'
            : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
        }`}
      >
        <CheckCircleIcon className="h-5 w-5" />
        <span>Finished</span>
      </button>
    </div>
  );
};

export default BookStatus; 