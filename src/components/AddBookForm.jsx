import { useState } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import toast from 'react-hot-toast';

const AddBookForm = ({ onBookAdded }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookData, setBookData] = useState({
    title: '',
    author: '',
    genre: '',
    summary: '',
    description: '',
    coverImage: '',
    publishedYear: new Date().getFullYear(),
    rating: 0,
    isbn: '',
    affiliateLinks: {
      amazon: '',
      flipkart: ''
    }
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setBookData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setBookData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate required fields
      if (!bookData.title || !bookData.author || !bookData.genre || !bookData.summary) {
        toast.error('Please fill in all required fields');
        return;
      }

      // Add default values for optional fields
      const bookToAdd = {
        ...bookData,
        coverImage: bookData.coverImage || 'https://via.placeholder.com/300x450?text=No+Cover',
        publishedYear: bookData.publishedYear || new Date().getFullYear(),
        rating: 0,
        reviews: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Add to Firestore
      const docRef = await addDoc(collection(db, 'books'), bookToAdd);
      
      // Reset form
      setBookData({
        title: '',
        author: '',
        genre: '',
        summary: '',
        description: '',
        coverImage: '',
        publishedYear: new Date().getFullYear(),
        rating: 0,
        isbn: '',
        affiliateLinks: {
          amazon: '',
          flipkart: ''
        }
      });

      toast.success('Book added successfully!');
      
      // Notify parent component
      if (onBookAdded) {
        onBookAdded({ id: docRef.id, ...bookToAdd });
      }
    } catch (error) {
      console.error('Error adding book:', error);
      toast.error('Failed to add book');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Add New Book</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Required Fields */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={bookData.title}
              onChange={handleChange}
              className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
              required
            />
          </div>
          
          <div>
            <label htmlFor="author" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Author <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="author"
              name="author"
              value={bookData.author}
              onChange={handleChange}
              className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
              required
            />
          </div>
          
          <div>
            <label htmlFor="genre" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Genre <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="genre"
              name="genre"
              value={bookData.genre}
              onChange={handleChange}
              className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
              required
            />
          </div>
          
          <div>
            <label htmlFor="publishedYear" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Published Year
            </label>
            <input
              type="number"
              id="publishedYear"
              name="publishedYear"
              value={bookData.publishedYear}
              onChange={handleChange}
              min="1800"
              max={new Date().getFullYear()}
              className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
            />
          </div>
          
          <div>
            <label htmlFor="isbn" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              ISBN
            </label>
            <input
              type="text"
              id="isbn"
              name="isbn"
              value={bookData.isbn}
              onChange={handleChange}
              className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
              placeholder="e.g., 978-0-7475-3269-9"
            />
          </div>
          
          <div>
            <label htmlFor="coverImage" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Cover Image URL
            </label>
            <input
              type="url"
              id="coverImage"
              name="coverImage"
              value={bookData.coverImage}
              onChange={handleChange}
              className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
              placeholder="https://example.com/book-cover.jpg"
            />
          </div>
        </div>
        
        <div>
          <label htmlFor="summary" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Short Summary <span className="text-red-500">*</span>
          </label>
          <textarea
            id="summary"
            name="summary"
            value={bookData.summary}
            onChange={handleChange}
            rows={3}
            className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
            required
          />
        </div>
        
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Full Description
          </label>
          <textarea
            id="description"
            name="description"
            value={bookData.description}
            onChange={handleChange}
            rows={5}
            className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="affiliateLinks.amazon" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Amazon Affiliate Link
            </label>
            <input
              type="url"
              id="affiliateLinks.amazon"
              name="affiliateLinks.amazon"
              value={bookData.affiliateLinks.amazon}
              onChange={handleChange}
              className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
              placeholder="https://www.amazon.in/dp/BOOK_ID_HERE"
            />
          </div>
          
          <div>
            <label htmlFor="affiliateLinks.flipkart" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Flipkart Affiliate Link
            </label>
            <input
              type="url"
              id="affiliateLinks.flipkart"
              name="affiliateLinks.flipkart"
              value={bookData.affiliateLinks.flipkart}
              onChange={handleChange}
              className="w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
              placeholder="https://www.flipkart.com/dp/BOOK_ID_HERE"
            />
          </div>
        </div>
        
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50"
          >
            {isSubmitting ? 'Adding...' : 'Add Book'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddBookForm; 