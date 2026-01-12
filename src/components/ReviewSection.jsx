import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { collection, addDoc, query, where, getDocs, orderBy, serverTimestamp, updateDoc, doc, increment } from 'firebase/firestore';
import { db } from '../firebase';
import { StarIcon } from '@heroicons/react/24/solid';
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';
import { 
  HandThumbUpIcon, 
  HandThumbDownIcon, 
  FlagIcon, 
  EyeIcon, 
  EyeSlashIcon 
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const ReviewSection = ({ bookId }) => {
  const { currentUser } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [criticReviews, setCriticReviews] = useState([]);
  const [newReview, setNewReview] = useState({
    rating: 0,
    comment: '',
    containsSpoilers: false
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('user'); // 'user' or 'critic'
  const [sortBy, setSortBy] = useState('newest'); // 'newest', 'helpful', 'highest'
  const [expandedSpoilers, setExpandedSpoilers] = useState({});
  const [userVotes, setUserVotes] = useState({});

  useEffect(() => {
    fetchReviews();
    fetchCriticReviews();
    if (currentUser) {
      fetchUserVotes();
    }
  }, [bookId, currentUser]);

  const fetchReviews = async () => {
    try {
      const reviewsRef = collection(db, 'reviews');
      const q = query(
        reviewsRef,
        where('bookId', '==', bookId),
        where('isCriticReview', '==', false),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const reviewsData = [];
      querySnapshot.forEach((doc) => {
        reviewsData.push({ 
          id: doc.id, 
          ...doc.data(),
          helpfulCount: doc.data().helpfulCount || 0,
          unhelpfulCount: doc.data().unhelpfulCount || 0
        });
      });
      
      setReviews(reviewsData);
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const fetchCriticReviews = async () => {
    try {
      const reviewsRef = collection(db, 'reviews');
      const q = query(
        reviewsRef,
        where('bookId', '==', bookId),
        where('isCriticReview', '==', true),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const reviewsData = [];
      querySnapshot.forEach((doc) => {
        reviewsData.push({ 
          id: doc.id, 
          ...doc.data(),
          helpfulCount: doc.data().helpfulCount || 0,
          unhelpfulCount: doc.data().unhelpfulCount || 0
        });
      });
      
      setCriticReviews(reviewsData);
    } catch (error) {
      console.error('Error fetching critic reviews:', error);
    }
  };

  const fetchUserVotes = async () => {
    try {
      const votesRef = collection(db, 'votes');
      const q = query(
        votesRef,
        where('userId', '==', currentUser.uid),
        where('bookId', '==', bookId)
      );
      
      const querySnapshot = await getDocs(q);
      const votesData = {};
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        votesData[data.reviewId] = data.voteType; // 'helpful' or 'unhelpful'
      });
      
      setUserVotes(votesData);
    } catch (error) {
      console.error('Error fetching user votes:', error);
    }
  };

  const handleRatingClick = (rating) => {
    setNewReview(prev => ({ ...prev, rating }));
  };

  const handleSpoilerToggle = () => {
    setNewReview(prev => ({ ...prev, containsSpoilers: !prev.containsSpoilers }));
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    
    if (!currentUser) {
      toast.error('Please login to submit a review');
      return;
    }

    if (newReview.rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    if (!newReview.comment.trim()) {
      toast.error('Please write a review comment');
      return;
    }

    setSubmitting(true);

    try {
      const reviewData = {
        bookId,
        userId: currentUser.uid,
        userDisplayName: currentUser.displayName || 'Anonymous',
        userPhotoURL: currentUser.photoURL,
        rating: newReview.rating,
        comment: newReview.comment.trim(),
        containsSpoilers: newReview.containsSpoilers,
        isCriticReview: false,
        helpfulCount: 0,
        unhelpfulCount: 0,
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'reviews'), reviewData);
      
      // Reset form
      setNewReview({ rating: 0, comment: '', containsSpoilers: false });
      
      // Refresh reviews
      await fetchReviews();
      
      toast.success('Review submitted successfully');
    } catch (error) {
      console.error('Error submitting review:', error);
      toast.error('Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (reviewId, voteType) => {
    if (!currentUser) {
      toast.error('Please login to vote on reviews');
      return;
    }

    try {
      const reviewRef = doc(db, 'reviews', reviewId);
      const voteRef = doc(db, 'votes', `${currentUser.uid}_${reviewId}`);
      
      // Check if user has already voted
      const currentVote = userVotes[reviewId];
      
      // Determine the vote action
      let voteAction;
      if (currentVote === voteType) {
        // User is removing their vote
        voteAction = voteType === 'helpful' ? 'unhelpfulCount' : 'helpfulCount';
        await updateDoc(reviewRef, {
          [voteAction]: increment(-1)
        });
        await updateDoc(voteRef, {
          voteType: null
        });
        setUserVotes(prev => ({ ...prev, [reviewId]: null }));
      } else if (currentVote) {
        // User is changing their vote
        const oldVoteAction = currentVote === 'helpful' ? 'helpfulCount' : 'unhelpfulCount';
        const newVoteAction = voteType === 'helpful' ? 'helpfulCount' : 'unhelpfulCount';
        
        await updateDoc(reviewRef, {
          [oldVoteAction]: increment(-1),
          [newVoteAction]: increment(1)
        });
        await updateDoc(voteRef, {
          voteType
        });
        setUserVotes(prev => ({ ...prev, [reviewId]: voteType }));
      } else {
        // User is voting for the first time
        const voteAction = voteType === 'helpful' ? 'helpfulCount' : 'unhelpfulCount';
        await updateDoc(reviewRef, {
          [voteAction]: increment(1)
        });
        await updateDoc(voteRef, {
          userId: currentUser.uid,
          reviewId,
          bookId,
          voteType
        });
        setUserVotes(prev => ({ ...prev, [reviewId]: voteType }));
      }
      
      // Refresh reviews to get updated counts
      await fetchReviews();
      await fetchCriticReviews();
      
    } catch (error) {
      console.error('Error voting on review:', error);
      toast.error('Failed to vote on review');
    }
  };

  const handleReportReview = async (reviewId) => {
    if (!currentUser) {
      toast.error('Please login to report a review');
      return;
    }

    try {
      const reportRef = collection(db, 'reports');
      await addDoc(reportRef, {
        reviewId,
        bookId,
        userId: currentUser.uid,
        userDisplayName: currentUser.displayName || 'Anonymous',
        createdAt: serverTimestamp(),
        status: 'pending'
      });
      
      toast.success('Review reported successfully');
    } catch (error) {
      console.error('Error reporting review:', error);
      toast.error('Failed to report review');
    }
  };

  const toggleSpoiler = (reviewId) => {
    setExpandedSpoilers(prev => ({
      ...prev,
      [reviewId]: !prev[reviewId]
    }));
  };

  const sortReviews = (reviewsToSort) => {
    switch (sortBy) {
      case 'newest':
        return [...reviewsToSort].sort((a, b) => {
          return b.createdAt?.toDate() - a.createdAt?.toDate();
        });
      case 'helpful':
        return [...reviewsToSort].sort((a, b) => {
          return (b.helpfulCount || 0) - (a.helpfulCount || 0);
        });
      case 'highest':
        return [...reviewsToSort].sort((a, b) => {
          return b.rating - a.rating;
        });
      default:
        return reviewsToSort;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  const sortedReviews = sortReviews(reviews);
  const sortedCriticReviews = sortReviews(criticReviews);

  return (
    <div className="space-y-6">
      {/* Review Form */}
      {currentUser && (
        <form onSubmit={handleSubmitReview} className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Write a Review
          </h3>
          
          {/* Rating Selection */}
          <div className="flex items-center space-x-2 mb-4">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => handleRatingClick(star)}
                className="focus:outline-none"
              >
                {star <= newReview.rating ? (
                  <StarIcon className="h-6 w-6 text-yellow-400" />
                ) : (
                  <StarOutlineIcon className="h-6 w-6 text-gray-400 hover:text-yellow-400" />
                )}
              </button>
            ))}
          </div>

          {/* Review Comment */}
          <textarea
            value={newReview.comment}
            onChange={(e) => setNewReview(prev => ({ ...prev, comment: e.target.value }))}
            placeholder="Write your review here..."
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
            rows="4"
          />

          {/* Spoiler Checkbox */}
          <div className="mt-3 flex items-center">
            <input
              type="checkbox"
              id="containsSpoilers"
              checked={newReview.containsSpoilers}
              onChange={handleSpoilerToggle}
              className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
            />
            <label htmlFor="containsSpoilers" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              This review contains spoilers
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      )}

      {/* Reviews Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('user')}
            className={`${
              activeTab === 'user'
                ? 'border-teal-500 text-teal-600 dark:text-teal-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            User Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab('critic')}
            className={`${
              activeTab === 'critic'
                ? 'border-teal-500 text-teal-600 dark:text-teal-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Critic Reviews ({criticReviews.length})
          </button>
        </nav>
      </div>

      {/* Sort Options */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {activeTab === 'user' ? 'User Reviews' : 'Critic Reviews'}
        </h3>
        <div className="flex items-center space-x-2">
          <label htmlFor="sortBy" className="text-sm text-gray-600 dark:text-gray-400">
            Sort by:
          </label>
          <select
            id="sortBy"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm rounded-md dark:bg-gray-700 dark:text-white"
          >
            <option value="newest">Newest</option>
            <option value="helpful">Most Helpful</option>
            <option value="highest">Highest Rated</option>
          </select>
        </div>
      </div>
      
      {/* Reviews List */}
      {activeTab === 'user' ? (
        sortedReviews.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">
            No user reviews yet. Be the first to review this book!
          </p>
        ) : (
          <div className="space-y-4">
            {sortedReviews.map((review) => (
              <div
                key={review.id}
                className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md"
              >
                <div className="flex items-center space-x-3 mb-2">
                  <img
                    src={review.userPhotoURL || `https://ui-avatars.com/api/?name=${review.userDisplayName}&background=0D9488&color=fff`}
                    alt={review.userDisplayName}
                    className="h-8 w-8 rounded-full"
                  />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {review.userDisplayName}
                    </p>
                    <div className="flex items-center space-x-1">
                      {[...Array(5)].map((_, i) => (
                        <StarIcon
                          key={i}
                          className={`h-4 w-4 ${
                            i < review.rating ? 'text-yellow-400' : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                
                {/* Review Content with Spoiler Handling */}
                {review.containsSpoilers && !expandedSpoilers[review.id] ? (
                  <div className="my-2">
                    <button
                      onClick={() => toggleSpoiler(review.id)}
                      className="flex items-center text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300"
                    >
                      <EyeIcon className="h-5 w-5 mr-1" />
                      <span>Show Spoiler</span>
                    </button>
                    <div className="mt-2 p-3 bg-gray-100 dark:bg-gray-700 rounded-md">
                      <p className="text-gray-500 dark:text-gray-400 italic">
                        This review contains spoilers. Click to reveal.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="my-2">
                    {review.containsSpoilers && (
                      <button
                        onClick={() => toggleSpoiler(review.id)}
                        className="flex items-center text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 mb-2"
                      >
                        <EyeSlashIcon className="h-5 w-5 mr-1" />
                        <span>Hide Spoiler</span>
                      </button>
                    )}
                    <p className="text-gray-600 dark:text-gray-300">{review.comment}</p>
                  </div>
                )}
                
                <div className="flex justify-between items-center mt-2">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {review.createdAt?.toDate().toLocaleDateString()}
                  </p>
                  
                  <div className="flex items-center space-x-4">
                    {/* Helpful/Unhelpful Buttons */}
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleVote(review.id, 'helpful')}
                        className={`flex items-center space-x-1 ${
                          userVotes[review.id] === 'helpful'
                            ? 'text-teal-600 dark:text-teal-400'
                            : 'text-gray-500 dark:text-gray-400 hover:text-teal-600 dark:hover:text-teal-400'
                        }`}
                      >
                        <HandThumbUpIcon className="h-4 w-4" />
                        <span className="text-xs">{review.helpfulCount || 0}</span>
                      </button>
                      <button
                        onClick={() => handleVote(review.id, 'unhelpful')}
                        className={`flex items-center space-x-1 ${
                          userVotes[review.id] === 'unhelpful'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400'
                        }`}
                      >
                        <HandThumbDownIcon className="h-4 w-4" />
                        <span className="text-xs">{review.unhelpfulCount || 0}</span>
                      </button>
                    </div>
                    
                    {/* Report Button */}
                    <button
                      onClick={() => handleReportReview(review.id)}
                      className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                      title="Report Review"
                    >
                      <FlagIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        sortedCriticReviews.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">
            No critic reviews available for this book.
          </p>
        ) : (
          <div className="space-y-4">
            {sortedCriticReviews.map((review) => (
              <div
                key={review.id}
                className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md"
              >
                <div className="flex items-center space-x-3 mb-2">
                  <img
                    src={review.userPhotoURL || `https://ui-avatars.com/api/?name=${review.userDisplayName}&background=0D9488&color=fff`}
                    alt={review.userDisplayName}
                    className="h-8 w-8 rounded-full"
                  />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {review.userDisplayName}
                      <span className="ml-2 text-xs bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200 px-2 py-0.5 rounded-full">
                        Critic
                      </span>
                    </p>
                    <div className="flex items-center space-x-1">
                      {[...Array(5)].map((_, i) => (
                        <StarIcon
                          key={i}
                          className={`h-4 w-4 ${
                            i < review.rating ? 'text-yellow-400' : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                
                {/* Review Content with Spoiler Handling */}
                {review.containsSpoilers && !expandedSpoilers[review.id] ? (
                  <div className="my-2">
                    <button
                      onClick={() => toggleSpoiler(review.id)}
                      className="flex items-center text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300"
                    >
                      <EyeIcon className="h-5 w-5 mr-1" />
                      <span>Show Spoiler</span>
                    </button>
                    <div className="mt-2 p-3 bg-gray-100 dark:bg-gray-700 rounded-md">
                      <p className="text-gray-500 dark:text-gray-400 italic">
                        This review contains spoilers. Click to reveal.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="my-2">
                    {review.containsSpoilers && (
                      <button
                        onClick={() => toggleSpoiler(review.id)}
                        className="flex items-center text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 mb-2"
                      >
                        <EyeSlashIcon className="h-5 w-5 mr-1" />
                        <span>Hide Spoiler</span>
                      </button>
                    )}
                    <p className="text-gray-600 dark:text-gray-300">{review.comment}</p>
                  </div>
                )}
                
                <div className="flex justify-between items-center mt-2">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {review.createdAt?.toDate().toLocaleDateString()}
                  </p>
                  
                  <div className="flex items-center space-x-4">
                    {/* Helpful/Unhelpful Buttons */}
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleVote(review.id, 'helpful')}
                        className={`flex items-center space-x-1 ${
                          userVotes[review.id] === 'helpful'
                            ? 'text-teal-600 dark:text-teal-400'
                            : 'text-gray-500 dark:text-gray-400 hover:text-teal-600 dark:hover:text-teal-400'
                        }`}
                      >
                        <HandThumbUpIcon className="h-4 w-4" />
                        <span className="text-xs">{review.helpfulCount || 0}</span>
                      </button>
                      <button
                        onClick={() => handleVote(review.id, 'unhelpful')}
                        className={`flex items-center space-x-1 ${
                          userVotes[review.id] === 'unhelpful'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400'
                        }`}
                      >
                        <HandThumbDownIcon className="h-4 w-4" />
                        <span className="text-xs">{review.unhelpfulCount || 0}</span>
                      </button>
                    </div>
                    
                    {/* Report Button */}
                    <button
                      onClick={() => handleReportReview(review.id)}
                      className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                      title="Report Review"
                    >
                      <FlagIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
};

export default ReviewSection; 