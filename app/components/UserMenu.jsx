'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function UserMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [profilePic, setProfilePic] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('profilePic') || null;
    }
    return null;
  });
  const menuRef = useRef(null);
  const { logout } = useAuth();
  const router = useRouter();

  // Listen for profile picture updates
  useEffect(() => {
    const handleStorageChange = () => {
      if (typeof window !== 'undefined') {
        const savedPic = localStorage.getItem('profilePic');
        setProfilePic(savedPic);
      }
    };

    // Listen for storage events (from other tabs/windows)
    window.addEventListener('storage', handleStorageChange);
    
    // Also check on mount and when modal closes
    handleStorageChange();

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [showEditModal]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSignOut = async () => {
    await logout();
    router.push('/login');
  };

  const handleEditProfile = () => {
    setShowEditModal(true);
    setIsOpen(false);
  };

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300 transition-colors overflow-hidden"
          title="User Menu"
        >
          {profilePic ? (
            <img
              src={profilePic}
              alt="Profile"
              className="w-full h-full object-cover"
            />
          ) : (
            <svg className="w-6 h-6 text-[#3B1B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          )}
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
            <div className="py-1">
              <button
                onClick={handleEditProfile}
                className="w-full text-left px-4 py-2 text-sm text-[#3B1B5C] hover:bg-gray-100 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Edit Profile
              </button>
              <div className="border-t border-gray-200 my-1"></div>
              <button
                onClick={handleSignOut}
                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign Out
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <EditProfileModal 
          onClose={() => setShowEditModal(false)}
          onProfilePicUpdate={(pic) => {
            setProfilePic(pic);
            if (typeof window !== 'undefined') {
              localStorage.setItem('profilePic', pic);
            }
          }}
        />
      )}
    </>
  );
}

function EditProfileModal({ onClose, onProfilePicUpdate }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    profilePic: null,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [preview, setPreview] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('profilePic') || null;
    }
    return null;
  });

  useEffect(() => {
    // Fetch current user data
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      if (typeof window === 'undefined') return;
      const accessToken = localStorage.getItem('accessToken');
      if (!accessToken) return;
      
      // Load from localStorage first
      const savedPic = localStorage.getItem('profilePic');
      if (savedPic) {
        setPreview(savedPic);
      }
      
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });
      if (response.ok) {
        const user = await response.json();
        setFormData({
          name: user.name || '',
          email: user.email || '',
          profilePic: null,
        });
        // Only use server pic if localStorage doesn't have one
        if (!savedPic && user.profilePic?.path) {
          setPreview(`/${user.profilePic.path}`);
        }
      }
    } catch (err) {
      console.error('Error fetching user data:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({ ...prev, profilePic: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result;
        setPreview(dataUrl);
        // Save to localStorage immediately
        if (typeof window !== 'undefined') {
          localStorage.setItem('profilePic', dataUrl);
          if (onProfilePicUpdate) {
            onProfilePicUpdate(dataUrl);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    try {
      if (typeof window === 'undefined') return;
      const accessToken = localStorage.getItem('accessToken');
      if (!accessToken) {
        setErrors({ submit: 'Not authenticated' });
        return;
      }
      
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      if (formData.profilePic) {
        formDataToSend.append('profilePic', formData.profilePic);
      }

      const response = await fetch('/api/users', {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
        body: formDataToSend,
      });

      if (response.ok) {
        // Profile picture is already saved to localStorage in handleFileChange
        // Update the parent component
        if (preview && onProfilePicUpdate) {
          onProfilePicUpdate(preview);
        }
        onClose();
        // Optionally refresh the page to show updated profile
        // window.location.reload();
      } else {
        const data = await response.json();
        setErrors({ submit: data.error || 'Failed to update profile' });
      }
    } catch (err) {
      setErrors({ submit: 'An error occurred. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-[20px] shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl text-[#3B1B5C] font-bold" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
            Edit Profile
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile Picture */}
          <div className="flex flex-col items-center mb-4">
            <div className="relative">
              {preview ? (
                <img
                  src={preview}
                  alt="Profile preview"
                  className="w-24 h-24 rounded-full object-cover border-2 border-[#736EAE]"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center border-2 border-[#736EAE]">
                  <svg className="w-12 h-12 text-[#3B1B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              )}
              <label className="absolute bottom-0 right-0 bg-[#736EAE] text-white rounded-full p-2 cursor-pointer hover:bg-[#5a5489] transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm text-[#3B1B5C] mb-1" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
              Name
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-[#736EAE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#736EAE]"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
              required
            />
          </div>

          {/* Email (read-only) */}
          <div>
            <label className="block text-sm text-[#3B1B5C] mb-1" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
            />
            <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
          </div>

          {errors.submit && (
            <p className="text-sm text-red-500">{errors.submit}</p>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-[#736EAE] text-[#736EAE] rounded-lg hover:bg-gray-50 transition-colors"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-[#736EAE] text-white rounded-lg hover:bg-[#5a5489] transition-colors disabled:opacity-50"
              style={{ fontFamily: 'var(--font-inter), sans-serif' }}
            >
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

