import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, storage } from '../firebase';
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { PencilIcon, CameraIcon, XCircleIcon, BookmarkIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { useWishlist } from '../context/WishlistContext';

const Profile = () => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const fileInputRef = useRef(null);
  const [profile, setProfile] = useState({
    displayName: '',
    bio: '',
    photoURL: '',
    email: ''
  });
  const { wishlistCount } = useWishlist();

  useEffect(() => {
    const fetchProfile = async () => {
      if (!currentUser) return;

      try {
        const profileDoc = await getDoc(doc(db, 'userProfiles', currentUser.uid));
        if (profileDoc.exists()) {
          const data = profileDoc.data();
          // Initialize profile with photoURL if it doesn't exist
          if (!data.hasOwnProperty('photoURL')) {
            await setDoc(doc(db, 'userProfiles', currentUser.uid), {
              ...data,
              photoURL: '',
              updatedAt: new Date().toISOString()
            }, { merge: true });
          }
          setProfile({
            displayName: data.displayName || '',
            bio: data.bio || '',
            photoURL: data.photoURL || '',
            email: currentUser.email
          });
        } else {
          // Create new profile document if it doesn't exist
          const initialProfile = {
            displayName: '',
            bio: '',
            photoURL: '',
            email: currentUser.email,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          await setDoc(doc(db, 'userProfiles', currentUser.uid), initialProfile);
          setProfile(initialProfile);
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
        toast.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [currentUser]);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) {
      console.log('No file selected');
      return;
    }

    setUploadLoading(true);
    setImageLoading(true); // Reset image loading state
    console.log('Starting upload process...');

    try {
      if (!currentUser) {
        throw new Error('No authenticated user');
      }

      // Validate file type and size
      if (!file.type.startsWith('image/')) {
        throw new Error('Please upload an image file');
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error('Image size should be less than 5MB');
      }

      // Create storage reference with metadata
      const timestamp = Date.now();
      const filename = `profile_${timestamp}.${file.name.split('.').pop()}`;
      const storagePath = `profile-images/${currentUser.uid}/${filename}`;
      const storageRef = ref(storage, storagePath);

      // Set up metadata with CORS headers
      const metadata = {
        contentType: file.type,
        customMetadata: {
          'uploadedBy': currentUser.uid,
          'uploadedAt': new Date().toISOString()
        },
        cacheControl: 'no-cache, no-store'
      };

      // Upload with metadata
      console.log('Starting upload with metadata...');
      const uploadResult = await uploadBytes(storageRef, file, metadata);
      console.log('Upload completed successfully');

      // Get download URL with cache buster
      const downloadURL = await getDownloadURL(uploadResult.ref);
      const urlWithCacheBuster = `${downloadURL}?t=${timestamp}`;
      console.log('Got download URL:', urlWithCacheBuster);

      // Update Firestore
      const userProfileRef = doc(db, 'userProfiles', currentUser.uid);
      await updateDoc(userProfileRef, {
        photoURL: urlWithCacheBuster,
        updatedAt: new Date().toISOString()
      });

      // Force browser to reload the image by creating a new Image object
      const preloadImage = new Image();
      preloadImage.onload = () => {
        // Update local state with new URL only after image is preloaded
        setProfile(prevProfile => ({
          ...prevProfile,
          photoURL: urlWithCacheBuster
        }));
        setImageLoading(false);
        toast.success('Profile picture updated successfully');
      };

      preloadImage.onerror = (error) => {
        console.error('Error preloading new image:', error);
        toast.error('Failed to load the new profile picture');
        setImageLoading(false);
      };

      // Start loading the new image
      preloadImage.src = urlWithCacheBuster;

    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to update profile picture');
      setImageLoading(false);
    } finally {
      setUploadLoading(false);
    }
  };

  const handleRemoveImage = async () => {
    if (!profile.photoURL) return;

    setUploadLoading(true);
    try {
      // Delete from storage using the full path from the URL
      const oldUrl = new URL(profile.photoURL);
      const oldPath = decodeURIComponent(oldUrl.pathname.split('/o/')[1].split('?')[0]);
      const oldRef = ref(storage, oldPath);
      await deleteObject(oldRef);

      // Update Firestore userProfiles collection
      const userProfileRef = doc(db, 'userProfiles', currentUser.uid);
      await updateDoc(userProfileRef, {
        photoURL: '',
        updatedAt: new Date().toISOString()
      });

      // Update local state
      setProfile(prev => ({
        ...prev,
        photoURL: ''
      }));

      toast.success('Profile picture removed successfully');
    } catch (error) {
      console.error('Error removing image:', error);
      toast.error('Failed to remove image');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleSaveChanges = async () => {
    try {
      const userDocRef = doc(db, 'userProfiles', currentUser.uid);
      await updateDoc(userDocRef, {
        displayName: profile.displayName,
        bio: profile.bio,
        updatedAt: new Date().toISOString()
      });

      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    }
  };

  // Update the image component to handle loading states
  const [imageLoading, setImageLoading] = useState(true);

  const handleImageLoad = () => {
    setImageLoading(false);
  };

  const handleImageError = (e) => {
    console.error('Error loading profile image');
    setImageLoading(false);
    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.displayName || 'User')}&background=0D9488&color=fff`;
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
      <div className="max-w-2xl mx-auto">
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
          {/* Profile Header */}
          <div className="p-6 sm:p-8 border-b border-gray-200 dark:border-gray-700">
            <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6">
              {/* Profile Picture */}
              <div className="relative group">
                <div className="relative w-32 h-32">
                  {imageLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-full">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-500"></div>
                    </div>
                  )}
                  <img
                    key={profile.photoURL}
                    src={profile.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.displayName || 'User')}&background=0D9488&color=fff`}
                    alt="Profile"
                    onError={handleImageError}
                    onLoad={handleImageLoad}
                    className={`w-full h-full rounded-full object-cover border-4 border-white shadow-lg transition-opacity duration-300 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                  />
                </div>
                {/* Image Upload Controls */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full"></div>
                  <div className="relative flex space-x-2">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadLoading}
                      className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors"
                      title="Upload new picture"
                    >
                      <CameraIcon className="h-5 w-5 text-gray-700" />
                    </button>
                    {profile.photoURL && (
                      <button
                        onClick={handleRemoveImage}
                        disabled={uploadLoading}
                        className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors"
                        title="Remove picture"
                      >
                        <XCircleIcon className="h-5 w-5 text-red-600" />
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  className="hidden"
                />
                {uploadLoading && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full"></div>
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
                  </div>
                )}
              </div>

              {/* Profile Info */}
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    {isEditing ? (
                      <input
                        type="text"
                        value={profile.displayName}
                        onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                        className="text-2xl font-bold bg-transparent border-b-2 border-teal-500 focus:outline-none dark:text-white"
                        placeholder="Your name"
                      />
                    ) : (
                      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        {profile.displayName || 'Add your name'}
                      </h1>
                    )}
                    <p className="text-sm text-gray-500 dark:text-gray-400">{profile.email}</p>
                    <div className="flex items-center mt-2 text-sm text-gray-500 dark:text-gray-400">
                      <BookmarkIcon className="h-5 w-5 mr-1 text-teal-500" />
                      <span>{wishlistCount || 0} books in wishlist</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="p-2 text-gray-500 hover:text-teal-600 transition-colors"
                  >
                    <PencilIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bio Section */}
          <div className="p-6 sm:p-8">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Bio</h3>
                {isEditing ? (
                  <textarea
                    value={profile.bio}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="Tell us about yourself..."
                  />
                ) : (
                  <p className="text-gray-500 dark:text-gray-400">
                    {profile.bio || 'No bio yet'}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              {isEditing && (
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveChanges}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
                  >
                    Save Changes
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile; 