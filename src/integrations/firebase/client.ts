import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDmFnljVkLua8ha_fRJ1oMi95Mx6mjjasE",
  authDomain: "chill-thrive-922.firebaseapp.com",
  projectId: "chill-thrive-922",
  storageBucket: "chill-thrive-922.firebasestorage.app",
  messagingSenderId: "551346867607",
  appId: "1:551346867607:web:700924c9532a6bd54ac8d2",
  measurementId: "G-KHQP139L3V"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
