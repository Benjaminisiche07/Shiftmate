import {initializeApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';
import {getFirestore} from 'firebase/firestore';
import {getStorage} from 'firebase/storage';


const firebaseConfig = {
    apikey: "PASTE HERE YOUR FIREBASE API KEY",
    authDomain: "PASTE HERE YOUR FIREBASE AUTH DOMAIN",
    projectID: "PASTE HERE YOUR FIREBASE PROJECT ID",
    storageBucket: "PASTE HERE YOUR FIREBASE STORAGE BUCKET",
    messagingSenderID: "PASTE HERE YOUR FIREBASE MESSAGING SENDER ID",
    appID: "PASTE HERE YOUR FIREBASE APP ID"
};

// Initialize Firebase 
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
