import React, { createContext, useContext, useState, useEffect } from 'react';
import API from '../utils/api';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { auth, hasValidFirebaseConfig } from '../firebase';

const AuthContext = createContext();

const clearPhoneRecaptcha = () => {
  try {
    if (window.recaptchaVerifier) {
      window.recaptchaVerifier.clear();
      window.recaptchaVerifier = null;
    }
  } catch {
    window.recaptchaVerifier = null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const ensureFirebaseReady = () => {
    if (!hasValidFirebaseConfig || !auth) {
      throw new Error('Firebase is not configured. Please set REACT_APP_FIREBASE_* values in client .env');
    }
  };

  const login = async (email, password, role) => {
    const { data } = await API.post('/auth/login', { email, password, role });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data));
    setUser(data);
    return data;
  };

  const persistSession = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data));
    setUser(data);
    return data;
  };

  const register = async (formData) => {
    const { data } = await API.post('/auth/register', formData);
    return persistSession(data);
  };

  const loginWithGoogle = async (role = 'patient') => {
    ensureFirebaseReady();
    const provider = new GoogleAuthProvider();
    const credential = await signInWithPopup(auth, provider);
    const idToken = await credential.user.getIdToken();
    const { data } = await API.post('/auth/firebase/google', { idToken, role });
    return persistSession(data);
  };

  const sendPhoneOtp = async (phoneNumber) => {
    ensureFirebaseReady();
    const e164 = String(phoneNumber).replace(/\s/g, '');
    if (!/^\+[1-9]\d{6,14}$/.test(e164)) {
      throw new Error('Use international format with + and country code (example: +918123456789).');
    }
    clearPhoneRecaptcha();
    window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible'
    });
    return signInWithPhoneNumber(auth, e164, window.recaptchaVerifier);
  };

  const loginWithPhoneOtp = async (confirmationResult, otp, role = 'patient', name = '') => {
    ensureFirebaseReady();
    const credential = await confirmationResult.confirm(otp);
    const idToken = await credential.user.getIdToken();
    const { data } = await API.post('/auth/firebase/phone', { idToken, role, name });
    return persistSession(data);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      login,
      register,
      logout,
      loading,
      hasValidFirebaseConfig,
      loginWithGoogle,
      sendPhoneOtp,
      loginWithPhoneOtp
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
