import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, browserLocalPersistence, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Platform } from 'react-native';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyCm5lzjDlV_fW89gIPFd8q0xKvsT704q1Y",
  authDomain: "milk-product-10ebe.firebaseapp.com",
  projectId: "milk-product-10ebe",
  storageBucket: "milk-product-10ebe.firebasestorage.app",
  messagingSenderId: "495730763036",
  appId: "1:495730763036:web:94e692f5a799982c8586d9",
  measurementId: "G-9Z2FNEPBJ6"
};

const app = initializeApp(firebaseConfig);

let auth;
if (Platform.OS === 'web') {
  auth = getAuth(app);
  auth.setPersistence(browserLocalPersistence);
} else {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage)
  });
}

export { auth };
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;