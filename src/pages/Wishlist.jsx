import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { BookmarkIcon, BookOpenIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

const Wishlist = () => {
  const { user } = useAuth();
  const [userBooks, setUserBooks] = useState({
    wishlist: [],
    reading: [],
    finished: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchUserBooks();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchUserBooks = async () => {
    try {
      const q = query(
        collection(db, 'userBooks'),
        where('userId', '==', user.uid)
      );
      const querySnapshot = await getDocs(q);
      const books = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      setUserBooks({
        wishlist: books.filter(book => book.status === 'wishlist'),
        reading: books.filter(book => book.status === 'reading'),
        finished: books.filter(book => book.status === 'finished')
      });
    } catch (error) {
      console.error('Error fetching user books:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white">
              Please log in to view your reading list
            </h2>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-8">
            {[1, 2, 3].map((section) => (
              <div key={section}>
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4"></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((book) => (
                    <div key={book} className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
                      <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const BookList = ({ books, icon: Icon, title }) => (
    <div>
      <div className="flex items-center space-x-2 mb-6">
        <Icon className="h-6 w-6 text-teal-500" />
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
      </div>
      {books.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">No books in this list</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {books.map((book) => (
            <Link
              key={book.id}
              to={`/books/${book.book.id}`}
              className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden hover:shadow-lg transition-shadow duration-200"
            >
              <img
                src={book.book.coverImage}
                alt={book.book.title}
                className="w-full h-48 object-cover"
              />
              <div className="p-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {book.book.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {book.book.author}
                </p>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200 mt-2">
                  {book.book.genre}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-8">
          My Reading List
        </h1>
        <div className="space-y-12">
          <BookList
            books={userBooks.wishlist}
            icon={BookmarkIcon}
            title="Wishlist"
          />
          <BookList
            books={userBooks.reading}
            icon={BookOpenIcon}
            title="Currently Reading"
          />
          <BookList
            books={userBooks.finished}
            icon={CheckCircleIcon}
            title="Finished Books"
          />
        </div>
      </div>
    </div>
  );
};

export default Wishlist; 