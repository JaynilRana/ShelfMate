import axios from 'axios';
import { collection, doc, getDoc, getDocs, query, where, orderBy, limit as firestoreLimit, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { transformGoogleBook } from '../utils/bookTransformers';

// Google Books API endpoint
const GOOGLE_BOOKS_API = 'https://www.googleapis.com/books/v1/volumes';

/**
 * Search for books using the Google Books API
 * @param {string} query - The search query
 * @param {number} maxResults - Maximum number of results to return
 * @returns {Promise<Array>} - Array of book objects
 */
export const searchBooks = async (query, maxResults = 20) => {
  try {
    console.log('Searching with query:', query);
    console.log('API Key:', import.meta.env.VITE_GOOGLE_BOOKS_API_KEY ? 'Present' : 'Missing');
    
    if (!import.meta.env.VITE_GOOGLE_BOOKS_API_KEY) {
      throw new Error('Google Books API key is missing');
    }

    const response = await axios.get(GOOGLE_BOOKS_API, {
      params: {
        q: query,
        maxResults,
        key: import.meta.env.VITE_GOOGLE_BOOKS_API_KEY,
        langRestrict: 'en',
        printType: 'books'
      }
    });

    if (!response.data) {
      throw new Error('No data received from Google Books API');
    }

    console.log('API Response:', response.data);
    
    // Handle case where no items are found
    if (!response.data.items) {
      console.log('No books found for query:', query);
      return [];
    }

    return response.data.items;
  } catch (error) {
    console.error('Error searching books:', error.message);
    if (error.response) {
      console.error('API Error Details:', error.response.data);
    }
    throw new Error(error.response?.data?.error?.message || 'Failed to search books');
  }
};

/**
 * Get detailed information about a specific book from the Google Books API
 * @param {string} bookId - The Google Books ID
 * @returns {Promise<Object|null>} - Book details or null if not found
 */
export const getBookDetails = async (bookId) => {
  try {
    const response = await axios.get(`${GOOGLE_BOOKS_API}/${bookId}`, {
      params: {
        key: import.meta.env.VITE_GOOGLE_BOOKS_API_KEY
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error getting book details:', error);
    throw error;
  }
};

/**
 * Cache a book in Firestore
 * @param {Object} book - The book data to cache
 * @returns {Promise<boolean>} - True if newly cached, false if already exists
 */
export const cacheBook = async (book) => {
  try {
    const bookRef = doc(db, 'books', book.id);
    const bookDoc = await getDoc(bookRef);

    if (bookDoc.exists()) {
      // Update existing book
      await updateDoc(bookRef, {
        accessCount: (bookDoc.data().accessCount || 0) + 1,
        lastAccessed: new Date().toISOString()
      });
    } else {
      // Add new book
      await setDoc(bookRef, {
        ...book,
        accessCount: 1,
        lastAccessed: new Date().toISOString(),
        createdAt: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('Error caching book:', error);
    throw error;
  }
};

/**
 * Get a book from Firestore cache or fetch from API if not cached
 * @param {string} bookId - The Google Books ID
 * @returns {Promise<Object|null>} - Book data or null if not found
 */
export const getBookWithCache = async (bookId) => {
  try {
    // First try to get from Firestore cache
    const bookRef = doc(db, 'books', bookId);
    const bookDoc = await getDoc(bookRef);

    if (bookDoc.exists()) {
      // Update access count
      await updateDoc(bookRef, {
        accessCount: (bookDoc.data().accessCount || 0) + 1,
        lastAccessed: new Date().toISOString()
      });
      return { id: bookDoc.id, ...bookDoc.data() };
    }

    // If not in cache, fetch from Google Books API
    const bookData = await getBookDetails(bookId);
    if (!bookData) return null;

    // Transform and cache the book
    const transformedBook = transformGoogleBook(bookData);
    await cacheBook(transformedBook);
    return transformedBook;
  } catch (error) {
    console.error('Error getting book with cache:', error);
    throw error;
  }
};

/**
 * Search for books in Firestore cache
 * @param {Object} filters - Search filters
 * @returns {Promise<Array>} - Array of book objects
 */
export const searchCachedBooks = async (filters = {}) => {
  try {
    const booksRef = collection(db, 'books');
    let q = query(booksRef);

    // Apply filters
    if (filters.genre) {
      q = query(q, where('genres', 'array-contains', filters.genre.toLowerCase()));
    }
    if (filters.author) {
      q = query(q, where('author', '==', filters.author));
    }

    // Order by access count to get popular books
    q = query(q, orderBy('accessCount', 'desc'), firestoreLimit(20));

    const querySnapshot = await getDocs(q);
    const books = [];
    querySnapshot.forEach((doc) => {
      books.push({ id: doc.id, ...doc.data() });
    });

    return books;
  } catch (error) {
    console.error('Error searching cached books:', error);
    throw error;
  }
};

/**
 * Get popular books based on access count
 * @param {number} limitCount - Maximum number of books to return
 * @returns {Promise<Array>} - Array of popular book objects
 */
export const getPopularBooks = async (limitCount = 10) => {
  try {
    const booksRef = collection(db, 'books');
    const q = query(
      booksRef, 
      orderBy('accessCount', 'desc'), 
      firestoreLimit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    
    const books = [];
    querySnapshot.forEach((doc) => {
      books.push({ id: doc.id, ...doc.data() });
    });

    return books;
  } catch (error) {
    console.error('Error getting popular books:', error);
    throw error;
  }
}; 