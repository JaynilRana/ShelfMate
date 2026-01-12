import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import BookCarousel from '../components/BookCarousel';
import Recommendations from '../components/Recommendations';
import BookModal from '../components/BookModal';
import { getPopularBooks } from '../services/bookService';
import { seedInitialBooks } from '../utils/seedBooks';
import toast from 'react-hot-toast';
import libraryBg from '../assets/library-bg.png';

const Home = () => {
  const [popularBooks, setPopularBooks] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPopularBooks();
  }, []);

  const fetchPopularBooks = async () => {
    try {
      setLoading(true);
      const books = await getPopularBooks(10);
      
      if (!books || books.length === 0) {
        console.log('No books found, seeding initial data...');
        await seedInitialBooks();
        const seededBooks = await getPopularBooks(10);
        if (seededBooks && seededBooks.length > 0) {
          setPopularBooks(seededBooks);
        } else {
          console.error('Failed to seed and fetch books');
          toast.error('Failed to load books. Please try again later.');
        }
      } else {
        console.log('Found existing books:', books.length);
        setPopularBooks(books);
      }
    } catch (error) {
      console.error('Error fetching popular books:', error);
      // Try seeding if there's an error (might be due to empty database)
      try {
        await seedInitialBooks();
        const seededBooks = await getPopularBooks(10);
        if (seededBooks && seededBooks.length > 0) {
          setPopularBooks(seededBooks);
        }
      } catch (seedError) {
        console.error('Error seeding books:', seedError);
        toast.error('Failed to load books. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Hero Section with Background */}
      <div 
        className="relative h-[500px] bg-cover bg-center"
        style={{ 
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.6)), url(${libraryBg})`,
          backgroundAttachment: 'fixed'
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center px-4">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
              Welcome to ShelfMate
            </h1>
            <p className="text-xl md:text-2xl text-gray-200 max-w-2xl mx-auto mb-8">
              Discover, review, and track your favorite books. Join our community of book lovers and share your reading journey.
            </p>
            <button
              onClick={() => navigate('/books')}
              className="px-8 py-4 bg-teal-500 text-white text-lg rounded-lg hover:bg-teal-600 transition-colors transform hover:scale-105 duration-200"
            >
              Explore Books
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        {/* Popular Books Section */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
            Popular Books
          </h2>
          {popularBooks.length > 0 ? (
            <BookCarousel
              books={popularBooks}
              onBookClick={setSelectedBook}
            />
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-600 dark:text-gray-400 text-lg">
                Loading popular books...
              </p>
            </div>
          )}
        </section>

        {/* Recommendations Section (for logged-in users) */}
        {user && (
          <section className="mb-16">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
              Recommended for You
            </h2>
            <Recommendations userId={user.uid} onBookClick={setSelectedBook} />
          </section>
        )}
      </div>

      {/* Book Details Modal */}
      {selectedBook && (
        <BookModal
          bookId={selectedBook.id}
          onClose={() => setSelectedBook(null)}
        />
      )}
    </div>
  );
};

export default Home; 