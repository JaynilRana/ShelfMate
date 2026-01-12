import { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import ReviewSection from './ReviewSection';
import { getBookWithCache } from '../services/bookService';
import { transformGoogleBook } from '../utils/bookTransformers';
import toast from 'react-hot-toast';

const BookDetails = ({ bookId, onClose }) => {
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();

  useEffect(() => {
    fetchBookDetails();
  }, [bookId]);

  const fetchBookDetails = async () => {
    try {
      // First try to get from Firestore cache
      const cachedBook = await getBookWithCache(bookId);
      
      if (cachedBook) {
        setBook(cachedBook);
      } else {
        // If not in cache, fetch from Google Books API
        const apiBook = await getBookWithCache(bookId);
        if (apiBook) {
          setBook(apiBook);
        } else {
          toast.error('Book not found');
          onClose();
        }
      }
    } catch (error) {
      console.error('Error fetching book details:', error);
      toast.error('Failed to load book details');
    } finally {
      setLoading(false);
    }
  };

  const handleWishlistToggle = async () => {
    if (!user) {
      toast.error('Please sign in to add books to your wishlist');
      return;
    }

    try {
      if (isInWishlist(book.id)) {
        await removeFromWishlist(book.id);
        toast.success('Removed from wishlist');
      } else {
        await addToWishlist(book);
        toast.success('Added to wishlist');
      }
    } catch (error) {
      console.error('Error toggling wishlist:', error);
      toast.error('Failed to update wishlist');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  if (!book) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {book.title}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Book Cover */}
            <div className="flex justify-center">
              <img
                src={book.coverImage || '/placeholder-book.png'}
                alt={book.title}
                className="w-64 h-96 object-cover rounded-lg shadow-lg"
              />
            </div>

            {/* Book Details */}
            <div className="md:col-span-2 space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {book.author}
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {book.publisher} • {book.publishedDate?.substring(0, 4)}
                </p>
              </div>

              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <span className="ml-1 text-gray-600 dark:text-gray-400">
                    {book.averageRating?.toFixed(1) || 'No ratings'} ({book.ratingsCount || 0} ratings)
                  </span>
                </div>
                <button
                  onClick={handleWishlistToggle}
                  className={`flex items-center space-x-1 px-4 py-2 rounded-full ${
                    isInWishlist(book.id)
                      ? 'bg-teal-100 text-teal-600 dark:bg-teal-900 dark:text-teal-300'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                  }`}
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
                  </svg>
                  <span>{isInWishlist(book.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}</span>
                </button>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">Genres</h4>
                <div className="flex flex-wrap gap-2 mt-1">
                  {book.genres?.map((genre) => (
                    <span
                      key={genre}
                      className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full text-sm"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">Description</h4>
                <p className="mt-1 text-gray-600 dark:text-gray-400">
                  {book.description || 'No description available.'}
                </p>
              </div>

              {book.purchaseLinks && book.purchaseLinks.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">Purchase Links</h4>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {book.purchaseLinks.map((link) => (
                      <a
                        key={link.store}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-teal-500 text-white rounded-full text-sm hover:bg-teal-600 transition-colors"
                      >
                        {link.store}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Reviews Section */}
          <div className="mt-8">
            <ReviewSection bookId={book.id} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookDetails; 