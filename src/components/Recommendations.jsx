import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import BookCard from './BookCard';

const Recommendations = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchRecommendations = async () => {
      if (!user) return;

      try {
        // Get user's recent reviews and ratings
        const reviewsRef = collection(db, 'reviews');
        const userReviewsQuery = query(
          reviewsRef,
          where('userId', '==', user.uid),
          orderBy('rating', 'desc'),
          limit(5)
        );
        const userReviews = await getDocs(userReviewsQuery);
        
        // Get user's wishlist
        const wishlistRef = collection(db, 'wishlists');
        const userWishlistQuery = query(
          wishlistRef,
          where('userId', '==', user.uid)
        );
        const userWishlist = await getDocs(userWishlistQuery);

        // Get books with similar genres
        const booksRef = collection(db, 'books');
        const recommendedBooks = [];
        
        // Add books from user's highly rated reviews
        userReviews.forEach(review => {
          if (review.data().rating >= 4) {
            recommendedBooks.push(review.data().bookId);
          }
        });

        // Add books from wishlist
        userWishlist.forEach(item => {
          recommendedBooks.push(item.data().bookId);
        });

        // Get similar books based on genres
        const similarBooksQuery = query(
          booksRef,
          where('genres', 'array-contains-any', ['Fiction', 'Non-Fiction']), // Example genres
          limit(10)
        );
        const similarBooks = await getDocs(similarBooksQuery);
        
        similarBooks.forEach(book => {
          if (!recommendedBooks.includes(book.id)) {
            recommendedBooks.push(book.id);
          }
        });

        setRecommendations(recommendedBooks);
      } catch (error) {
        console.error('Error fetching recommendations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [user]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  if (!recommendations.length) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600 dark:text-gray-400">
          No recommendations available yet. Start reviewing books to get personalized recommendations!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
        Recommended For You
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {recommendations.map((bookId) => (
          <BookCard key={bookId} bookId={bookId} />
        ))}
      </div>
    </div>
  );
};

export default Recommendations; 