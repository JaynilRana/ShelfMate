import { useWishlist } from '../context/WishlistContext';
import { useNavigate } from 'react-router-dom';
import BookCard from '../components/BookCard';
import { HeartIcon } from '@heroicons/react/24/outline';

const WishlistPage = () => {
  const { wishlist, wishlistCount } = useWishlist();
  const navigate = useNavigate();

  const handleBookClick = (bookId) => {
    navigate(`/books/${bookId}`);
  };

  if (!wishlist || wishlist.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <HeartIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-600" />
            <h2 className="mt-2 text-lg font-medium text-gray-900 dark:text-white">No books in wishlist</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Start adding books to your wishlist by clicking the heart icon on any book.
            </p>
            <button
              onClick={() => navigate('/books')}
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
            >
              Browse Books
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            My Wishlist
            <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
              ({wishlistCount} {wishlistCount === 1 ? 'book' : 'books'})
            </span>
          </h1>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-8 sm:gap-10">
          {wishlist.map((book) => (
            <div key={book.id} className="flex justify-center">
              <BookCard
                book={book}
                onClick={() => handleBookClick(book.id)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WishlistPage; 