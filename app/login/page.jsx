'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleClear = (field) => {
    setFormData((prev) => ({ ...prev, [field]: '' }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const newErrors = {};
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) return;

    setIsLoading(true);
    setErrors({}); // Clear previous errors
    try {
      const result = await login(formData.email, formData.password);
      
      if (result) {
        // Login successful - tokens are stored and state is updated by AuthContext
        router.push('/');
      } else {
        setErrors({ submit: 'Invalid email or password' });
      }
    } catch (err) {
      console.error('Login error:', err);
      setErrors({ submit: err.message || 'An error occurred. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EBEDF5] to-[#8E9ACB] flex items-center justify-center p-8">
      <div className="w-full max-w-7xl flex gap-12 items-center">
        {/* Left Side - Sign In Form */}
        <div className="flex-1 max-w-[680px]">
          {/* Toggle and Logo */}
          <div className="flex items-center justify-between mb-8">
            <div className="relative w-[67.67px] h-[29px] bg-white rounded-[18.59px] shadow-inner border border-[#3B1B5C]/25">
              <div className="absolute left-[5.58px] top-1/2 transform -translate-y-1/2 w-[21.94px] h-[21.94px] bg-gradient-to-b from-[#ACBBF5] to-[#555094] rounded-full shadow-sm"></div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-[76.33px] h-[43.03px] border border-[#3B1B5C] rounded flex items-center justify-center">
                <div className="w-[68.71px] h-[37.39px] border border-[#3B1B5C] rounded relative">
                  <div className="absolute right-[5.22px] top-[3.25px] w-[5.22px] h-[3.25px] bg-[#3B1B5C]"></div>
                  <div className="absolute left-[7.34px] bottom-[7.62px] w-[7.34px] h-[7.62px] bg-[#3B1B5C]"></div>
                </div>
              </div>
              <h1 className="text-[40px] text-[#3B1B5C]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                KoaLab
              </h1>
            </div>
          </div>

          <div className="h-[0.5px] bg-[#736EAE] mb-8"></div>

          {/* Title */}
          <h2 className="text-[64px] text-[#3B1B5C] leading-[60px] mb-12" style={{ fontFamily: 'var(--font-dx-aiter), system-ui, sans-serif' }}>
            Jump in the forest.
          </h2>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email */}
            <div>
              <div className="bg-white rounded-t-[4px] h-[56px] flex flex-col">
                <div className="px-4 py-1 flex items-center gap-2 flex-1">
                  <div className="flex-1 flex flex-col justify-center">
                    <label className="text-xs text-[#3B1B5C] mb-0.5" style={{ fontFamily: 'var(--font-inter), sans-serif', letterSpacing: '0.40px', lineHeight: '16px' }}>
                      Email*
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full text-base text-[#3B1B5C] outline-none bg-transparent"
                      style={{ fontFamily: 'var(--font-inter), sans-serif', letterSpacing: '0.50px', lineHeight: '24px' }}
                      placeholder=""
                    />
                  </div>
                  {formData.email && (
                    <button
                      type="button"
                      onClick={() => handleClear('email')}
                      className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100"
                    >
                      <div className="w-5 h-5 bg-[#3B1B5C] rounded"></div>
                    </button>
                  )}
                </div>
                <div className="h-[1px] bg-[#3B1B5C]"></div>
              </div>
              {errors.email && (
                <p className="text-xs text-red-500 mt-1">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="bg-white rounded-t-[4px] h-[56px] flex flex-col">
                <div className="px-4 py-1 flex items-center gap-2 flex-1">
                  <div className="flex-1 flex flex-col justify-center">
                    <label className="text-xs text-[#3B1B5C] mb-0.5" style={{ fontFamily: 'var(--font-inter), sans-serif', letterSpacing: '0.40px', lineHeight: '16px' }}>
                      Password*
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      className="w-full text-base text-[#3B1B5C] outline-none bg-transparent"
                      style={{ fontFamily: 'var(--font-inter), sans-serif', letterSpacing: '0.50px', lineHeight: '24px' }}
                      placeholder=""
                    />
                  </div>
                  {formData.password && (
                    <button
                      type="button"
                      onClick={() => handleClear('password')}
                      className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100"
                    >
                      <div className="w-5 h-5 bg-[#3B1B5C] rounded"></div>
                    </button>
                  )}
                </div>
                <div className="h-[1px] bg-[#3B1B5C]"></div>
              </div>
              {errors.password && (
                <p className="text-xs text-red-500 mt-1">{errors.password}</p>
              )}
            </div>

            {/* Submit Button and Sign Up Link */}
            <div className="flex items-center gap-4 pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="px-10 py-2.5 bg-[#EBEEF5] border border-[#736EAE] rounded-[20px] shadow-[-2px_4px_0px_#736EAE] text-base text-[#736EAE] font-semibold hover:bg-[#E0E4F0] transition-colors disabled:opacity-50"
                style={{ fontFamily: 'var(--font-inter), sans-serif', fontWeight: 600 }}
              >
                {isLoading ? 'Loading...' : 'Sign In'}
              </button>
              
              <Link
                href="/register"
                className="text-base text-[#736EAE] font-semibold underline hover:text-[#5a5489] transition-colors"
                style={{ fontFamily: 'var(--font-inter), sans-serif', fontWeight: 600 }}
              >
                Don't have an account? Sign up.
              </Link>
            </div>

            {errors.submit && (
              <p className="text-sm text-red-500 mt-2">{errors.submit}</p>
            )}
          </form>
        </div>

        {/* Right Side - Laptop Mockup (Placeholder) */}
        <div className="flex-1 hidden lg:block">
          <div className="relative">
            {/* Laptop Frame */}
            <div className="bg-gray-800 rounded-lg p-2 shadow-2xl">
              <div className="bg-[#EBEEF5] rounded overflow-hidden aspect-video">
                {/* Calendar Preview - Simplified */}
                <div className="p-4 h-full overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border border-[#3B1B5C] rounded"></div>
                      <span className="text-xs text-[#6F5C82]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        Search To Do, Assignment, Groups ...
                      </span>
                    </div>
                  </div>
                  <h3 className="text-lg text-[#3B1B5C] mb-2" style={{ fontFamily: 'var(--font-dx-lactos), system-ui, sans-serif' }}>
                    Keep on track
                  </h3>
                  <div className="text-xs text-[#736EAE] mb-4" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                    November 17-23
                  </div>
                  {/* Calendar grid preview */}
                  <div className="grid grid-cols-7 gap-1">
                    {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
                      <div key={i} className="bg-white rounded p-1 text-center text-xs text-[#574669]">
                        {day}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
