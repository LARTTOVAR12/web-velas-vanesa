import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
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

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
