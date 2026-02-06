// js/auth.js (Firebase v10 – modular)

import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Signup
async function signupUser() {
  const name = document.getElementById("fullname").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, "users", cred.user.uid), {
      name,
      email,
      createdAt: serverTimestamp()
    });
    window.location.href = "explore.html";
  } catch (err) {
    alert(err.message);
  }
}

// Login
async function loginUser() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    alert("Login Successful!");
    window.location.href = "explore.html";
  } catch (err) {
    alert(err.message);
  }
}

// Logout
async function logout() {
  await signOut(auth);
  alert("Logged out");
  window.location.href = "login.html";
}

// Google Login
async function googleLogin() {
  const provider = new GoogleAuthProvider();

  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    await setDoc(
      doc(db, "users", user.uid),
      {
        name: user.displayName || "",
        email: user.email,
        bio: "",
        teachSkills: [],
        learnSkills: [],
        createdAt: serverTimestamp()
      },
      { merge: true }
    );

    window.location.href = "explore.html";
  } catch (err) {
    alert(err.message);
  }
}

// Button bindings
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("loginBtn")?.addEventListener("click", loginUser);
  document.getElementById("signupBtn")?.addEventListener("click", signupUser);
  document.getElementById("googleLogin")?.addEventListener("click", googleLogin);
});

// Expose logout globally for navbar button
window.logout = logout;