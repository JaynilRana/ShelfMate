import { useState } from 'react';
import { HeartIcon as HeartOutline } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid, StarIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import ReviewSection from './ReviewSection';
import toast from 'react-hot-toast';

const BookModal = ({ book, onClose }) => {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const { user } = useAuth();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const isWishlisted = book ? isInWishlist(book.id) : false;

  const handleWishlistClick = async () => {
    if (!user) {
      toast.error('Please sign in to add books to your wishlist');
      return;
    }

    try {
      if (isWishlisted) {
        await removeFromWishlist(book.id);
        toast.success('Removed from wishlist');
      } else {
        await addToWishlist(book);
        toast.success('Added to wishlist');
      }
    } catch (error) {
      console.error('Error updating wishlist:', error);
      toast.error('Failed to update wishlist');
    }
  };

  const renderStars = (rating) => {
    return [...Array(5)].map((_, index) => (
      <StarIcon
        key={index}
        className={`h-5 w-5 ${
          index < rating ? 'text-yellow-400' : 'text-gray-300'
        }`}
      />
    ));
  };

  if (!book) return null;

  const purchaseLinks = {
    amazon: `https://www.amazon.com/s?k=${encodeURIComponent(book.title + ' ' + book.author)}`,
    flipkart: `https://www.flipkart.com/search?q=${encodeURIComponent(book.title + ' ' + book.author)}`
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <XMarkIcon className="h-6 w-6" />
        </button>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Book Cover and Actions */}
            <div className="space-y-4">
              <img
                src={book.coverImage || 'https://via.placeholder.com/280x400?text=No+Cover'}
                alt={book.title}
                className="w-full rounded-lg shadow-lg"
              />
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  {renderStars(book.averageRating || 0)}
                  <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                    ({(book.averageRating || 0).toFixed(1)})
                  </span>
                </div>
                <button
                  onClick={handleWishlistClick}
                  className={`p-2 rounded-full transition-colors ${
                    isWishlisted
                      ? 'text-red-500 hover:text-red-600'
                      : 'text-gray-400 hover:text-gray-500'
                  }`}
                >
                  {isWishlisted ? <HeartSolid className="h-6 w-6" /> : <HeartOutline className="h-6 w-6" />}
                </button>
              </div>
            </div>

            {/* Book Details */}
            <div className="md:col-span-2 space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{book.title}</h2>
                <p className="text-lg text-gray-600 dark:text-gray-300">{book.author}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {book.genres?.map((genre) => (
                  <span
                    key={genre}
                    className="px-3 py-1 bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200 rounded-full text-sm"
                  >
                    {genre}
                  </span>
                ))}
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Summary</h3>
                <p className="text-gray-600 dark:text-gray-300">{book.description || 'No description available.'}</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Book Details</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Publisher</p>
                    <p className="font-medium">{book.publisher || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Published Date</p>
                    <p className="font-medium">{book.publishedDate || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Pages</p>
                    <p className="font-medium">{book.pageCount || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Language</p>
                    <p className="font-medium">{book.language || 'Unknown'}</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Purchase Options</h3>
                <div className="flex gap-4">
                  <a
                    href={purchaseLinks.amazon}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                  >
                    Buy on Amazon
                  </a>
                  <a
                    href={purchaseLinks.flipkart}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    Buy on Flipkart
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Reviews Section */}
          <div className="mt-8 border-t border-gray-200 dark:border-gray-700 pt-6">
            <ReviewSection bookId={book.id} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookModal;