import { auth, db } from "./firebase-config.js";
import {
  collection,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

let currentUserId = null;

// Check authentication
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  currentUserId = user.uid;
});

// Character counter
const description = document.getElementById('description');
const charCount = document.getElementById('charCount');

if (description) {
  description.addEventListener('input', () => {
    charCount.textContent = description.value.length;
  });
}

// Form submission
document.getElementById('postForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!currentUserId) {
    alert('Please log in first');
    return;
  }
  
  const title = document.getElementById('title').value.trim();
  const skill = document.getElementById('skill').value.trim();
  const type = document.querySelector('input[name="type"]:checked').value;
  const desc = document.getElementById('description').value.trim();
  
  if (!title || !skill || !desc) {
    alert('Please fill in all fields');
    return;
  }

  try {
    await addDoc(collection(db, "posts"), {
      userId: currentUserId,
      title,
      skill,
      type,
      description: desc,
      createdAt: serverTimestamp()
    });

    alert('Post created successfully!');
    document.getElementById('postForm').reset();
    charCount.textContent = '0';
    window.location.href = 'explore.html';
  } catch (err) {
    console.error("Error creating post:", err);
    alert('Failed to create post: ' + err.message);
  }
});