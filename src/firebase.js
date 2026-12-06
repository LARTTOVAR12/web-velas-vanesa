import { initializeApp } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  projectId: "velas-vanesa-lt",
  appId: "1:1059611042237:web:6f9112f776099ba0caf2d4",
  storageBucket: "velas-vanesa-lt.firebasestorage.app",
  apiKey: "AIzaSyArH-X6GgFk0V7tJr4c1l34xib9HHUmGKw",
  authDomain: "velas-vanesa-lt.firebaseapp.com",
  messagingSenderId: "1059611042237",
  projectNumber: "1059611042237",
  version: "2"
};

export const app = initializeApp(firebaseConfig);

let firestoreInstance;
try {
  firestoreInstance = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });
} catch {
  firestoreInstance = getFirestore(app);
}

export const db = firestoreInstance;
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
