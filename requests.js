import { auth, db } from "./firebase-config.js";
import {
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
let receivedTab, sentTab, connectionsTab;
let receivedList, sentList, connectionsList;
const safeArray = (arr) => Array.isArray(arr) ? arr : [];

document.addEventListener("DOMContentLoaded", () => {
  receivedTab = document.getElementById("received");
  sentTab = document.getElementById("sent");
  connectionsTab = document.getElementById("connections");
  receivedList = document.getElementById("received-list");
  sentList = document.getElementById("sent-list");
  connectionsList = document.getElementById("connections-list");

  if (!receivedTab || !sentTab || !connectionsTab) {
    console.error("Request tabs not found in DOM. Check IDs: received, sent, connections");
    return;
  }

  onAuthStateChanged(auth, user => {
    if (!user) {
      window.location.href = "login.html";
    } else {
      loadRequests(user.uid);
      showTab("received");
    }
  });

  // Attach click handler to tab buttons
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;

    const tab = btn.getAttribute("data-tab");
    if (tab) showTab(tab);
  });
});

let requests = [];
let usersMap = {};

async function loadRequests(uid) {
  usersMap = {};
  requests = [];

  // Load users
  const usersSnap = await getDocs(collection(db, "users"));
  usersSnap.forEach(d => {
    usersMap[d.id] = { uid: d.id, ...d.data() };
  });

  // Load requests
  const reqSnap = await getDocs(collection(db, "requests"));
  reqSnap.forEach(d => {
    const data = d.data();
    if (!data) return;
    requests.push({
      id: d.id,
      from: data.from || data.fromUserId,
      to: data.to || data.toUserId,
      status: data.status || "pending"
    });
  });

  renderRequests(uid);
}

function renderRequests(uid) {
  receivedList.innerHTML = "";
  sentList.innerHTML = "";
  connectionsList.innerHTML = "";

  requests.forEach(req => {
    const sender = usersMap[req.from] || {
      uid: req.from,
      name: "Unknown User",
      teachSkills: [],
      learnSkills: []
    };

    const receiver = usersMap[req.to] || {
      uid: req.to,
      name: "Unknown User",
      teachSkills: [],
      learnSkills: []
    };

    // Received requests
    if (req.to === uid && req.status === "pending") {
      const card = document.createElement("div");
      card.innerHTML = cardUI(req, sender, true);
      receivedList.appendChild(card.firstElementChild);
    }

    // Sent requests
    if (req.from === uid && req.status === "pending") {
      const card = document.createElement("div");
      card.innerHTML = cardUI(req, receiver, false);
      sentList.appendChild(card.firstElementChild);
    }

    // Connections (accepted)
    if ((req.to === uid || req.from === uid) && req.status === "accepted") {
      const otherPerson = req.from === uid ? receiver : sender;
      const card = document.createElement("div");
      card.innerHTML = connectionUI(req, otherPerson);
      connectionsList.appendChild(card.firstElementChild);
    }
  });

  if (!receivedList.innerHTML) receivedList.innerHTML = "<p>No incoming requests</p>";
  if (!sentList.innerHTML) sentList.innerHTML = "<p>No sent requests</p>";
  if (!connectionsList.innerHTML) connectionsList.innerHTML = "<p>No connections yet</p>";
}

function cardUI(req, user, isReceived) {
  const acceptBtn = isReceived 
    ? `<button onclick="window.acceptRequest('${req.id}')" class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-medium transition">Accept</button>`
    : '';
  
  const rejectBtn = isReceived 
    ? `<button onclick="window.rejectRequest('${req.id}')" class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded font-medium transition">Reject</button>`
    : '';

  return `
    <div class="bg-white p-4 mb-4 shadow rounded">
      <h3 class="font-bold text-lg">${user.name || "Unknown User"}</h3>
      <p class="text-sm text-gray-600 mt-1">${user.bio || ""}</p>
      <p class="text-gray-800 mt-2"><strong>Teach:</strong> ${safeArray(user.teachSkills).join(", ") || "—"}</p>
      <p><strong>Learn:</strong> ${safeArray(user.learnSkills).join(", ") || "—"}</p>

      ${
        isReceived
        ? `<div class="mt-4 flex gap-3">
            ${acceptBtn}
            ${rejectBtn}
          </div>`
        : `<p class="text-blue-600 mt-3 italic">Pending...</p>`
      }
    </div>
  `;
}

function connectionUI(req, user) {
  return `
    <div class="bg-white p-4 mb-4 shadow rounded">
      <h3 class="font-bold text-lg">${user.name || "User"}</h3>
      <p class="text-sm text-gray-600 mt-1">${user.bio || ""}</p>

      <button onclick="openChat('${user.uid || ""}')"
        class="mt-3 bg-blue-600 text-white px-4 py-2 rounded">
        Message
      </button>
    </div>
  `;
}

async function acceptRequest(id) {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      alert("You must be logged in to accept requests");
      return;
    }

    // Find the request
    const request = requests.find(r => r.id === id);
    if (!request) {
      alert("Request not found");
      return;
    }

    // Verify current user is the receiver
    if (request.to !== currentUser.uid) {
      alert("You cannot accept this request");
      return;
    }

    await updateDoc(doc(db, "requests", id), { status: "accepted" });
    // Reload requests from database to ensure sync
    loadRequests(currentUser.uid);
    showTab("connections");
  } catch (error) {
    console.error("Error accepting request:", error);
    alert("Failed to accept request. Please try again.");
  }
}

async function rejectRequest(id) {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      alert("You must be logged in to reject requests");
      return;
    }

    // Find the request
    const request = requests.find(r => r.id === id);
    if (!request) {
      alert("Request not found");
      return;
    }

    // Verify current user is the receiver
    if (request.to !== currentUser.uid) {
      alert("You cannot reject this request");
      return;
    }

    await updateDoc(doc(db, "requests", id), { status: "rejected" });
    // Reload requests from database to ensure sync
    loadRequests(currentUser.uid);
    showTab("received");
  } catch (error) {
    console.error("Error rejecting request:", error);
    alert("Failed to reject request. Please try again.");
  }
}


// TAB SWITCH HANDLER
function showTab(tab) {
  if (!receivedTab || !sentTab || !connectionsTab) {
    console.error("Tabs missing in DOM");
    return;
  }

  receivedTab.classList.add("hidden");
  sentTab.classList.add("hidden");
  connectionsTab.classList.add("hidden");

  if (!document.querySelectorAll(".tab-btn").length) return;
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.classList.remove("bg-blue-600", "text-white");
    btn.classList.add("bg-gray-200");
  });
  

  if (tab === "received") {
    receivedTab.classList.remove("hidden");
    const btn = document.querySelector('[data-tab="received"]');
    if (btn) btn.classList.add("bg-blue-600", "text-white");
  } else if (tab === "sent") {
    sentTab.classList.remove("hidden");
    const btn = document.querySelector('[data-tab="sent"]');
    if (btn) btn.classList.add("bg-blue-600", "text-white");
  } else {
    connectionsTab.classList.remove("hidden");
    const btn = document.querySelector('[data-tab="connections"]');
    if (btn) btn.classList.add("bg-blue-600", "text-white");
  }
}
function openChat(userId) {
  if (!userId || userId === auth.currentUser.uid) {
    alert("Invalid chat user");
    return;
  }
  // Navigate to chat page and include the target user id as a query param
  window.location.href = `chat.html?user=${encodeURIComponent(userId)}`;
}

// Expose functions to window for onclick handlers
window.acceptRequest = acceptRequest;
window.rejectRequest = rejectRequest;
window.openChat = openChat;
window.showTab = showTab;