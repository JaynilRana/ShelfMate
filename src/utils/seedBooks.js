import { searchBooks } from '../services/bookService';
import { transformGoogleBooks } from './bookTransformers';
import { collection, doc, setDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

// Categories with popular books and bestsellers
const BOOK_CATEGORIES = {
  'Best Sellers': [
    'The Woman in Me by Britney Spears',
    'Iron Flame by Rebecca Yarros',
    'Fourth Wing by Rebecca Yarros',
    'The Creative Act by Rick Rubin'
  ],
  'Fiction': [
    'Tomorrow, and Tomorrow, and Tomorrow by Gabrielle Zevin',
    'Demon Copperhead by Barbara Kingsolver',
    'Lessons in Chemistry by Bonnie Garmus',
    'Happy Place by Emily Henry'
  ],
  'Mystery & Thriller': [
    'The Silent Patient by Alex Michaelides',
    'Verity by Colleen Hoover',
    'The It Girl by Ruth Ware',
    'The Paris Apartment by Lucy Foley'
  ],
  'Fantasy': [
    'House of Flame and Shadow by Sarah J. Maas',
    'Hell Bent by Leigh Bardugo',
    'The Atlas Paradox by Olivie Blake',
    'Babel by R.F. Kuang'
  ],
  'Romance': [
    'Happy Place by Emily Henry',
    'Love Theoretically by Ali Hazelwood',
    'Things We Never Got Over by Lucy Score',
    'Book Lovers by Emily Henry'
  ],
  'Science Fiction': [
    'Project Hail Mary by Andy Weir',
    'Sea of Tranquility by Emily St. John Mandel',
    'Upgrade by Blake Crouch',
    'Klara and the Sun by Kazuo Ishiguro'
  ],
  'Non-Fiction': [
    'The Light We Carry by Michelle Obama',
    'I\'m Glad My Mom Died by Jennette McCurdy',
    'Friends, Lovers, and the Big Terrible Thing by Matthew Perry',
    'The Storyteller by Dave Grohl'
  ],
  'Biography': [
    'Spare by Prince Harry',
    'The Woman in Me by Britney Spears',
    'Greenlights by Matthew McConaughey',
    'Born a Crime by Trevor Noah'
  ]
};

// This function should only be called during initial setup or by administrators
export const seedInitialBooks = async () => {
  try {
    // Check if books already exist
    const booksRef = collection(db, 'books');
    const existingBooks = await getDocs(booksRef);
    
    if (!existingBooks.empty) {
      console.log('Books already seeded');
      return;
    }

    console.log('Starting to seed books...');
    const seededBooks = [];

    // Seed books from each category
    for (const [category, books] of Object.entries(BOOK_CATEGORIES)) {
      for (const bookTitle of books) {
        try {
          // Search for the book
          const searchResults = await searchBooks(bookTitle, 1);
          
          if (searchResults && searchResults.length > 0) {
            const bookData = searchResults[0];
            const transformedBook = transformGoogleBooks([bookData])[0];
            
            // Add category and initial access count
            transformedBook.categories = [...(transformedBook.categories || []), category];
            transformedBook.accessCount = Math.floor(Math.random() * 100); // Random initial popularity
            transformedBook.lastAccessed = new Date().toISOString();
            transformedBook.createdAt = new Date().toISOString();

            // Save to Firestore
            await setDoc(doc(booksRef, transformedBook.id), transformedBook);
            seededBooks.push(transformedBook);
            console.log(`Seeded: ${transformedBook.title}`);
          }
        } catch (error) {
          console.error(`Error seeding book "${bookTitle}":`, error);
          continue;
        }
      }
    }

    console.log(`Successfully seeded ${seededBooks.length} books`);
    return seededBooks;
  } catch (error) {
    console.error('Error seeding books:', error);
    throw error;
  }
}; 