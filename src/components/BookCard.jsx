import { useState } from 'react';
import { StarIcon } from '@heroicons/react/24/solid';
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';
import { HeartIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const BookCard = ({ book, onClick, compact = false }) => {
  const { currentUser } = useAuth();
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  
  const isWishlisted = currentUser ? isInWishlist(book?.id) : false;

  const handleWishlistClick = async (e) => {
    e.preventDefault(); // Prevent the card click event
    e.stopPropagation(); // Prevent event bubbling
    
    if (!currentUser) {
      toast.error('Please sign in to add books to your wishlist', {
        duration: 3000,
        icon: '🔒',
        id: 'auth-toast' // Add unique ID for auth toast
      });
      // Redirect to login after a short delay
      setTimeout(() => {
        navigate('/login');
      }, 1000);
      return;
    }

    if (isLoading) return; // Prevent multiple clicks

    const toastId = `wishlist-${book.id}`; // Create a single toast ID for this book
    
    setIsLoading(true);
    try {
      if (isWishlisted) {
        await removeFromWishlist(book.id);
        toast.success('Removed from wishlist', { 
          id: toastId,
          duration: 2000
        });
      } else {
        await addToWishlist(book);
        toast.success('Added to wishlist', { 
          id: toastId,
          duration: 2000
        });
      }
    } catch (error) {
      console.error('Wishlist operation failed:', error);
      toast.error('Failed to update wishlist', { 
        id: toastId,
        duration: 3000
      });
    } finally {
      setIsLoading(false);
    }
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating || 0);
    const hasHalfStar = (rating || 0) % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <StarIcon key={i} className="h-4 w-4 text-yellow-400" />
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <StarIcon key={i} className="h-4 w-4 text-yellow-400" />
        );
      } else {
        stars.push(
          <StarOutlineIcon key={i} className="h-4 w-4 text-gray-300 dark:text-gray-600" />
        );
      }
    }
    return stars;
  };

  if (!book) return null;

  const coverImage = book.coverImage || 'https://via.placeholder.com/280x400?text=No+Cover';

  return (
    <div 
      onClick={onClick}
      className={`relative group bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-xl ${
        compact ? 'w-[180px]' : 'w-[220px]'
      }`}
    >
      <div className={`relative ${compact ? 'h-[270px]' : 'h-[330px]'}`}>
        <img
          src={coverImage}
          alt={book.title || 'Book cover'}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/200x300?text=No+Cover';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent transition-opacity duration-300">
          <div className="absolute bottom-0 left-0 right-0 p-4 space-y-2">
            <h3 className="text-white font-semibold text-lg line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              {book.title}
            </h3>
            <p className="text-gray-200 text-sm line-clamp-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              {book.author}
            </p>
            <div className="flex items-center justify-between">
              <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                {renderStars(book.averageRating)}
                <span className="ml-1 text-xs text-white">
                  ({(book.averageRating || 0).toFixed(1)})
                </span>
              </div>
              <button
                onClick={handleWishlistClick}
                disabled={isLoading}
                className={`p-1.5 rounded-full transition-all duration-300 ${
                  isLoading 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-white/20 hover:bg-white/30'
                }`}
                aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              >
                {isWishlisted ? (
                  <HeartSolidIcon className={`h-5 w-5 ${isLoading ? 'text-gray-500' : 'text-red-500'}`} />
                ) : (
                  <HeartIcon className={`h-5 w-5 ${isLoading ? 'text-gray-500' : 'text-white'}`} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="p-4 space-y-1">
        <h3 className={`font-semibold text-gray-900 dark:text-white line-clamp-2 ${
          compact ? 'text-sm' : 'text-base'
        }`}>
          {book.title || 'Untitled Book'}
        </h3>
        <p className={`text-gray-600 dark:text-gray-400 line-clamp-1 ${
          compact ? 'text-xs' : 'text-sm'
        }`}>
          {book.author || 'Unknown Author'}
        </p>
        <div className="flex items-center space-x-1">
          {renderStars(book.averageRating)}
          <span className="text-xs text-gray-500 dark:text-gray-400">
            ({(book.averageRating || 0).toFixed(1)})
          </span>
        </div>
      </div>
    </div>
  );
};

export default BookCard;