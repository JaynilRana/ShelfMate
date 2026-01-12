import { useState, useEffect, useRef } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import BookCard from './BookCard';

const BookCarousel = ({ books, onBookClick }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visibleBooks, setVisibleBooks] = useState(5);
  const [isHovered, setIsHovered] = useState(false);
  const carouselRef = useRef(null);

  useEffect(() => {
    const updateVisibleBooks = () => {
      const width = window.innerWidth;
      if (width < 640) setVisibleBooks(1);      // Mobile
      else if (width < 768) setVisibleBooks(2);  // Tablet
      else if (width < 1024) setVisibleBooks(3); // Small Desktop
      else if (width < 1280) setVisibleBooks(4); // Desktop
      else setVisibleBooks(5);                   // Large Desktop
    };

    updateVisibleBooks();
    window.addEventListener('resize', updateVisibleBooks);
    return () => window.removeEventListener('resize', updateVisibleBooks);
  }, []);

  const nextSlide = () => {
    setCurrentIndex((prevIndex) => {
      const nextIndex = prevIndex + 1;
      const maxIndex = Math.max(0, books.length - visibleBooks);
      return nextIndex > maxIndex ? 0 : nextIndex;
    });
  };

  const prevSlide = () => {
    setCurrentIndex((prevIndex) => {
      const newIndex = prevIndex - 1;
      return newIndex < 0 ? Math.max(0, books.length - visibleBooks) : newIndex;
    });
  };

  // Auto-advance carousel every 3 seconds when not hovered
  useEffect(() => {
    if (!isHovered) {
      const timer = setInterval(nextSlide, 1500);
      return () => clearInterval(timer);
    }
  }, [books.length, visibleBooks, isHovered]);

  const showNavigation = books.length > visibleBooks;

  return (
    <div 
      className="relative group px-4"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div 
        ref={carouselRef}
        className="overflow-hidden rounded-lg"
      >
        <div 
          className="flex transition-transform duration-500 ease-in-out gap-8"
          style={{
            transform: `translateX(-${currentIndex * (100 / visibleBooks)}%)`
          }}
        >
          {books.map((book) => (
            <div 
              key={book.id}
              className="flex-none w-full sm:w-1/2 md:w-1/3 lg:w-1/4 xl:w-1/5 px-2"
            >
              <div className="flex justify-center transform transition-transform duration-300 hover:scale-105 group/book">
                <BookCard
                  book={book}
                  onClick={() => onBookClick(book)}
                  compact={false}
                  className="group-hover/book:opacity-100"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {showNavigation && (
        <>
          <button
            onClick={prevSlide}
            className="absolute left-0 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-3 rounded-r-lg transition-all opacity-0 group-hover:opacity-100 z-10"
            aria-label="Previous slide"
          >
            <ChevronLeftIcon className="h-6 w-6" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-0 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-3 rounded-l-lg transition-all opacity-0 group-hover:opacity-100 z-10"
            aria-label="Next slide"
          >
            <ChevronRightIcon className="h-6 w-6" />
          </button>
        </>
      )}

      {showNavigation && (
        <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-2">
          {Array.from({ length: Math.ceil(books.length / visibleBooks) }).map((_, index) => (
            <button
              key={index}
              className={`h-2 w-2 rounded-full transition-all ${
                Math.floor(currentIndex / visibleBooks) === index
                  ? 'bg-teal-500 w-4'
                  : 'bg-gray-300 hover:bg-teal-300'
              }`}
              onClick={() => setCurrentIndex(index * visibleBooks)}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BookCarousel; 