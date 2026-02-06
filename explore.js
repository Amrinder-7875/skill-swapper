import { auth, db } from "./firebase-config.js";
import {
  collection,
  getDocs,
  addDoc,
  query,
  where,
  serverTimestamp,
  orderBy,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

document.addEventListener("DOMContentLoaded", () => {
  initExplore();
});


function initExplore() {
  const postsDiv = document.getElementById("posts");
  const searchInput = document.getElementById("searchInput");
  const filterBtns = document.querySelectorAll(".filter-btn");

  if (!postsDiv) {
    console.error("Posts container not found");
    return;
  }

  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    loadPosts(postsDiv, user.uid, searchInput, filterBtns);
  });
}
async function loadPosts(container, currentUserId, searchInput, filterBtns) {
  container.innerHTML = `<p class="text-gray-500 text-center">Loading posts...</p>`;

  let allPosts = [];

  try {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();
      const authorId = data.userId;
      let authorName = 'User';
      try {
        if (authorId) {
          const userDoc = await getDoc(doc(db, 'users', authorId));
          if (userDoc.exists()) authorName = userDoc.data().name || authorName;
        }
      } catch (e) {
        console.warn('Failed to load author for post', docSnap.id, e);
      }

      allPosts.push({
        id: docSnap.id,
        userId: authorId,
        authorName,
        title: data.title,
        skill: data.skill,
        type: data.type,
        description: data.description,
        createdAt: data.createdAt
      });
    }
  } catch (err) {
    console.error('Failed to load posts:', err);
    container.innerHTML = `<p class="text-red-500 text-center">Failed to load posts</p>`;
    return;
  }

  function renderPosts(posts) {
    if (!posts.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <h3>No posts found</h3>
          <p>Be the first to create a post</p>
        </div>`;
      return;
    }

    container.innerHTML = posts.map(post => `
      <div class="card">
        <h3>${post.title || 'Untitled'}</h3>
        <p class="text-sm text-gray-600">by ${post.authorName}</p>
        <p class="text-sm mt-2"><strong>Skill:</strong> ${post.skill || '—'}</p>
        <p class="mt-3 text-gray-700">${post.description || ''}</p>

        <button
          onclick="sendRequest('${post.userId}')"
          class="btn-primary mt-4 w-full">
          🤝 Connect
        </button>
      </div>
    `).join('');
  }

  // Initial render
  renderPosts(allPosts);

  // Search
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const term = searchInput.value.toLowerCase();
      renderPosts(
        allPosts.filter(p =>
          (p.title && p.title.toLowerCase().includes(term)) ||
          (p.skill && p.skill.toLowerCase().includes(term)) ||
          (p.description && p.description.toLowerCase().includes(term)) ||
          (p.authorName && p.authorName.toLowerCase().includes(term))
        )
      );
    });
  }

  // Filter buttons (ALL / TEACH / LEARN) map to post.type
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const type = btn.dataset.filter;

      if (type === 'teach') {
        renderPosts(allPosts.filter(u => u.type === 'have' || u.type === 'teach'));
      }
      else if (type === 'learn') {
        renderPosts(allPosts.filter(u => u.type === 'learn' || u.type === 'need'));
      }
      else {
        renderPosts(allPosts);
      }
    });
  });

  document.querySelector('.filter-btn[data-filter="all"]')?.classList.add('active');
}

window.sendRequest = async (toUserId) => {
  if (!auth.currentUser) return;

  const fromUserId = auth.currentUser.uid;

  try {
    // Prevent duplicate requests
    const q = query(
      collection(db, "requests"),
      where("from", "==", fromUserId),
      where("to", "==", toUserId)
    );

    const existing = await getDocs(q);
    if (!existing.empty) {
      alert("Request already sent");
      return;
    }

    if (toUserId === fromUserId) {
      alert("You cannot send a request to yourself");
      return;
    }

    await addDoc(collection(db, "requests"), {
      from: fromUserId,
      to: toUserId,
      status: "pending",
      createdAt: serverTimestamp()
    });

    alert("Request sent successfully");
  } catch (err) {
    console.error("Failed to send request:", err);
    alert("Failed to send request");
  }
};