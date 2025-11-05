class VideoConference {
    constructor() {
        this.socket = null;
        this.localStream = null;
        this.screenStream = null;
        this.peerConnections = new Map();
        this.currentRoom = null;
        this.username = null;
        this.isMuted = false;
        this.isVideoOn = true;
        this.isScreenSharing = false;
        this.settings = {
            audioInput: 'default',
            audioOutput: 'default',
            videoInput: 'default',
            videoQuality: 'medium',
            videoFrameRate: 30,
            autoMute: false,
            notifications: true
        };
        this.userProfile = {
            username: 'Guest User',
            email: '',
            bio: '',
            avatar: '👤'
        };
        
        this.initializeElements();
        this.setupEventListeners();
        this.initializeSocket();
        this.loadSettings();
        this.loadProfile();
        this.setupPageUnloadHandling();
        this.startHeartbeat();
    }

    initializeElements() {
        // Video elements
        this.localVideoElement = document.getElementById('localVideoElement');
        this.handCanvas = document.getElementById('handCanvas');
        this.handCtx = this.handCanvas ? this.handCanvas.getContext('2d') : null;
        this.handBtn = document.getElementById('handBtn');
        this.isHandDetectionOn = false;
        this.hands = null;
        this.handsRunning = false;
        this.handSettings = {
            enabled: true,
            sensitivity: 0.6,
            gestureRecognition: true,
            quality: 'medium',
            overlayOpacity: 0.8
        };
        this.currentGesture = 'None';
        this.gestureHistory = [];
        this.handData = null;
        this.videoGrid = document.getElementById('videoGrid');
        
        // Lobby elements
        this.lobbySection = document.getElementById('lobbySection');
        this.conferenceSection = document.getElementById('conferenceSection');
        this.roomsGrid = document.getElementById('roomsGrid');
        this.roomFilter = document.getElementById('roomFilter');
        this.roomSearch = document.getElementById('roomSearch');
        this.refreshRooms = document.getElementById('refreshRooms');
        this.createNewRoom = document.getElementById('createNewRoom');
        this.quickRoomId = document.getElementById('quickRoomId');
        this.quickJoin = document.getElementById('quickJoin');
        
        // Conference elements
        this.currentRoomName = document.getElementById('currentRoomName');
        this.roomParticipants = document.getElementById('roomParticipants');
        this.leaveRoom = document.getElementById('leaveRoom');
        this.inviteBtn = document.getElementById('inviteBtn');
        
        // Media controls
        this.muteBtn = document.getElementById('muteBtn');
        this.videoBtn = document.getElementById('videoBtn');
        this.screenShareBtn = document.getElementById('screenShareBtn');
        this.settingsBtnInCall = document.getElementById('settingsBtnInCall');
        
        // Chat elements
        this.chatMessages = document.getElementById('chatMessages');
        this.messageInput = document.getElementById('messageInput');
        this.sendMessageBtn = document.getElementById('sendMessage');
        
        // Other elements
        this.participantsList = document.getElementById('participantsList');
        this.connectionStatus = document.getElementById('connectionStatus');
        this.currentUser = document.getElementById('currentUser');
        
        // Hand capture elements
        this.handStatusIndicator = document.getElementById('handStatusIndicator');
        this.handStatusText = document.getElementById('handStatusText');
        this.currentGestureElement = document.getElementById('currentGesture');
        
        // Header controls
        this.settingsBtn = document.getElementById('settingsBtn');
        this.profileBtn = document.getElementById('profileBtn');
        
        // Modal elements
        this.settingsModal = document.getElementById('settingsModal');
        this.createRoomModal = document.getElementById('createRoomModal');
        this.profileModal = document.getElementById('profileModal');
        this.inviteModal = document.getElementById('inviteModal');
    }

    setupEventListeners() {
        // Lobby controls
        if (this.refreshRooms) this.refreshRooms.addEventListener('click', () => this.loadRooms());
        if (this.createNewRoom) this.createNewRoom.addEventListener('click', () => this.showCreateRoomModal());
        if (this.quickJoin) this.quickJoin.addEventListener('click', () => this.quickJoinRoom());
        if (this.roomFilter) this.roomFilter.addEventListener('change', () => this.filterRooms());
        if (this.roomSearch) this.roomSearch.addEventListener('input', () => this.searchRooms());

        // Conference controls
        if (this.leaveRoom) this.leaveRoom.addEventListener('click', () => this.leaveConference());
        if (this.inviteBtn) this.inviteBtn.addEventListener('click', () => this.showInviteModal());

        // Media controls
        if (this.muteBtn) this.muteBtn.addEventListener('click', () => this.toggleMute());
        if (this.videoBtn) this.videoBtn.addEventListener('click', () => this.toggleVideo());
        if (this.screenShareBtn) this.screenShareBtn.addEventListener('click', () => this.toggleScreenShare());
        if (this.settingsBtnInCall) this.settingsBtnInCall.addEventListener('click', () => this.showSettingsModal());
        if (this.handBtn) this.handBtn.addEventListener('click', () => this.toggleHandDetection());

        // Header controls
        if (this.settingsBtn) this.settingsBtn.addEventListener('click', () => this.showSettingsModal());
        if (this.profileBtn) this.profileBtn.addEventListener('click', () => this.showProfileModal());

        // Chat
        if (this.sendMessageBtn) this.sendMessageBtn.addEventListener('click', () => this.sendMessage());
        if (this.messageInput) this.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });

        // Quick join
        if (this.quickRoomId) this.quickRoomId.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.quickJoinRoom();
        });

        // Modal controls
        this.setupModalEventListeners();
    }

    setupModalEventListeners() {
        // Settings modal
        document.getElementById('closeSettings').addEventListener('click', () => this.hideModal('settingsModal'));
        document.getElementById('saveSettings').addEventListener('click', () => this.saveSettings());
        document.getElementById('cancelSettings').addEventListener('click', () => this.hideModal('settingsModal'));
        
        // Create room modal
        document.getElementById('closeCreateRoom').addEventListener('click', () => this.hideModal('createRoomModal'));
        document.getElementById('createRoomBtn').addEventListener('click', () => this.createRoomFromModal());
        document.getElementById('cancelCreateRoom').addEventListener('click', () => this.hideModal('createRoomModal'));
        
        // Profile modal
        document.getElementById('closeProfile').addEventListener('click', () => this.hideModal('profileModal'));
        document.getElementById('saveProfile').addEventListener('click', () => this.saveProfile());
        document.getElementById('cancelProfile').addEventListener('click', () => this.hideModal('profileModal'));
        
        // Invite modal
        document.getElementById('closeInvite').addEventListener('click', () => this.hideModal('inviteModal'));
        document.getElementById('closeInviteBtn').addEventListener('click', () => this.hideModal('inviteModal'));
        document.getElementById('copyLink').addEventListener('click', () => this.copyToClipboard('roomLink'));
        document.getElementById('copyCode').addEventListener('click', () => this.copyToClipboard('roomCode'));
        
        // Social sharing
        document.getElementById('shareWhatsApp').addEventListener('click', () => this.shareToWhatsApp());
        document.getElementById('shareEmail').addEventListener('click', () => this.shareToEmail());
        document.getElementById('shareTwitter').addEventListener('click', () => this.shareToTwitter());
        
        // Close modals when clicking outside
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.hideModal(e.target.id);
            }
        });
    }

    setupPageUnloadHandling() {
        // Handle page unload/refresh
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });
        
        // Handle visibility change (tab switching)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // Page is hidden, but don't cleanup yet
                console.log('Page hidden');
            } else {
                // Page is visible again, check connection
                if (this.socket && !this.socket.connected) {
                    console.log('Page visible but disconnected, attempting reconnection');
                    this.initializeSocket();
                }
            }
        });
        
        // Handle page focus/blur
        window.addEventListener('focus', () => {
            if (this.socket && !this.socket.connected) {
                console.log('Window focused but disconnected, attempting reconnection');
                this.initializeSocket();
            }
        });
    }

    initializeSocket() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            this.updateConnectionStatus('connected');
            console.log('Connected to server');
            this.loadRooms();
            
            // If we were in a room before disconnection, try to rejoin
            if (this.currentRoom && !this.conferenceSection.style.display.includes('none')) {
                console.log('Attempting to rejoin room after reconnection');
                this.rejoinRoom();
            }
        });
        
        this.socket.on('disconnect', () => {
            this.updateConnectionStatus('disconnected');
            console.log('Disconnected from server');
            this.cleanup();
        });
        
        // Lobby events
        this.socket.on('rooms-list', (rooms) => {
            this.displayRooms(rooms);
        });
        
        this.socket.on('room-created', (roomData) => {
            this.loadRooms();
            this.showNotification(`Room "${roomData.name}" created successfully!`, 'success');
        });
        
        this.socket.on('room-joined', async (roomData) => {
            this.currentRoom = roomData;
            this.showConferenceView();
            this.showNotification(`Joined room "${roomData.name}"`, 'success');
            
            // Create peer connections with existing participants
            if (roomData.participants && roomData.participants.length > 0) {
                for (const participant of roomData.participants) {
                    if (participant.socketId !== this.socket.id) {
                        await this.createPeerConnectionWithUser(participant.socketId, participant.username);
                    }
                }
            }
        });
        
        this.socket.on('room-left', () => {
            this.currentRoom = null;
            this.showLobbyView();
            this.showNotification('Left the room', 'info');
        });
        
        // WebRTC signaling events
        this.socket.on('offer', async (data) => {
            await this.handleOffer(data);
        });
        
        this.socket.on('answer', async (data) => {
            await this.handleAnswer(data);
        });
        
        this.socket.on('ice-candidate', async (data) => {
            await this.handleIceCandidate(data);
        });
        
        // Room events
        this.socket.on('user-joined', (data) => {
            this.handleUserJoined(data);
        });
        
        this.socket.on('user-left', (data) => {
            this.handleUserLeft(data);
        });
        
        this.socket.on('room-participants', (participants) => {
            this.updateParticipantsList(participants);
        });
        
        // Chat events
        this.socket.on('chat-message', (data) => {
            this.displayChatMessage(data);
        });
        
        // Screen sharing events
        this.socket.on('screen-share-start', (data) => {
            this.handleScreenShareStart(data);
        });
        
        this.socket.on('screen-share-stop', (data) => {
            this.handleScreenShareStop(data);
        });
        
        // User status updates
        this.socket.on('user-status-update', (data) => {
            this.handleUserStatusUpdate(data);
        });
        
        // Get participants response
        this.socket.on('participants-list', (participants) => {
            this.updateParticipantsList(participants);
        });
        
        // Handle hand data from other participants
        this.socket.on('hand-data', (data) => {
            this.handleRemoteHandData(data);
        });
        
        // Handle room errors
        this.socket.on('room-error', (error) => {
            console.error('Room error:', error);
            this.showNotification(error.message || 'Room error occurred', 'error');
            this.showLobbyView();
        });
    }

    async createRoom() {
        try {
            const roomId = Math.random().toString(36).substr(2, 9);
            this.roomIdInput.value = roomId;
            await this.joinRoom(roomId);
        } catch (error) {
            console.error('Error creating room:', error);
            alert('Failed to create room');
        }
    }

    async joinRoom(roomId = null) {
        try {
            const room = roomId || this.roomIdInput.value.trim();
            if (!room) {
                alert('Please enter a room ID');
                return;
            }

            this.username = prompt('Enter your name:') || `User ${Math.random().toString(36).substr(2, 6)}`;
            
            // Get user media
            await this.getUserMedia();
            
            // Join the room
            this.currentRoom = room;
            this.socket.emit('join-room', {
                roomId: room,
                username: this.username
            });
            
            console.log(`Joining room: ${room}`);
        } catch (error) {
            console.error('Error joining room:', error);
            alert('Failed to join room');
        }
    }

    async getUserMedia() {
        try {
            this.localStream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });
            
            this.localVideoElement.srcObject = this.localStream;
            this.resizeHandCanvasToVideo();
            
            // Update UI to show we're connected
            this.updateLocalVideoInfo();
        } catch (error) {
            console.error('Error accessing media devices:', error);
            alert('Unable to access camera and microphone. Please check permissions.');
        }
    }

    resizeHandCanvasToVideo() {
        if (!this.handCanvas || !this.localVideoElement) return;
        const rect = this.localVideoElement.getBoundingClientRect();
        this.handCanvas.width = rect.width;
        this.handCanvas.height = rect.height;
    }

    async toggleHandDetection() {
        this.isHandDetectionOn = !this.isHandDetectionOn;
        if (this.handBtn) this.handBtn.classList.toggle('active', this.isHandDetectionOn);

        if (this.isHandDetectionOn) {
            await this.ensureHandsInitialized();
            this.startHandsLoop();
            this.updateHandStatus(true);
        } else {
            this.stopHandsLoop();
            this.updateHandStatus(false);
            if (this.handCtx && this.handCanvas) {
                this.handCtx.clearRect(0, 0, this.handCanvas.width, this.handCanvas.height);
            }
        }
    }

    updateHandStatus(isActive) {
        if (this.handStatusIndicator) {
            this.handStatusIndicator.classList.toggle('active', isActive);
        }
        if (this.handStatusText) {
            this.handStatusText.textContent = isActive ? 'Hand Detection On' : 'Hand Detection Off';
        }
    }

    async ensureHandsInitialized() {
        if (this.hands) return;
        if (!window.Hands) {
            console.warn('MediaPipe Hands not loaded');
            return;
        }
        this.hands = new Hands({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });
        
        // Set quality based on settings
        const modelComplexity = this.handSettings.quality === 'high' ? 2 : 
                               this.handSettings.quality === 'low' ? 0 : 1;
        
        this.hands.setOptions({
            maxNumHands: 2,
            modelComplexity: modelComplexity,
            minDetectionConfidence: this.handSettings.sensitivity,
            minTrackingConfidence: this.handSettings.sensitivity
        });
        this.hands.onResults((results) => this.onHandsResults(results));
    }

    startHandsLoop() {
        if (this.handsRunning || !this.hands || !this.localVideoElement) return;
        this.handsRunning = true;
        const processFrame = async () => {
            if (!this.handsRunning) return;
            if (this.localVideoElement.readyState >= 2) {
                try {
                    await this.hands.send({ image: this.localVideoElement });
                } catch (e) {
                    console.error('Hands send error', e);
                }
            }
            requestAnimationFrame(processFrame);
        };
        processFrame();
        window.addEventListener('resize', () => this.resizeHandCanvasToVideo());
    }

    stopHandsLoop() {
        this.handsRunning = false;
    }

    onHandsResults(results) {
        if (!this.handCtx || !this.handCanvas) return;
        this.resizeHandCanvasToVideo();
        const ctx = this.handCtx;
        ctx.clearRect(0, 0, this.handCanvas.width, this.handCanvas.height);

        if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
            this.updateGestureDisplay('None');
            return;
        }

        // Store hand data for transmission
        this.handData = {
            landmarks: results.multiHandLandmarks,
            handedness: results.multiHandedness,
            timestamp: Date.now()
        };

        // Send hand data to other participants
        this.sendHandDataToParticipants();

        const videoRect = this.localVideoElement.getBoundingClientRect();
        const drawLandmarksSafe = (landmarks, color) => {
            // results landmarks are already normalized; drawing_utils expects viewport canvas
            window.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, { color, lineWidth: 2 });
            window.drawLandmarks(ctx, landmarks, { color, lineWidth: 1, radius: 2 });
        };

        results.multiHandLandmarks.forEach((landmarks, idx) => {
            const color = idx === 0 ? '#00FF6A' : '#00B2FF';
            drawLandmarksSafe(landmarks, color);
            
            // Recognize gestures if enabled
            if (this.handSettings.gestureRecognition) {
                const gesture = this.recognizeGesture(landmarks);
                if (gesture !== 'None') {
                    this.updateGestureDisplay(gesture);
                }
            }
        });
    }

    recognizeGesture(landmarks) {
        if (!landmarks || landmarks.length < 21) return 'None';
        
        // Get key points
        const thumbTip = landmarks[4];
        const thumbIp = landmarks[3];
        const thumbMcp = landmarks[2];
        const indexTip = landmarks[8];
        const indexPip = landmarks[6];
        const middleTip = landmarks[12];
        const middlePip = landmarks[10];
        const ringTip = landmarks[16];
        const ringPip = landmarks[14];
        const pinkyTip = landmarks[20];
        const pinkyPip = landmarks[18];
        const wrist = landmarks[0];

        // Thumbs up detection
        if (this.isThumbsUp(thumbTip, thumbIp, thumbMcp, indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip)) {
            return 'Thumbs Up';
        }

        // Peace sign detection
        if (this.isPeaceSign(indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip)) {
            return 'Peace Sign';
        }

        // Fist detection
        if (this.isFist(thumbTip, thumbIp, indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip)) {
            return 'Fist';
        }

        // Open hand detection
        if (this.isOpenHand(thumbTip, thumbIp, indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip)) {
            return 'Open Hand';
        }

        // Pointing detection
        if (this.isPointing(indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip)) {
            return 'Pointing';
        }

        return 'None';
    }

    isThumbsUp(thumbTip, thumbIp, thumbMcp, indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip) {
        // Thumb should be extended (tip higher than IP joint)
        const thumbExtended = thumbTip.y < thumbIp.y;
        
        // Other fingers should be closed (tips higher than PIP joints)
        const fingersClosed = indexTip.y > indexPip.y && 
                             middleTip.y > middlePip.y && 
                             ringTip.y > ringPip.y && 
                             pinkyTip.y > pinkyPip.y;
        
        return thumbExtended && fingersClosed;
    }

    isPeaceSign(indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip) {
        // Index and middle fingers extended
        const indexExtended = indexTip.y < indexPip.y;
        const middleExtended = middleTip.y < middlePip.y;
        
        // Ring and pinky fingers closed
        const ringClosed = ringTip.y > ringPip.y;
        const pinkyClosed = pinkyTip.y > pinkyPip.y;
        
        return indexExtended && middleExtended && ringClosed && pinkyClosed;
    }

    isFist(thumbTip, thumbIp, indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip) {
        // All fingers closed
        const allFingersClosed = indexTip.y > indexPip.y && 
                                middleTip.y > middlePip.y && 
                                ringTip.y > ringPip.y && 
                                pinkyTip.y > pinkyPip.y;
        
        return allFingersClosed;
    }

    isOpenHand(thumbTip, thumbIp, indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip) {
        // All fingers extended
        const allFingersExtended = indexTip.y < indexPip.y && 
                                  middleTip.y < middlePip.y && 
                                  ringTip.y < ringPip.y && 
                                  pinkyTip.y < pinkyPip.y;
        
        return allFingersExtended;
    }

    isPointing(indexTip, indexPip, middleTip, middlePip, ringTip, ringPip, pinkyTip, pinkyPip) {
        // Only index finger extended
        const indexExtended = indexTip.y < indexPip.y;
        const otherFingersClosed = middleTip.y > middlePip.y && 
                                  ringTip.y > ringPip.y && 
                                  pinkyTip.y > pinkyPip.y;
        
        return indexExtended && otherFingersClosed;
    }

    updateGestureDisplay(gesture) {
        if (gesture !== this.currentGesture) {
            this.currentGesture = gesture;
            if (this.currentGestureElement) {
                this.currentGestureElement.textContent = gesture;
            }
            
            // Add to gesture history
            this.gestureHistory.push({
                gesture: gesture,
                timestamp: Date.now()
            });
            
            // Keep only last 10 gestures
            if (this.gestureHistory.length > 10) {
                this.gestureHistory.shift();
            }
        }
    }

    sendHandDataToParticipants() {
        if (this.socket && this.handData && this.currentRoom) {
            this.socket.emit('hand-data', {
                roomId: this.currentRoom.roomId,
                handData: this.handData
            });
        }
    }

    handleRemoteHandData(data) {
        // Handle hand data from other participants
        // This could be used to display hand gestures from other users
        console.log('Received hand data from participant:', data);
        
        // You could add visualization of other participants' hand gestures here
        // For example, show their current gesture in the participants list
    }

    async handleUserJoined(data) {
        console.log('User joined:', data);
        
        // Add video element for remote user first
        this.addRemoteVideoElement(data.socketId, data.username);
        
        // Create peer connection for new user
        const peerConnection = await this.createPeerConnection(data.socketId);
        this.peerConnections.set(data.socketId, peerConnection);
        
        // Send offer to new user
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        
        this.socket.emit('offer', {
            target: data.socketId,
            offer: offer
        });
        
        this.updateParticipantsList();
    }

    async handleUserLeft(data) {
        console.log('User left:', data);
        
        // Remove peer connection
        const peerConnection = this.peerConnections.get(data.socketId);
        if (peerConnection) {
            peerConnection.close();
            this.peerConnections.delete(data.socketId);
        }
        
        // Remove video element
        this.removeRemoteVideoElement(data.socketId);
        
        this.updateParticipantsList();
    }

    async createPeerConnection(targetSocketId = null) {
        const configuration = {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        };
        
        const peerConnection = new RTCPeerConnection(configuration);
        
        // Add local stream tracks
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => {
                peerConnection.addTrack(track, this.localStream);
            });
        }
        
        // Handle remote stream
        peerConnection.ontrack = (event) => {
            console.log('Received remote track from:', targetSocketId);
            console.log('Track event:', event);
            const remoteStream = event.streams[0];
            if (remoteStream) {
                this.updateRemoteVideo(remoteStream, targetSocketId);
            } else {
                console.error('No remote stream found in track event');
            }
        };
        
        // Handle connection state changes
        peerConnection.onconnectionstatechange = () => {
            console.log('Peer connection state changed:', peerConnection.connectionState, 'for', targetSocketId);
            if (peerConnection.connectionState === 'failed') {
                console.error('Peer connection failed for:', targetSocketId);
            }
        };
        
        // Handle ICE connection state changes
        peerConnection.oniceconnectionstatechange = () => {
            console.log('ICE connection state:', peerConnection.iceConnectionState, 'for', targetSocketId);
        };
        
        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
            if (event.candidate && targetSocketId) {
                console.log('Sending ICE candidate to:', targetSocketId);
                this.socket.emit('ice-candidate', {
                    target: targetSocketId,
                    candidate: event.candidate
                });
            }
        };
        
        return peerConnection;
    }

    async createPeerConnectionWithUser(socketId, username) {
        console.log('Creating peer connection with user:', socketId, username);
        
        // Add video element for existing user
        this.addRemoteVideoElement(socketId, username);
        
        // Create peer connection
        const peerConnection = await this.createPeerConnection(socketId);
        this.peerConnections.set(socketId, peerConnection);
        
        // Send offer to existing user
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        
        this.socket.emit('offer', {
            target: socketId,
            offer: offer
        });
    }

    async handleOffer(data) {
        console.log('Received offer from:', data.sender);
        
        // Add video element for the user sending the offer
        this.addRemoteVideoElement(data.sender, `User ${data.sender.substr(0, 6)}`);
        
        const peerConnection = await this.createPeerConnection(data.sender);
        this.peerConnections.set(data.sender, peerConnection);
        
        await peerConnection.setRemoteDescription(data.offer);
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        
        this.socket.emit('answer', {
            target: data.sender,
            answer: answer
        });
    }

    async handleAnswer(data) {
        const peerConnection = this.peerConnections.get(data.sender);
        if (peerConnection) {
            await peerConnection.setRemoteDescription(data.answer);
        }
    }

    async handleIceCandidate(data) {
        const peerConnection = this.peerConnections.get(data.sender);
        if (peerConnection) {
            await peerConnection.addIceCandidate(data.candidate);
        }
    }

    addRemoteVideoElement(socketId, username) {
        const videoContainer = document.createElement('div');
        videoContainer.className = 'video-container remote';
        videoContainer.id = `video-${socketId}`;
        
        const video = document.createElement('video');
        video.id = `remoteVideo-${socketId}`;
        video.autoplay = true;
        video.playsInline = true;
        
        const videoInfo = document.createElement('div');
        videoInfo.className = 'video-info';
        
        const usernameSpan = document.createElement('span');
        usernameSpan.className = 'username';
        usernameSpan.textContent = username;
        
        videoInfo.appendChild(usernameSpan);
        videoContainer.appendChild(video);
        videoContainer.appendChild(videoInfo);
        
        this.videoGrid.appendChild(videoContainer);
    }

    removeRemoteVideoElement(socketId) {
        const videoElement = document.getElementById(`video-${socketId}`);
        if (videoElement) {
            videoElement.remove();
        }
    }

    updateRemoteVideo(stream, socketId) {
        console.log('Updating remote video for socketId:', socketId);
        
        // Find the specific video element for this socket ID
        const videoElement = document.getElementById(`remoteVideo-${socketId}`);
        if (videoElement) {
            videoElement.srcObject = stream;
            console.log('Video stream set for:', socketId);
        } else {
            console.error('Video element not found for socketId:', socketId);
        }
    }

    updateLocalVideoInfo() {
        const videoInfo = document.querySelector('.local .video-info .username');
        if (videoInfo) {
            videoInfo.textContent = this.username || 'You';
        }
    }

    updateParticipantsList(participants = null) {
        if (!participants) {
            // Request current participants from server
            this.socket.emit('get-participants');
            return;
        }
        
        this.participantsList.innerHTML = '';
        
        // Add local user
        const localLi = document.createElement('li');
        localLi.textContent = `${this.username || 'You'} (You)`;
        localLi.style.color = '#48bb78';
        this.participantsList.appendChild(localLi);
        
        // Add remote participants
        participants.forEach(participant => {
            if (participant.socketId !== this.socket.id) {
                const li = document.createElement('li');
                li.textContent = participant.username;
                this.participantsList.appendChild(li);
            }
        });
        
        // Update conference header with participant count
        this.updateConferenceHeader();
    }

    async toggleMute() {
        if (this.localStream) {
            const audioTrack = this.localStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                this.isMuted = !audioTrack.enabled;
                this.muteBtn.textContent = this.isMuted ? '🔊' : '🔇';
                this.muteBtn.classList.toggle('active', this.isMuted);
            }
        }
    }

    async toggleVideo() {
        if (this.localStream) {
            const videoTrack = this.localStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                this.isVideoOn = videoTrack.enabled;
                this.videoBtn.textContent = this.isVideoOn ? '📹' : '📷';
                this.videoBtn.classList.toggle('active', !this.isVideoOn);
            }
        }
    }

    async toggleScreenShare() {
        if (this.isScreenSharing) {
            await this.stopScreenShare();
        } else {
            await this.startScreenShare();
        }
    }

    async startScreenShare() {
        try {
            this.screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: true
            });
            
            // Replace video track in all peer connections
            this.peerConnections.forEach((peerConnection) => {
                const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
                if (sender) {
                    sender.replaceTrack(this.screenStream.getVideoTracks()[0]);
                }
            });
            
            // Update local video
            this.localVideoElement.srcObject = this.screenStream;
            
            this.isScreenSharing = true;
            this.screenShareBtn.textContent = '🖥️';
            this.screenShareBtn.classList.add('active');
            
            this.socket.emit('screen-share-start');
            
            // Handle screen share end
            this.screenStream.getVideoTracks()[0].onended = () => {
                this.stopScreenShare();
            };
            
        } catch (error) {
            console.error('Error starting screen share:', error);
            alert('Failed to start screen sharing');
        }
    }

    async stopScreenShare() {
        if (this.screenStream) {
            this.screenStream.getTracks().forEach(track => track.stop());
            this.screenStream = null;
        }
        
        // Restore camera stream
        if (this.localStream) {
            this.localVideoElement.srcObject = this.localStream;
            
            // Replace video track in all peer connections
            this.peerConnections.forEach((peerConnection) => {
                const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
                if (sender && this.localStream) {
                    sender.replaceTrack(this.localStream.getVideoTracks()[0]);
                }
            });
        }
        
        this.isScreenSharing = false;
        this.screenShareBtn.classList.remove('active');
        
        this.socket.emit('screen-share-stop');
    }

    sendMessage() {
        const message = this.messageInput.value.trim();
        if (message && this.socket) {
            this.socket.emit('chat-message', { message });
            this.messageInput.value = '';
        }
    }

    displayChatMessage(data) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message';
        
        const senderDiv = document.createElement('div');
        senderDiv.className = 'sender';
        senderDiv.textContent = data.sender;
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'content';
        contentDiv.textContent = data.message;
        
        messageDiv.appendChild(senderDiv);
        messageDiv.appendChild(contentDiv);
        
        this.chatMessages.appendChild(messageDiv);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    handleScreenShareStart(data) {
        console.log('Screen sharing started by:', data.senderName);
        // Update UI to indicate screen sharing
    }

    handleScreenShareStop(data) {
        console.log('Screen sharing stopped by:', data.sender);
        // Update UI to indicate screen sharing ended
    }

    handleUserStatusUpdate(data) {
        console.log('User status update:', data);
        // Update UI based on user status changes
    }

    updateConnectionStatus(status) {
        this.connectionStatus.textContent = status.charAt(0).toUpperCase() + status.slice(1);
        this.connectionStatus.className = `connection-status ${status}`;
    }

    // Lobby Methods
    showLobbyView() {
        this.lobbySection.style.display = 'block';
        this.conferenceSection.style.display = 'none';
        this.loadRooms();
    }

    showConferenceView() {
        this.lobbySection.style.display = 'none';
        this.conferenceSection.style.display = 'flex';
        this.updateConferenceHeader();
    }

    async loadRooms() {
        try {
            const response = await fetch('/api/rooms');
            const rooms = await response.json();
            this.displayRooms(rooms);
        } catch (error) {
            console.error('Error loading rooms:', error);
        }
    }

    displayRooms(rooms) {
        this.roomsGrid.innerHTML = '';
        
        if (rooms.length === 0) {
            this.roomsGrid.innerHTML = '<div class="no-rooms">No rooms available. Create one to get started!</div>';
            return;
        }

        rooms.forEach(room => {
            const roomCard = this.createRoomCard(room);
            this.roomsGrid.appendChild(roomCard);
        });
    }

    createRoomCard(room) {
        const card = document.createElement('div');
        card.className = 'room-card';
        
        const typeClass = room.type || 'public';
        const participantCount = room.participants ? room.participants.length : 0;
        const maxParticipants = room.maxParticipants || 10;
        
        card.innerHTML = `
            <div class="room-card-header">
                <h3 class="room-name">${room.name || 'Untitled Room'}</h3>
                <span class="room-type ${typeClass}">${typeClass}</span>
            </div>
            <p class="room-description">${room.description || 'No description available'}</p>
            <div class="room-stats">
                <div class="room-participants">
                    👥 ${participantCount}/${maxParticipants}
                </div>
                <div class="room-max">
                    ${room.creator || 'Unknown'} • ${new Date(room.createdAt).toLocaleDateString()}
                </div>
            </div>
            <button class="join-room-btn" data-room-id="${room.roomId}">
                Join Room
            </button>
        `;
        
        card.querySelector('.join-room-btn').addEventListener('click', () => {
            this.joinRoomById(room.roomId, room.password);
        });
        
        return card;
    }

    async joinRoomById(roomId, password = null) {
        try {
            this.username = this.userProfile.username;
            
            // Ensure we have media before joining
            if (!this.localStream) {
                await this.getUserMedia();
            }
            
            this.socket.emit('join-room', {
                roomId: roomId,
                username: this.username,
                password: password
            });
        } catch (error) {
            console.error('Error joining room:', error);
            this.showNotification('Failed to join room', 'error');
        }
    }

    quickJoinRoom() {
        const roomId = this.quickRoomId.value.trim();
        if (roomId) {
            this.joinRoomById(roomId);
            this.quickRoomId.value = '';
        }
    }

    filterRooms() {
        // Implementation for filtering rooms by type
        const filter = this.roomFilter.value;
        const cards = this.roomsGrid.querySelectorAll('.room-card');
        
        cards.forEach(card => {
            const roomType = card.querySelector('.room-type').textContent.toLowerCase();
            if (filter === 'all' || roomType === filter) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        });
    }

    searchRooms() {
        const searchTerm = this.roomSearch.value.toLowerCase();
        const cards = this.roomsGrid.querySelectorAll('.room-card');
        
        cards.forEach(card => {
            const roomName = card.querySelector('.room-name').textContent.toLowerCase();
            const description = card.querySelector('.room-description').textContent.toLowerCase();
            
            if (roomName.includes(searchTerm) || description.includes(searchTerm)) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        });
    }

    showCreateRoomModal() {
        this.showModal('createRoomModal');
    }

    async createRoomFromModal() {
        const roomData = {
            name: document.getElementById('newRoomName').value,
            description: document.getElementById('newRoomDescription').value,
            type: document.getElementById('roomType').value,
            maxParticipants: parseInt(document.getElementById('maxParticipants').value),
            password: document.getElementById('roomPassword').value,
            allowScreenShare: document.getElementById('allowScreenShare').checked,
            allowChat: document.getElementById('allowChat').checked
        };

        if (!roomData.name.trim()) {
            this.showNotification('Room name is required', 'error');
            return;
        }

        try {
            const response = await fetch('/api/rooms/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(roomData)
            });
            
            const result = await response.json();
            this.hideModal('createRoomModal');
            this.showNotification('Room created successfully!', 'success');
            
            // Auto-join the created room
            setTimeout(() => {
                this.joinRoomById(result.roomId, roomData.password);
            }, 1000);
        } catch (error) {
            console.error('Error creating room:', error);
            this.showNotification('Failed to create room', 'error');
        }
    }

    updateConferenceHeader() {
        if (this.currentRoom) {
            this.currentRoomName.textContent = this.currentRoom.name || 'Conference Room';
            const participantCount = this.peerConnections.size + 1; // +1 for local user
            this.roomParticipants.textContent = `${participantCount} participant${participantCount !== 1 ? 's' : ''}`;
        }
    }

    leaveConference() {
        if (this.currentRoom) {
            console.log('Leaving conference room:', this.currentRoom.roomId);
            
            // Emit leave room event
            this.socket.emit('leave-room', { roomId: this.currentRoom.roomId });
            
            // Clean up connections and streams
            this.cleanup();
            
            // Show lobby view
            this.showLobbyView();
            
            // Reconnect to lobby
            this.initializeSocket();
        }
    }

    async rejoinRoom() {
        if (this.currentRoom) {
            try {
                console.log('Rejoining room:', this.currentRoom.roomId);
                
                // Get user media again
                if (!this.localStream) {
                    await this.getUserMedia();
                }
                
                // Rejoin the room
                this.socket.emit('join-room', {
                    roomId: this.currentRoom.roomId,
                    username: this.username,
                    password: null // We don't store passwords, so assume no password needed for rejoining
                });
                
                this.showNotification('Rejoined room successfully', 'success');
            } catch (error) {
                console.error('Error rejoining room:', error);
                this.showNotification('Failed to rejoin room', 'error');
                this.showLobbyView();
            }
        }
    }

    showInviteModal() {
        if (this.currentRoom) {
            document.getElementById('roomLink').value = `${window.location.origin}?room=${this.currentRoom.roomId}`;
            document.getElementById('roomCode').value = this.currentRoom.roomId;
            this.showModal('inviteModal');
        }
    }

    // Modal Methods
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
        }
    }

    // Settings Methods
    showSettingsModal() {
        this.populateSettingsModal();
        this.showModal('settingsModal');
    }

    populateSettingsModal() {
        document.getElementById('username').value = this.userProfile.username;
        document.getElementById('audioVolume').value = 100;
        document.getElementById('videoQuality').value = this.settings.videoQuality;
        document.getElementById('videoFrameRate').value = this.settings.videoFrameRate;
        document.getElementById('autoMute').checked = this.settings.autoMute;
        document.getElementById('notifications').checked = this.settings.notifications;
        
        this.populateMediaDevices();
    }

    async populateMediaDevices() {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            
            const audioInputs = document.getElementById('audioInput');
            const audioOutputs = document.getElementById('audioOutput');
            const videoInputs = document.getElementById('videoInput');
            
            // Clear existing options except default
            audioInputs.innerHTML = '<option value="default">Default</option>';
            audioOutputs.innerHTML = '<option value="default">Default</option>';
            videoInputs.innerHTML = '<option value="default">Default</option>';
            
            devices.forEach(device => {
                const option = document.createElement('option');
                option.value = device.deviceId;
                option.textContent = device.label || `${device.kind} ${device.deviceId.substr(0, 8)}`;
                
                switch (device.kind) {
                    case 'audioinput':
                        audioInputs.appendChild(option);
                        break;
                    case 'audiooutput':
                        audioOutputs.appendChild(option);
                        break;
                    case 'videoinput':
                        videoInputs.appendChild(option);
                        break;
                }
            });
        } catch (error) {
            console.error('Error getting media devices:', error);
        }
    }

    saveSettings() {
        this.settings = {
            audioInput: document.getElementById('audioInput').value,
            audioOutput: document.getElementById('audioOutput').value,
            videoInput: document.getElementById('videoInput').value,
            videoQuality: document.getElementById('videoQuality').value,
            videoFrameRate: parseInt(document.getElementById('videoFrameRate').value),
            autoMute: document.getElementById('autoMute').checked,
            notifications: document.getElementById('notifications').checked
        };
        
        this.userProfile.username = document.getElementById('username').value || 'Guest User';
        this.currentUser.textContent = this.userProfile.username;
        
        this.saveSettingsToStorage();
        this.hideModal('settingsModal');
        this.showNotification('Settings saved successfully!', 'success');
    }

    // Profile Methods
    showProfileModal() {
        this.populateProfileModal();
        this.showModal('profileModal');
    }

    populateProfileModal() {
        document.getElementById('profileUsername').value = this.userProfile.username;
        document.getElementById('profileEmail').value = this.userProfile.email;
        document.getElementById('profileBio').value = this.userProfile.bio;
        document.getElementById('userAvatar').textContent = this.userProfile.avatar;
    }

    saveProfile() {
        this.userProfile = {
            username: document.getElementById('profileUsername').value || 'Guest User',
            email: document.getElementById('profileEmail').value,
            bio: document.getElementById('profileBio').value,
            avatar: document.getElementById('userAvatar').textContent
        };
        
        this.currentUser.textContent = this.userProfile.username;
        this.saveProfileToStorage();
        this.hideModal('profileModal');
        this.showNotification('Profile saved successfully!', 'success');
    }

    // Utility Methods
    copyToClipboard(elementId) {
        const element = document.getElementById(elementId);
        element.select();
        document.execCommand('copy');
        this.showNotification('Copied to clipboard!', 'success');
    }

    shareToWhatsApp() {
        const link = document.getElementById('roomLink').value;
        const text = `Join my video conference: ${link}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }

    shareToEmail() {
        const link = document.getElementById('roomLink').value;
        const subject = 'Video Conference Invitation';
        const body = `You're invited to join my video conference!\n\nRoom Link: ${link}\n\nJoin us for a video call!`;
        window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    }

    shareToTwitter() {
        const link = document.getElementById('roomLink').value;
        const text = `Join my video conference: ${link}`;
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank');
    }

    showNotification(message, type = 'info') {
        // Simple notification system
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            color: white;
            font-weight: 600;
            z-index: 10000;
            animation: slideIn 0.3s ease-out;
        `;
        
        switch (type) {
            case 'success':
                notification.style.background = '#48bb78';
                break;
            case 'error':
                notification.style.background = '#e53e3e';
                break;
            case 'warning':
                notification.style.background = '#ed8936';
                break;
            default:
                notification.style.background = '#667eea';
        }
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // Storage Methods
    saveSettingsToStorage() {
        localStorage.setItem('videoConferenceSettings', JSON.stringify(this.settings));
    }

    loadSettings() {
        const saved = localStorage.getItem('videoConferenceSettings');
        if (saved) {
            this.settings = { ...this.settings, ...JSON.parse(saved) };
        }
    }

    saveProfileToStorage() {
        localStorage.setItem('videoConferenceProfile', JSON.stringify(this.userProfile));
    }

    loadProfile() {
        const saved = localStorage.getItem('videoConferenceProfile');
        if (saved) {
            this.userProfile = { ...this.userProfile, ...JSON.parse(saved) };
            this.currentUser.textContent = this.userProfile.username;
        }
    }

    cleanup() {
        console.log('Cleaning up video conference...');
        
        // Leave room if currently in one
        if (this.currentRoom && this.socket) {
            console.log('Leaving room:', this.currentRoom.roomId);
            this.socket.emit('leave-room', { roomId: this.currentRoom.roomId });
        }
        
        // Close all peer connections
        this.peerConnections.forEach((peerConnection, socketId) => {
            console.log('Closing peer connection with:', socketId);
            peerConnection.close();
        });
        this.peerConnections.clear();
        
        // Stop all media streams
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => {
                track.stop();
            });
            this.localStream = null;
        }
        
        if (this.screenStream) {
            this.screenStream.getTracks().forEach(track => {
                track.stop();
            });
            this.screenStream = null;
        }
        
        // Clear video elements
        const videoElements = document.querySelectorAll('video[id^="remoteVideo-"]');
        videoElements.forEach(video => {
            video.srcObject = null;
        });
        
        // Stop heartbeat
        this.stopHeartbeat();
        
        // Stop hands
        this.stopHandsLoop();
        if (this.hands) {
            try { this.hands.close && this.hands.close(); } catch (_) {}
            this.hands = null;
        }
        if (this.handCtx && this.handCanvas) {
            this.handCtx.clearRect(0, 0, this.handCanvas.width, this.handCanvas.height);
        }

        // Disconnect socket
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        
        // Reset state
        this.currentRoom = null;
        this.isMuted = false;
        this.isVideoOn = true;
        this.isScreenSharing = false;
        
        console.log('Cleanup completed');
    }

    startHeartbeat() {
        // Send ping every 30 seconds
        this.heartbeatInterval = setInterval(() => {
            if (this.socket && this.socket.connected) {
                this.socket.emit('ping');
            }
        }, 30000);
    }

    stopHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
}

// Initialize the video conference when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new VideoConference();
});
