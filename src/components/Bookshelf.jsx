import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { PlusIcon, TrashIcon, ShareIcon } from '@heroicons/react/24/outline';
import BookCard from './BookCard';

const Bookshelf = () => {
  const [bookshelves, setBookshelves] = useState([]);
  const [newShelfName, setNewShelfName] = useState('');
  const [showNewShelfForm, setShowNewShelfForm] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const fetchBookshelves = async () => {
      if (!user) return;

      try {
        const bookshelvesRef = collection(db, 'bookshelves');
        const q = query(bookshelvesRef, where('userId', '==', user.uid));
        const querySnapshot = await getDocs(q);
        
        const shelves = [];
        querySnapshot.forEach((doc) => {
          shelves.push({ id: doc.id, ...doc.data() });
        });
        
        setBookshelves(shelves);
      } catch (error) {
        console.error('Error fetching bookshelves:', error);
      }
    };

    fetchBookshelves();
  }, [user]);

  const createBookshelf = async (e) => {
    e.preventDefault();
    if (!newShelfName.trim()) return;

    try {
      const bookshelvesRef = collection(db, 'bookshelves');
      await addDoc(bookshelvesRef, {
        name: newShelfName,
        userId: user.uid,
        books: [],
        createdAt: new Date(),
        isPublic: false
      });

      setNewShelfName('');
      setShowNewShelfForm(false);
      
      // Refresh bookshelves
      const q = query(bookshelvesRef, where('userId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      const shelves = [];
      querySnapshot.forEach((doc) => {
        shelves.push({ id: doc.id, ...doc.data() });
      });
      setBookshelves(shelves);
    } catch (error) {
      console.error('Error creating bookshelf:', error);
    }
  };

  const deleteBookshelf = async (shelfId) => {
    try {
      await deleteDoc(doc(db, 'bookshelves', shelfId));
      setBookshelves(bookshelves.filter(shelf => shelf.id !== shelfId));
    } catch (error) {
      console.error('Error deleting bookshelf:', error);
    }
  };

  const toggleBookshelfPrivacy = async (shelfId, currentPrivacy) => {
    try {
      const shelfRef = doc(db, 'bookshelves', shelfId);
      await updateDoc(shelfRef, {
        isPublic: !currentPrivacy
      });
      
      setBookshelves(bookshelves.map(shelf => 
        shelf.id === shelfId 
          ? { ...shelf, isPublic: !currentPrivacy }
          : shelf
      ));
    } catch (error) {
      console.error('Error updating bookshelf privacy:', error);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          My Bookshelves
        </h2>
        <button
          onClick={() => setShowNewShelfForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
        >
          <PlusIcon className="h-5 w-5" />
          New Bookshelf
        </button>
      </div>

      {showNewShelfForm && (
        <form onSubmit={createBookshelf} className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="space-y-4">
            <div>
              <label htmlFor="shelfName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Bookshelf Name
              </label>
              <input
                type="text"
                id="shelfName"
                value={newShelfName}
                onChange={(e) => setNewShelfName(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-teal-500 focus:ring-teal-500 dark:bg-gray-700 dark:border-gray-600"
                placeholder="Enter bookshelf name"
              />
            </div>
            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => setShowNewShelfForm(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
              >
                Create
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {bookshelves.map((shelf) => (
          <div key={shelf.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                {shelf.name}
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleBookshelfPrivacy(shelf.id, shelf.isPublic)}
                  className="p-2 text-gray-600 dark:text-gray-400 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                >
                  <ShareIcon className="h-5 w-5" />
                </button>
                <button
                  onClick={() => deleteBookshelf(shelf.id)}
                  className="p-2 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                >
                  <TrashIcon className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {shelf.books?.length || 0} books
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {shelf.isPublic ? 'Public' : 'Private'}
              </p>
              <div className="grid grid-cols-2 gap-4">
                {shelf.books?.slice(0, 4).map((bookId) => (
                  <BookCard key={bookId} bookId={bookId} />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Bookshelf; 