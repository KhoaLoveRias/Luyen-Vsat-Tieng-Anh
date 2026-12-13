import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { registerFirebaseAuth } from './utils/apiAuth';

/**
 * Cấu hình Firebase cho ứng dụng V-SAT Practice.
 * Bạn hãy dán thông tin dự án Firebase của bạn vào các placeholder bên dưới
 * (hoặc cấu hình qua biến môi trường VITE_FIREBASE_*).
 */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCKTWFfYrzuvfXO4g9cbL1BUf0IgWJxaJY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'vsat-cb9d6.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'vsat-cb9d6',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'vsat-cb9d6.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '222800543727',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID || '1:222800543727:web:ee3dc0565ffb7ce60fc01a',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-KNR2CBDYKZ',
};

export const isFirebaseConfigured = Boolean(
  typeof firebaseConfig.apiKey === 'string' &&
    firebaseConfig.apiKey.trim().length > 0 &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    typeof firebaseConfig.projectId === 'string' &&
    firebaseConfig.projectId.trim().length > 0 &&
    !firebaseConfig.projectId.startsWith('YOUR_')
);

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
registerFirebaseAuth(auth);
export const db = getFirestore(app);

export function usernameToEmail(username) {
  const clean = String(username || '').trim().toLowerCase();
  return `${clean}@vsat.local`;
}

export function validateUsername(username) {
  const clean = String(username || '').trim();
  if (clean.length < 3 || clean.length > 30) {
    return 'Tên đăng nhập phải từ 3 đến 30 ký tự.';
  }
  if (!/^[a-z0-9._-]+$/i.test(clean)) {
    return 'Tên đăng nhập chỉ được gồm chữ cái không dấu, số và ký tự . _ -';
  }
  return '';
}
