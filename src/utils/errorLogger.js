// Error logging utility
export const logError = (error, context = '') => {
  console.error(`[${context}] Error:`, {
    message: error.message,
    stack: error.stack,
    code: error.code,
    name: error.name,
    ...(error.response && { response: error.response }),
  });
};

// Firebase error handler
export const handleFirebaseError = (error) => {
  logError(error, 'Firebase');
  
  // Common Firebase error codes
  switch (error.code) {
    case 'auth/invalid-api-key':
      return 'Invalid Firebase configuration. Please check your environment variables.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    case 'permission-denied':
      return 'Permission denied. Please check your Firebase security rules.';
    case 'unavailable':
      return 'Service temporarily unavailable. Please try again later.';
    default:
      return error.message || 'An unexpected error occurred.';
  }
}; 