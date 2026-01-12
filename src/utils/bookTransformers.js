/**
 * Transform a single Google Books API response into our application format
 * @param {Object} googleBook - The book data from Google Books API
 * @returns {Object} - Transformed book object
 */
export const transformGoogleBook = (googleBook) => {
  const volumeInfo = googleBook.volumeInfo;
  const saleInfo = googleBook.saleInfo;

  // Extract genres
  const genres = volumeInfo.categories || [];
  const mainGenre = genres[0]?.toLowerCase() || 'uncategorized';

  // Extract authors
  const authors = volumeInfo.authors || ['Unknown Author'];
  const mainAuthor = authors[0];

  // Extract description
  const description = volumeInfo.description || '';

  // Extract image links
  const imageLinks = volumeInfo.imageLinks || {};
  const coverImage = imageLinks.thumbnail || imageLinks.smallThumbnail || '';

  // Extract purchase links
  const purchaseLinks = [];
  if (saleInfo?.buyLink) {
    purchaseLinks.push({
      store: 'Google Books',
      url: saleInfo.buyLink
    });
  }

  // Extract ISBNs
  const isbn = volumeInfo.industryIdentifiers?.find(id => id.type === 'ISBN_13')?.identifier ||
               volumeInfo.industryIdentifiers?.find(id => id.type === 'ISBN_10')?.identifier ||
               '';

  return {
    id: googleBook.id,
    title: volumeInfo.title,
    author: mainAuthor,
    authors: authors,
    genres: genres.map(g => g.toLowerCase()),
    genre: mainGenre,
    description: description,
    coverImage: coverImage,
    publishedDate: volumeInfo.publishedDate,
    publisher: volumeInfo.publisher,
    pageCount: volumeInfo.pageCount,
    language: volumeInfo.language,
    isbn: isbn,
    purchaseLinks: purchaseLinks,
    averageRating: volumeInfo.averageRating || 0,
    ratingsCount: volumeInfo.ratingsCount || 0,
    previewLink: volumeInfo.previewLink,
    infoLink: volumeInfo.infoLink
  };
};

/**
 * Transform an array of Google Books API responses into our application format
 * @param {Array} googleBooks - Array of book data from Google Books API
 * @returns {Array} - Array of transformed book objects
 */
export const transformGoogleBooks = (googleBooks) => {
  return googleBooks.map(book => transformGoogleBook(book));
}; 