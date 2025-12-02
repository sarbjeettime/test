const API_URL = '/api';
let socket;
let currentUser = null;
let currentChatUserId = null; // null means General Group

// DOM Elements
const loginOverlay = document.getElementById('loginOverlay');
const sidebar = document.getElementById('sidebar');
const mainContent = document.getElementById('mainContent');
const adminLinks = document.getElementById('adminLinks');

// Check Login
const token = localStorage.getItem('token');
if (token) {
    initializeDashboard();
}

// Login
// Login
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();
        if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            initializeDashboard();
        } else {
            alert(data.message);
        }
    });
}

// Logout
// Logout
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.clear();
        location.reload();
    });
}

async function initializeDashboard() {
    try {
        loginOverlay.classList.add('hidden');
        sidebar.classList.remove('hidden');
        mainContent.classList.remove('hidden');

        // Fetch My Profile
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/employees/me`, { headers: { 'Authorization': `Bearer ${token}` } });

        if (!res.ok) {
            localStorage.clear();
            location.reload();
            return;
        }

        currentUser = await res.json();

        // Update Sidebar Profile
        const sidebarName = document.getElementById('sidebarName');
        if (sidebarName) sidebarName.textContent = currentUser.username;

        if (currentUser.photoUrl) {
            const sidebarPhoto = document.getElementById('sidebarPhoto');
            const profilePhoto = document.getElementById('profilePhoto');
            if (sidebarPhoto) sidebarPhoto.src = currentUser.photoUrl;
            if (profilePhoto) profilePhoto.src = currentUser.photoUrl;
        }

        // Populate Profile Form Fields
        document.getElementById('profileEmail').value = currentUser.email || '';
        document.getElementById('profilePhone').value = currentUser.phone || '';
        document.getElementById('profileDesignation').value = currentUser.designation || '';
        document.getElementById('profileDepartment').value = currentUser.department || '';

        // Populate Status Form Fields
        document.getElementById('newStatus').value = currentUser.status;
        document.getElementById('newLocation').value = currentUser.location;

        // Show Admin Links
        if (currentUser.role === 'admin') {
            adminLinks.classList.remove('hidden');
            document.getElementById('analyticsLinks')?.classList.remove('hidden');
        }

        // Initialize Socket.io
        if (!socket) {
            socket = io();
            socket.emit('join', currentUser.id);

            socket.on('receiveMessage', (message) => {
                // If in General and message is for General (receiver_id is null)
                if (!currentChatUserId && !message.receiver_id) {
                    appendMessage(message);
                }
                // If in DM and message is from/to the current chat user
                else if (currentChatUserId && (message.sender_id == currentChatUserId || message.receiver_id == currentChatUserId)) {
                    appendMessage(message);
                }

                // Show notification if message received when not in chat section or from different user
                const currentSection = document.querySelector('[id$="Section"]:not(.hidden)');
                if (message.sender_id !== currentUser.id &&
                    (currentSection?.id !== 'chatSection' || currentChatUserId != message.sender_id)) {
                    const senderName = message.Sender ? message.Sender.username : 'Someone';
                    showNotification(`New message from ${senderName}`);
                }
            });

            socket.on('notification', (notification) => {
                showNotification(notification.content);
                loadNotifications();
            });

            // WebRTC: Handle incoming call
            socket.on('call-offer', async (data) => {
                incomingCallData = data;

                // Get caller's username
                try {
                    const token = localStorage.getItem('token');
                    const res = await fetch(`${API_URL}/employees`, { headers: { 'Authorization': `Bearer ${token}` } });
                    const employees = await res.json();
                    const caller = employees.find(emp => emp.id == data.from);
                    const callerName = caller ? caller.username : 'Unknown';

                    document.getElementById('callerName').textContent = callerName + ' is calling...';
                } catch (err) {
                    document.getElementById('callerName').textContent = 'Incoming call...';
                }

                document.getElementById('callType').textContent = data.isVideo ? '📹 Video Call' : '📞 Voice Call';
                document.getElementById('incomingCallNotification').classList.remove('hidden');

                // Play ringtone sound (optional - you can add audio element)
                showNotification(`Incoming ${data.isVideo ? 'video' : 'voice'} call!`);
            });

            // WebRTC: Handle call answer
            socket.on('call-answer', async (data) => {
                if (peerConnection) {
                    await peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
                }
            });

            // WebRTC: Handle ICE candidates
            socket.on('ice-candidate', async (data) => {
                if (peerConnection) {
                    await peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
                }
            });

            // WebRTC: Handle call rejection
            socket.on('call-reject', () => {
                alert('Call was rejected');
                endCall();
            });

            // WebRTC: Handle call end
            socket.on('call-end', () => {
                endCall();
            });
        }

        // Load initial notifications
        loadNotifications();

        // Load Initial View
        showSection('home');
    } catch (error) {
        console.error("Dashboard Initialization Error:", error);
        alert("Failed to load dashboard: " + error.message);
    }
}

// Navigation
window.showSection = function (sectionId) {
    // Hide all sections
    const sections = ['homeSection', 'chatSection', 'profileSection', 'statusUpdateSection', 'leavesSection', 'adminEmployeesSection', 'adminLeavesSection', 'adminJobsSection', 'analyticsSection', 'calendarSection'];
    sections.forEach(id => document.getElementById(id).classList.add('hidden'));

    // Show selected
    const target = document.getElementById(sectionId + 'Section');
    if (target) target.classList.remove('hidden');

    // Update Sidebar Active State
    document.querySelectorAll('.sidebar a').forEach(a => a.classList.remove('active'));
    // (Simplified active state logic)

    // Load Data based on section
    if (sectionId === 'home') loadStatusGrid();
    if (sectionId === 'chat') loadChatUsers();
    if (sectionId === 'leaves') loadLeaves();
    if (sectionId === 'adminEmployees') loadAdminEmployees();
    if (sectionId === 'adminLeaves') loadAdminLeaves();
    if (sectionId === 'analytics' && window.analyticsDashboard) window.analyticsDashboard.loadDashboardData();
    if (sectionId === 'calendar' && window.teamCalendar) window.teamCalendar.renderCalendar();
};

// --- Home / Status Grid ---
async function loadStatusGrid() {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}/employees`, { headers: { 'Authorization': `Bearer ${token}` } });
    if (!res.ok) return;

    const employees = await res.json();
    const grid = document.getElementById('statusGrid');
    grid.innerHTML = employees.map(emp => {
        let statusColor = 'status-working';
        if (emp.status === 'On Leave') statusColor = 'status-leave';
        if (emp.status === 'Break') statusColor = 'status-break';

        return `
            <div class="emp-card">
                <div style="position: relative; display: inline-block;">
                    <img src="${emp.photoUrl || '/photos/default.png'}" class="emp-photo">
                    <div class="status-light ${statusColor}"></div>
                </div>
                <h3>${emp.username}${emp.role === 'admin' ? ' 👑' : ''}</h3>
                <p>${emp.designation || 'Employee'}</p>
                <p>Status: <strong>${emp.status}</strong></p>
                <p>Location: ${emp.location}</p>
                ${emp.id !== currentUser.id ? `<button onclick="startChat(${emp.id}, '${emp.username}')" style="margin-top: 5px; padding: 8px 15px; font-size: 0.85em; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">💬 Chat</button>` : ''}
            </div>
        `;
    }).join('');
}

// --- Chat ---
window.startChat = function (userId, username) {
    showSection('chat');
    selectChat(userId, username);
};

async function loadChatUsers() {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}/employees`, { headers: { 'Authorization': `Bearer ${token}` } });
    const employees = await res.json();

    const list = document.getElementById('chatUserList');
    // Keep General at top
    list.innerHTML = `<div class="chat-user ${!currentChatUserId ? 'active' : ''}" onclick="selectChat(null, 'General')" data-username="general group">General Group</div>`;

    employees.forEach(emp => {
        if (emp.id === currentUser.id) return; // Don't chat with self
        // Include all users including admin
        list.innerHTML += `
            <div class="chat-user ${currentChatUserId == emp.id ? 'active' : ''}" onclick="selectChat(${emp.id}, '${emp.username}')" data-username="${emp.username.toLowerCase()}">
                ${emp.username}${emp.role === 'admin' ? ' 👑' : ''}
            </div>
        `;
    });

    loadMessages();
}

window.selectChat = function (userId, name) {
    currentChatUserId = userId;
    loadChatUsers(); // Re-render to update active class
    loadMessages();

    // Show call controls only for DM (not for general group)
    const callControls = document.getElementById('callControls');
    if (userId) {
        callControls.classList.remove('hidden');
    } else {
        callControls.classList.add('hidden');
    }
};

async function loadMessages() {
    const token = localStorage.getItem('token');
    let url = `${API_URL}/chat/group`;
    if (currentChatUserId) {
        url = `${API_URL}/chat/dm/${currentChatUserId}`;
    }

    const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
    const messages = await res.json();

    const container = document.getElementById('messageList');
    container.innerHTML = '';
    messages.forEach(appendMessage);
    container.scrollTop = container.scrollHeight;
}

function appendMessage(msg) {
    const container = document.getElementById('messageList');
    const isMe = msg.sender_id === currentUser.id;
    const div = document.createElement('div');
    div.className = `message ${isMe ? 'sent' : 'received'}`;

    // Show name in group chat if not me
    let content = msg.content;
    if (!isMe && !currentChatUserId) { // Group chat received
        content = `<strong>${msg.Sender ? msg.Sender.username : 'Unknown'}</strong><br>${msg.content}`;
    }

    // Check for mentions
    if (!isMe && msg.content.includes(`@${currentUser.username}`)) {
        div.classList.add('highlight');
    }

    div.innerHTML = content;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

const chatForm = document.getElementById('chatForm');
if (chatForm) {
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('messageInput');
        const content = input.value;
        if (!content) return;

        socket.emit('sendMessage', {
            sender_id: currentUser.id,
            receiver_id: currentChatUserId, // null for group
            content: content
        });

        input.value = '';
    });
}

// --- Notifications ---
async function loadNotifications() {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}/notifications`, { headers: { 'Authorization': `Bearer ${token}` } });
    const notifications = await res.json();

    const list = document.getElementById('notificationList');
    const badge = document.getElementById('notificationBadge');

    list.innerHTML = '';
    if (notifications.length > 0) {
        badge.textContent = notifications.length;
        badge.classList.remove('hidden');
        notifications.forEach(n => {
            const div = document.createElement('div');
            div.className = 'notification-item';
            div.textContent = n.content;
            div.onclick = () => markRead(n.id);
            list.appendChild(div);
        });
    } else {
        badge.classList.add('hidden');
        list.innerHTML = '<div style="padding:5px; color:#aaa;">No new notifications</div>';
    }
}

async function markRead(id) {
    const token = localStorage.getItem('token');
    await fetch(`${API_URL}/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    loadNotifications();
}

function showNotification(text) {
    const div = document.createElement('div');
    div.className = 'toast-notification';
    div.textContent = text;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

// --- Profile & Upload ---
window.uploadPhoto = async function () {
    const input = document.getElementById('photoInput');
    const file = input.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('photo', file);

    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}/upload/photo`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
    });

    if (res.ok) {
        const data = await res.json();
        document.getElementById('profilePhoto').src = data.photoUrl;
        document.getElementById('sidebarPhoto').src = data.photoUrl;
        alert('Photo updated!');
    } else {
        alert('Upload failed');
    }
};

// Status Form Handler - Only handles status and location
// Status Form Handler - Only handles status and location
const statusForm = document.getElementById('statusForm');
if (statusForm) {
    statusForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const status = document.getElementById('newStatus').value;
        const location = document.getElementById('newLocation').value;

        const token = localStorage.getItem('token');

        await fetch(`${API_URL}/employees/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ status, location })
        });
        alert('Status updated successfully!');
        loadStatusGrid(); // Refresh the status grid
    });
}

// Profile Form Handler - Only handles profile fields
// Profile Form Handler - Only handles profile fields
const profileForm = document.getElementById('profileForm');
if (profileForm) {
    profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('profileEmail').value;
        const phone = document.getElementById('profilePhone').value;
        const designation = document.getElementById('profileDesignation').value;
        const department = document.getElementById('profileDepartment').value;

        const token = localStorage.getItem('token');

        await fetch(`${API_URL}/employees/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ email, phone, designation, department })
        });
        alert('Profile updated successfully!');
    });
}

function getGPSLocation() {
    if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser');
        return;
    }

    const btn = document.querySelector('button[onclick="getGPSLocation()"]');
    const originalText = btn.textContent;
    btn.textContent = 'Locating...';
    btn.disabled = true;

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            document.getElementById('newLocation').value = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
            btn.textContent = originalText;
            btn.disabled = false;
        },
        (error) => {
            alert('Unable to retrieve your location');
            console.error(error);
            btn.textContent = originalText;
            btn.disabled = false;
        }
    );
}

// --- Leaves & Admin ---
async function loadLeaves() {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}/leaves`, { headers: { 'Authorization': `Bearer ${token}` } });
    const leaves = await res.json();
    const tbody = document.querySelector('#myLeavesTable tbody');
    tbody.innerHTML = leaves.map(l => `<tr><td>${l.start_date}</td><td>${l.end_date}</td><td>${l.status}</td></tr>`).join('');
}

const leaveForm = document.getElementById('leaveForm');
if (leaveForm) {
    leaveForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const start_date = document.getElementById('startDate').value;
        const end_date = document.getElementById('endDate').value;
        const reason = document.getElementById('reason').value;
        const token = localStorage.getItem('token');

        await fetch(`${API_URL}/leaves`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ start_date, end_date, reason })
        });
        alert('Leave applied');
        loadLeaves();
    });
}

async function loadAdminLeaves() {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}/leaves/all`, { headers: { 'Authorization': `Bearer ${token}` } });
    const leaves = await res.json();
    const tbody = document.querySelector('#allLeavesTable tbody');
    tbody.innerHTML = leaves.map(l => `
        <tr>
            <td>${l.User ? l.User.username : 'Unknown'}</td>
            <td>${l.start_date} to ${l.end_date}</td>
            <td>${l.reason}</td>
            <td>${l.status}</td>
            <td>
                ${l.status === 'Pending' ? `
                <button onclick="updateLeave(${l.id}, 'Approved')">Approve</button>
                <button onclick="updateLeave(${l.id}, 'Rejected')">Reject</button>
                ` : ''}
            </td>
        </tr>
    `).join('');
}

window.updateLeave = async function (id, status) {
    const token = localStorage.getItem('token');
    await fetch(`${API_URL}/leaves/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status })
    });
    loadAdminLeaves();
};

const postJobForm = document.getElementById('postJobForm');
if (postJobForm) {
    postJobForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('jobTitle').value;
        const description = document.getElementById('jobDesc').value;
        const token = localStorage.getItem('token');

        await fetch(`${API_URL}/jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ title, description })
        });
        alert('Job posted');
        e.target.reset();
    });
}

const createEmployeeForm = document.getElementById('createEmployeeForm');
if (createEmployeeForm) {
    createEmployeeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('newEmpUsername').value;
        const password = document.getElementById('newEmpPassword').value;
        const token = localStorage.getItem('token');

        await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ username, password, role: 'employee' })
        });
        alert('Employee created');
        e.target.reset();
    });
}

async function loadAdminEmployees() {
    // This function can be implemented to list all employees for admin
}

// --- Search Functionality ---
window.filterChatUsers = function () {
    const searchInput = document.getElementById('chatSearch');
    const searchTerm = searchInput.value.toLowerCase();
    const chatUsers = document.querySelectorAll('.chat-user');

    chatUsers.forEach(user => {
        const username = user.getAttribute('data-username') || user.textContent.toLowerCase();
        if (username.includes(searchTerm)) {
            user.style.display = ''; // Reset to default (removes inline style)
        } else {
            user.style.display = 'none';
        }
    });
};

// --- WebRTC Variables ---
let peerConnection = null;
let localStream = null;
let remoteStream = null;
let isVideoCall = false;
let incomingCallData = null;

const configuration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' }
    ]
};

// --- WebRTC Functions ---
window.startVoiceCall = async function () {
    if (!currentChatUserId) {
        alert('Please select a user to call');
        return;
    }
    isVideoCall = false;
    await initiateCall(false);
};

window.startVideoCall = async function () {
    if (!currentChatUserId) {
        alert('Please select a user to call');
        return;
    }
    isVideoCall = true;
    await initiateCall(true);
};

async function initiateCall(video) {
    try {
        // Get local media stream
        localStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: video
        });

        // Show call UI
        document.getElementById('videoCallOverlay').classList.remove('hidden');
        document.getElementById('localVideo').srcObject = localStream;
        document.getElementById('callStatus').textContent = 'Calling...';

        if (video) {
            document.getElementById('screenShareBtn').classList.remove('hidden');
        }

        // Create peer connection
        peerConnection = new RTCPeerConnection(configuration);

        // Add local stream tracks
        localStream.getTracks().forEach(track => {
            peerConnection.addTrack(track, localStream);
        });

        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit('ice-candidate', {
                    to: currentChatUserId,
                    candidate: event.candidate
                });
            }
        };

        // Handle remote stream
        peerConnection.ontrack = (event) => {
            if (!remoteStream) {
                remoteStream = new MediaStream();
                document.getElementById('remoteVideo').srcObject = remoteStream;
            }
            remoteStream.addTrack(event.track);
            document.getElementById('callStatus').textContent = 'Connected';
        };

        // Create and send offer
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);

        socket.emit('call-offer', {
            to: currentChatUserId,
            offer: offer,
            isVideo: video
        });

    } catch (error) {
        console.error('Error starting call:', error);
        alert('Could not access camera/microphone: ' + error.message);
        endCall();
    }
}

window.acceptCall = async function (withVideo = true) {
    document.getElementById('incomingCallNotification').classList.add('hidden');

    try {
        // Get local media stream
        localStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: withVideo
        });

        isVideoCall = withVideo;

        // Show call UI
        document.getElementById('videoCallOverlay').classList.remove('hidden');
        document.getElementById('localVideo').srcObject = localStream;
        document.getElementById('callStatus').textContent = 'Connecting...';

        if (incomingCallData.isVideo) {
            document.getElementById('screenShareBtn').classList.remove('hidden');
        }

        // Create peer connection
        peerConnection = new RTCPeerConnection(configuration);

        // Add local stream tracks
        localStream.getTracks().forEach(track => {
            peerConnection.addTrack(track, localStream);
        });

        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit('ice-candidate', {
                    to: incomingCallData.from,
                    candidate: event.candidate
                });
            }
        };

        // Handle remote stream
        peerConnection.ontrack = (event) => {
            if (!remoteStream) {
                remoteStream = new MediaStream();
                document.getElementById('remoteVideo').srcObject = remoteStream;
            }
            remoteStream.addTrack(event.track);
            document.getElementById('callStatus').textContent = 'Connected';
        };

        // Set remote description and create answer
        await peerConnection.setRemoteDescription(new RTCSessionDescription(incomingCallData.offer));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        socket.emit('call-answer', {
            to: incomingCallData.from,
            answer: answer
        });

    } catch (error) {
        console.error('Error accepting call:', error);
        alert('Could not access camera/microphone: ' + error.message);
        endCall();
    }
};

window.rejectCall = function () {
    document.getElementById('incomingCallNotification').classList.add('hidden');
    socket.emit('call-reject', { to: incomingCallData.from });
    incomingCallData = null;
};

window.toggleMute = function () {
    if (localStream) {
        const audioTrack = localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            document.getElementById('muteBtn').textContent = audioTrack.enabled ? '🎤 Mute' : '🔇 Unmute';
            document.getElementById('muteBtn').style.background = audioTrack.enabled ? '#555' : '#dc3545';
        }
    }
};

window.toggleVideo = function () {
    if (localStream) {
        const videoTrack = localStream.getVideoTracks()[0];
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled;
            document.getElementById('videoBtn').textContent = videoTrack.enabled ? '📹 Video' : '🚫 Video Off';
            document.getElementById('videoBtn').style.background = videoTrack.enabled ? '#555' : '#dc3545';
        }
    }
};

window.toggleScreenShare = async function () {
    try {
        if (!peerConnection) return;

        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];

        // Replace video track with screen track
        const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) {
            sender.replaceTrack(screenTrack);
        } else {
            // If no video sender (audio-only call), add the track
            peerConnection.addTrack(screenTrack, screenStream);
        }

        // Update local video
        document.getElementById('localVideo').srcObject = screenStream;

        screenTrack.onended = () => {
            // When screen sharing stops, switch back to camera
            if (localStream) {
                const videoTrack = localStream.getVideoTracks()[0];
                if (videoTrack && sender) {
                    sender.replaceTrack(videoTrack);
                    document.getElementById('localVideo').srcObject = localStream;
                } else {
                    // If switching back to nothing (audio only), just stop showing screen
                    document.getElementById('localVideo').srcObject = localStream; // Should be audio only or null
                }
            }
        };
    } catch (error) {
        console.error('Error sharing screen:', error);
        alert('Could not share screen: ' + error.message);
    }
};

window.switchCamera = async function () {
    if (!localStream) return;

    const videoTrack = localStream.getVideoTracks()[0];
    if (!videoTrack) {
        alert("No video enabled to switch camera.");
        return;
    }

    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(d => d.kind === 'videoinput');

        if (videoDevices.length < 2) {
            alert("Only one camera found.");
            return;
        }

        const currentSettings = videoTrack.getSettings();
        const currentDeviceId = currentSettings.deviceId;

        // Find next device
        const currentIndex = videoDevices.findIndex(d => d.deviceId === currentDeviceId);
        const nextDevice = videoDevices[(currentIndex + 1) % videoDevices.length];

        const newStream = await navigator.mediaDevices.getUserMedia({
            video: { deviceId: { exact: nextDevice.deviceId } },
            audio: false // Don't re-request audio
        });

        const newVideoTrack = newStream.getVideoTracks()[0];

        // Replace track in peer connection
        const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) {
            await sender.replaceTrack(newVideoTrack);
        }

        // Update local stream and video element
        localStream.removeTrack(videoTrack);
        localStream.addTrack(newVideoTrack);
        document.getElementById('localVideo').srcObject = localStream;

        // Stop old track
        videoTrack.stop();

    } catch (error) {
        console.error("Error switching camera:", error);
        alert("Error switching camera: " + error.message);
    }
};

window.endCall = function () {
    // Close peer connection
    if (peerConnection) {
        peerConnection.close();
        peerConnection = null;
    }

    // Stop local stream
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        localStream = null;
    }

    // Clear remote stream
    remoteStream = null;

    // Hide call UI
    document.getElementById('videoCallOverlay').classList.add('hidden');
    document.getElementById('screenShareBtn').classList.add('hidden');

    // Reset button states
    document.getElementById('muteBtn').textContent = '🎤 Mute';
    document.getElementById('muteBtn').style.background = '#555';
    document.getElementById('videoBtn').textContent = '📹 Video';
    document.getElementById('videoBtn').style.background = '#555';

    // Notify other peer
    if (currentChatUserId) {
        socket.emit('call-end', { to: currentChatUserId });
    }
};
