import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
  const { signInWithGoogle, continueAsGuest, user, loading } = useAuth();

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-[#080810] px-6 overflow-hidden relative">
      {/* Background gradient orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[400px] h-[400px] rounded-full bg-blue-900/20 blur-[80px]" />
        <div className="absolute bottom-1/4 left-1/3 w-[300px] h-[300px] rounded-full bg-purple-900/15 blur-[60px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-sm flex flex-col items-center relative z-10"
      >
        {/* Logo */}
        <div className="mb-8 text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="text-6xl mb-4"
          >
            🌿
          </motion.div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Eden Novel</h1>
          <p className="text-gray-500 text-sm mt-2">Your AI-powered visual novel engine</p>
        </div>

        {/* Auth card */}
        <div className="w-full bg-white/[0.04] border border-white/10 rounded-2xl p-6 space-y-4 backdrop-blur-sm">
          <div className="text-center mb-2">
            <p className="text-gray-400 text-sm">Sign in to save your stories to the cloud, or continue locally as a guest.</p>
          </div>

          {/* Google sign in */}
          <button
            onClick={signInWithGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white text-gray-900 font-semibold text-sm py-3.5 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
              <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
              <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
              <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
            </svg>
            Sign in with Google
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-gray-600 text-xs">or</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Guest mode */}
          <button
            onClick={continueAsGuest}
            className="w-full py-3.5 rounded-xl border border-white/10 text-gray-300 text-sm font-medium hover:bg-white/5 transition-colors"
          >
            Continue as Guest
          </button>

          <p className="text-center text-gray-600 text-xs leading-relaxed">
            Guest mode stores everything locally on your device.
            Sign in to enable cloud saves across devices.
          </p>
        </div>

        <p className="text-gray-700 text-xs mt-6 text-center">
          Your stories are yours. We never share your data.
        </p>
      </motion.div>
    </div>
  );
}
