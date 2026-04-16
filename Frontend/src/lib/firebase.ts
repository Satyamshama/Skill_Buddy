import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyC5BSRIvNaBfI2Vae-4pz6khvs76WR7mY8",
  authDomain: "skill-buddy-cb792.firebaseapp.com",
  projectId: "skill-buddy-cb792",
  storageBucket: "skill-buddy-cb792.firebasestorage.app",
  messagingSenderId: "713224980769",
  appId: "1:713224980769:web:04c0d4f4748ecdab895660",
  measurementId: "G-BS8WZX5JPN",
};

const app = initializeApp(firebaseConfig);

void isSupported().then((supported) => {
  if (supported) {
    getAnalytics(app);
  }
});

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
