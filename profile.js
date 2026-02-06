import { auth, db } from "./firebase-config.js";
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  setDoc,
  doc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  // Expose saveProfile only after auth is ready
  window.saveProfile = async function () {
    const nameEl = document.getElementById("name");
    const bioEl = document.getElementById("bio");
    const teachEl = document.getElementById("teach");
    const learnEl = document.getElementById("learn");

    if (!nameEl || !bioEl || !teachEl || !learnEl) {
      alert("Profile form elements not found");
      return;
    }

    const name = nameEl.value.trim();
    const bio = bioEl.value.trim();

    const teachSkills = teachEl.value
      .split(",")
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const learnSkills = learnEl.value
      .split(",")
      .map(s => s.trim())
      .filter(s => s.length > 0);

    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          name,
          bio,
          teachSkills,
          learnSkills,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      alert("Profile saved successfully");
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };
});
