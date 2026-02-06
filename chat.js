// chat.js (Firebase v9 compatible)

import { auth, db } from "./firebase-config.js";
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  setDoc,
  orderBy,
  onSnapshot,
  serverTimestamp,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let currentUserId = null;
let activeChatUserId = null;
let chatId = null;

// DOM
const chatList = document.getElementById("chatList");
const chatHeader = document.getElementById("chatHeader");
const chatBox = document.getElementById("chatBox");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");

// ✅ AUTH CHECK
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  currentUserId = user.uid;
  loadChatList();
  // If a user id is provided in the URL (e.g. from Requests 'Message' button), auto-open that chat
  try {
    const params = new URLSearchParams(window.location.search);
    const target = params.get('user');
    if (target) {
      const userSnap = await getDoc(doc(db, 'users', target));
      const name = userSnap && userSnap.exists() ? userSnap.data().name : 'User';
      openChat(target, name);
    }
  } catch (err) {
    console.warn('Failed to auto-open chat from URL:', err);
  }
});

// ✅ LOAD CHAT LIST FROM CHATS COLLECTION
async function loadChatList() {
  chatList.innerHTML = "Loading...";

  const q = query(
    collection(db, "chats"),
    where("users", "array-contains", currentUserId)
  );

  const snapshot = await getDocs(q);
  chatList.innerHTML = "";

  if (snapshot.empty) {
    chatList.innerHTML = "<p class='p-4'>No chats yet</p>";
    return;
  }

  snapshot.forEach(async (chatDoc) => {
    const chatData = chatDoc.data();
    const otherUserId = chatData.users.find(id => id !== currentUserId);

    const userDoc = await getDoc(doc(db, "users", otherUserId));
    const name = userDoc.exists() ? userDoc.data().name : "User";

    const div = document.createElement("div");
    div.className = "p-4 border-b cursor-pointer hover:bg-gray-100";
    div.textContent = name;

    div.onclick = () => openChat(otherUserId, name);
    chatList.appendChild(div);
  });
}

// ✅ OPEN CHAT (ENSURE CHAT DOCUMENT EXISTS)
async function openChat(userId, name) {
  activeChatUserId = userId;
  chatId = [currentUserId, userId].sort().join("_");

  chatHeader.textContent = name;
  chatBox.innerHTML = "";
  messageInput.disabled = false;
  sendBtn.disabled = false;

  const chatRef = doc(db, "chats", chatId);
  const chatSnap = await getDoc(chatRef);

  if (!chatSnap.exists()) {
    await setDoc(chatRef, {
      users: [currentUserId, userId],
      createdAt: serverTimestamp()
    });
  }

  listenForMessages();
}

// ✅ SEND MESSAGE
sendBtn.onclick = async () => {
  const text = messageInput.value.trim();
  if (!text || !chatId) return;

  await addDoc(
    collection(db, "chats", chatId, "messages"),
    {
      text,
      sender: currentUserId,
      timestamp: serverTimestamp()
    }
  );

  messageInput.value = "";
};

// ✅ RECEIVE MESSAGES (REALTIME)
function listenForMessages() {
  const q = query(
    collection(db, "chats", chatId, "messages"),
    orderBy("timestamp")
  );

  onSnapshot(q, (snapshot) => {
    chatBox.innerHTML = "";

    snapshot.forEach(doc => {
      const msg = doc.data();
      const mine = msg.sender === currentUserId;

      const messageDiv = document.createElement("div");
      messageDiv.className = `flex ${mine ? "justify-end" : "justify-start"} mb-2`;
      
      const textDiv = document.createElement("div");
      textDiv.className = `px-3 py-2 rounded text-white ${mine ? "bg-blue-600" : "bg-gray-600"}`;
      textDiv.textContent = msg.text;
      
      messageDiv.appendChild(textDiv);
      chatBox.appendChild(messageDiv);
    });

    chatBox.scrollTop = chatBox.scrollHeight;
  });
}