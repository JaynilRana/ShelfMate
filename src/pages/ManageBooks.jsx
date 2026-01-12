import { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import AddBookForm from '../components/AddBookForm';
import BookCard from '../components/BookCard';
import BookModal from '../components/BookModal';
import { useAuth } from '../context/AuthContext';
import PrivateRoute from '../components/PrivateRoute';
import toast from 'react-hot-toast';

const ManageBooks = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBook, setSelectedBook] = useState(null);
  const { currentUser } = useAuth();

  const fetchBooks = async () => {
    try {
      const booksRef = collection(db, 'books');
      const q = query(booksRef, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const booksData = [];
      querySnapshot.forEach((doc) => {
        booksData.push({ id: doc.id, ...doc.data() });
      });
      
      setBooks(booksData);
    } catch (error) {
      console.error('Error fetching books:', error);
      toast.error('Failed to load books');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const handleBookAdded = (newBook) => {
    setBooks(prevBooks => [newBook, ...prevBooks]);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
        Manage Books
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Add Book Form */}
        <div className="lg:col-span-1">
          <AddBookForm onBookAdded={handleBookAdded} />
        </div>

        {/* Books List */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            All Books ({books.length})
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {books.map(book => (
              <div key={book.id} className="transform transition-transform duration-300 hover:scale-105">
                <BookCard
                  book={book}
                  onClick={() => setSelectedBook(book)}
                  compact={true}
                />
              </div>
            ))}
          </div>
          
          {books.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-500 dark:text-gray-400">
                No books added yet. Use the form to add your first book!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Book Details Modal */}
      {selectedBook && (
        <BookModal
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
        />
      )}
    </div>
  );
};

// Wrap with PrivateRoute to ensure only authenticated users can access
const ManageBooksPage = () => (
  <PrivateRoute>
    <ManageBooks />
  </PrivateRoute>
);

export default ManageBooksPage; 