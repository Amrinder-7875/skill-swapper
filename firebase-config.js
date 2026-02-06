// firebase-config.js (Firebase v10 – modular)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// 🔥 Your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyDGlB2u-e3pkE9kWoDBE57EndzuUPCKqtg",
  authDomain: "skillswap-c8329.firebaseapp.com",
  projectId: "skillswap-c8329",
  storageBucket: "skillswap-c8329.appspot.com",
  messagingSenderId: "204254560",
  appId: "1:204254560:web:3d61aaf4c423e227f34205",
  measurementId: "G-78VPFZ27W5"
};

// Init Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
