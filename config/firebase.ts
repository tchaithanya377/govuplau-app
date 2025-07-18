import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyCm5lzjDlV_fW89gIPFd8q0xKvsT704q1Y",
  authDomain: "milk-product-10ebe.firebaseapp.com",
  projectId: "milk-product-10ebe",
  storageBucket: "milk-product-10ebe.firebasestorage.app",
  messagingSenderId: "495730763036",
  appId: "1:495730763036:web:94e692f5a799982c8586d9",
  measurementId: "G-9Z2FNEPBJ6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;