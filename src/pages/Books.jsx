import { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs, where } from 'firebase/firestore';
import { db } from '../firebase';
import BookCard from '../components/BookCard';
import BookModal from '../components/BookModal';
import SearchBar from '../components/SearchBar';
import { searchBooks, searchCachedBooks, cacheBook } from '../services/bookService';
import { transformGoogleBooks, transformGoogleBook } from '../utils/bookTransformers';
import toast from 'react-hot-toast';

const Books = () => {
  const [books, setBooks] = useState([]);
  const [filteredBooks, setFilteredBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBook, setSelectedBook] = useState(null);
  const [searchParams, setSearchParams] = useState({
    query: '',
    filters: {
      searchBy: 'title',
      genre: 'all',
      rating: 'all',
      year: 'all'
    }
  });
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      // First try to get books from Firestore cache
      const cachedBooks = await searchCachedBooks();
      
      if (cachedBooks.length > 0) {
        setBooks(cachedBooks);
        setFilteredBooks(cachedBooks);
      } else {
        // If no cached books, fetch some popular books from Google Books API
        const popularBooks = await searchBooks('subject:fiction', 20);
        const transformedBooks = transformGoogleBooks(popularBooks);
        
        // Cache the books in Firestore
        for (const book of transformedBooks) {
          await cacheBook(book);
        }
        
        setBooks(transformedBooks);
        setFilteredBooks(transformedBooks);
      }
    } catch (error) {
      console.error('Error fetching books:', error);
      toast.error('Failed to load books');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query, filters) => {
    setSearchParams({ query, filters });
    setIsSearching(true);
    setLoading(true);
    
    try {
      let results = [];
      
      if (query) {
        // Search in Google Books API
        const searchTerm = query.trim();
        let apiQuery = searchTerm;
        
        // Build a more specific search query
        switch (filters.searchBy) {
          case 'title':
            apiQuery = `intitle:"${searchTerm}"`;
            break;
          case 'author':
            apiQuery = `inauthor:"${searchTerm}"`;
            break;
          case 'genre':
            apiQuery = `subject:"${searchTerm}"`;
            break;
          default:
            // Search in all fields
            apiQuery = `"${searchTerm}"`;
        }
        
        console.log('Searching with query:', apiQuery);
        const apiResults = await searchBooks(apiQuery, 40); // Increased to 40 results
        
        if (apiResults.length === 0) {
          // If no exact matches, try a more lenient search
          console.log('No exact matches, trying broader search');
          const broadResults = await searchBooks(searchTerm, 40);
          results = transformGoogleBooks(broadResults);
        } else {
          results = transformGoogleBooks(apiResults);
        }
        
        // Cache the books in Firestore
        for (const book of results) {
          try {
            await cacheBook(book);
          } catch (error) {
            console.error('Error caching book:', error);
            // Continue even if caching fails
          }
        }
      } else {
        // If no search query, use cached books
        results = [...books];
      }
      
      // Apply filters
      if (filters.genre !== 'all') {
        results = results.filter(book => {
          const bookGenres = book.genres?.map(g => g.toLowerCase()) || [];
          return bookGenres.includes(filters.genre.toLowerCase());
        });
      }
      
      // Apply rating filter
      if (filters.rating !== 'all') {
        const minRating = parseInt(filters.rating);
        results = results.filter(book => (book.averageRating || 0) >= minRating);
      }
      
      // Apply year filter
      if (filters.year !== 'all') {
        const year = filters.year === 'before 2015' ? 2015 : parseInt(filters.year);
        results = results.filter(book => {
          const bookYear = parseInt(book.publishedDate?.substring(0, 4)) || 0;
          if (filters.year === 'before 2015') {
            return bookYear < 2015;
          }
          return bookYear === year;
        });
      }
      
      setFilteredBooks(results);
      
      if (results.length === 0) {
        toast.error('No books found matching your search criteria');
      }
    } catch (error) {
      console.error('Error searching books:', error);
      toast.error(error.message || 'Failed to search books');
    } finally {
      setIsSearching(false);
      setLoading(false);
    }
  };

  const handleFilterChange = (newFilters) => {
    setSearchParams({ ...searchParams, filters: newFilters });
    handleSearch(searchParams.query, newFilters);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4 sm:mb-0">
            Explore Books
          </h1>
          <SearchBar
            onSearch={handleSearch}
            onFilterChange={handleFilterChange}
          />
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400 text-lg">
              No books found matching your criteria. Try adjusting your search filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-8 gap-y-12">
            {filteredBooks.map((book) => (
              <div key={book.id} className="flex justify-center transform transition-transform duration-300 hover:scale-105">
                <BookCard
                  book={book}
                  onClick={() => setSelectedBook(book)}
                />
              </div>
            ))}
          </div>
        )}

        {selectedBook && (
          <BookModal
            book={selectedBook}
            onClose={() => setSelectedBook(null)}
          />
        )}
      </div>
    </div>
  );
};

export default Books; 