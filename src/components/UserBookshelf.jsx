import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import BookCard from './BookCard';
import { PlusIcon, TrashIcon, PencilIcon } from '@heroicons/react/24/outline';

const UserBookshelf = () => {
  const [collections, setCollections] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingCollection, setEditingCollection] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchCollections();
      fetchBooks();
    }
  }, [user]);

  const fetchCollections = async () => {
    try {
      const collectionsRef = collection(db, 'collections');
      const q = query(collectionsRef, where('userId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      
      const collectionsData = [];
      querySnapshot.forEach((doc) => {
        collectionsData.push({ id: doc.id, ...doc.data() });
      });
      
      setCollections(collectionsData);
    } catch (error) {
      console.error('Error fetching collections:', error);
    }
  };

  const fetchBooks = async () => {
    try {
      const booksRef = collection(db, 'books');
      const querySnapshot = await getDocs(booksRef);
      
      const booksData = [];
      querySnapshot.forEach((doc) => {
        booksData.push({ id: doc.id, ...doc.data() });
      });
      
      setBooks(booksData);
    } catch (error) {
      console.error('Error fetching books:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;

    try {
      const collectionData = {
        name: newCollectionName.trim(),
        userId: user.uid,
        books: [],
        isPrivate: false,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'collections'), collectionData);
      setNewCollectionName('');
      setIsCreating(false);
      fetchCollections();
    } catch (error) {
      console.error('Error creating collection:', error);
    }
  };

  const handleDeleteCollection = async (collectionId) => {
    try {
      await deleteDoc(doc(db, 'collections', collectionId));
      fetchCollections();
    } catch (error) {
      console.error('Error deleting collection:', error);
    }
  };

  const handleUpdateCollection = async (collectionId, updates) => {
    try {
      await updateDoc(doc(db, 'collections', collectionId), updates);
      fetchCollections();
    } catch (error) {
      console.error('Error updating collection:', error);
    }
  };

  const handleAddBookToCollection = async (collectionId, bookId) => {
    try {
      const collection = collections.find(c => c.id === collectionId);
      if (!collection.books.includes(bookId)) {
        await updateDoc(doc(db, 'collections', collectionId), {
          books: [...collection.books, bookId]
        });
        fetchCollections();
      }
    } catch (error) {
      console.error('Error adding book to collection:', error);
    }
  };

  const handleRemoveBookFromCollection = async (collectionId, bookId) => {
    try {
      const collection = collections.find(c => c.id === collectionId);
      await updateDoc(doc(db, 'collections', collectionId), {
        books: collection.books.filter(id => id !== bookId)
      });
      fetchCollections();
    } catch (error) {
      console.error('Error removing book from collection:', error);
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
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          My Collections
        </h2>
        <button
          onClick={() => setIsCreating(true)}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          New Collection
        </button>
      </div>

      {isCreating && (
        <form onSubmit={handleCreateCollection} className="space-y-4">
          <div>
            <label htmlFor="collectionName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Collection Name
            </label>
            <input
              type="text"
              id="collectionName"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:border-teal-500 focus:ring-teal-500"
              placeholder="Enter collection name"
            />
          </div>
          <div className="flex space-x-4">
            <button
              type="submit"
              className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="inline-flex justify-center py-2 px-4 border border-gray-300 dark:border-gray-600 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((collection) => (
          <div
            key={collection.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden"
          >
            <div className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  {collection.name}
                </h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setEditingCollection(collection)}
                    className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
                  >
                    <PencilIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handleDeleteCollection(collection.id)}
                    className="text-red-400 hover:text-red-500 dark:hover:text-red-300"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {collection.books.length} books
              </p>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-700">
              <div className="grid grid-cols-2 gap-4">
                {collection.books.map((bookId) => {
                  const book = books.find(b => b.id === bookId);
                  return book ? (
                    <BookCard
                      key={book.id}
                      book={book}
                      compact={true}
                      onWishlistToggle={() => handleRemoveBookFromCollection(collection.id, book.id)}
                    />
                  ) : null;
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {collections.length === 0 && !isCreating && (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">
            You haven't created any collections yet. Create your first collection to start organizing your books!
          </p>
        </div>
      )}
    </div>
  );
};

export default UserBookshelf;