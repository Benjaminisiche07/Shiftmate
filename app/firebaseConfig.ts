import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBWqHystct57sYX_2R1dueQhQfvXmpL0_g",
  authDomain: "shiftmate-21c53.firebaseapp.com",
  projectId: "shiftmate-21c53",
  storageBucket: "shiftmate-21c53.firebasestorage.app",
  messagingSenderId: "709246836028",
  appId: "1:709246836028:web:1ff7e46f7be155e879d239",
  measurementId: "G-QQHJX8Z52B"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);