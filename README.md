# 2D Video Conference System

A modern, real-time video conference system built with WebRTC, Socket.IO, and Express.js. Features peer-to-peer video streaming, screen sharing, real-time chat, and multi-participant support.

## Features

- 🎥 **Real-time Video Streaming**: High-quality video calls using WebRTC
- 🏠 **Lobby System**: Browse and join available rooms
- 🚪 **Room Management**: Create, join, and manage different types of rooms
- 🔒 **Room Types**: Public, Private, and Class rooms with password protection
- 🔊 **Audio Controls**: Mute/unmute functionality with device selection
- 📹 **Video Toggle**: Turn camera on/off during calls
- 🖥️ **Screen Sharing**: Share your screen with other participants
- 💬 **Real-time Chat**: Text messaging during video calls
- 👥 **Multi-participant Support**: Support for multiple users in a room
- ⚙️ **Settings Panel**: Configure audio/video devices and preferences
- 👤 **User Profiles**: Manage your profile with avatar and bio
- 📤 **Invite System**: Share room links via WhatsApp, Email, Twitter
- 🔍 **Room Search & Filter**: Find rooms by name, description, or type
- 📱 **Responsive Design**: Works on desktop and mobile devices
- 🎨 **Modern UI**: Beautiful, intuitive interface with gradient backgrounds

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Node.js, Express.js
- **Real-time Communication**: Socket.IO, WebRTC
- **Styling**: Modern CSS with gradients and animations

## Prerequisites

- Node.js (version 14 or higher)
- npm (Node Package Manager)
- Modern web browser with WebRTC support (Chrome, Firefox, Safari, Edge)

## Installation

1. **Clone or download the project files**
   ```bash
   # If you have git, you can clone the repository
   git clone <repository-url>
   cd video-conference-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

## Usage

### Lobby Features

1. **Browse Rooms**: View all available rooms in the lobby
2. **Search & Filter**: Use the search bar and filter dropdown to find specific rooms
3. **Quick Join**: Enter a room ID directly to join quickly
4. **Create Room**: Click "Create Room" to set up a new conference room

### Creating a Room

1. Click "➕ Create Room" in the lobby
2. Fill in room details:
   - Room name and description
   - Room type (Public, Private, or Class)
   - Maximum participants
   - Password (for private rooms)
   - Permissions (screen sharing, chat)
3. Click "Create Room" to create and auto-join

### Joining a Room

1. **From Lobby**: Click "Join Room" on any room card
2. **Quick Join**: Enter room ID in the quick join section
3. Enter your name when prompted
4. Enter password if required for private rooms
5. Allow camera and microphone access when prompted

### Settings & Profile

1. **Settings**: Click "⚙️ Settings" to configure:
   - Audio/Video devices
   - Video quality and frame rate
   - Display name
   - Auto-mute and notification preferences

2. **Profile**: Click "👤 Profile" to manage:
   - Username and email
   - Bio and avatar
   - Personal preferences

### Conference Controls

- **🔇/🔊**: Toggle microphone mute/unmute
- **📹/📷**: Toggle camera on/off
- **🖥️**: Start/stop screen sharing
- **⚙️**: Open settings during call
- **Leave Room**: Exit the conference
- **Invite**: Share room link with others

### Chat & Invitations

- **Chat**: Type messages in the chat input field
- **Invite**: Click "Invite" to share room via:
  - Direct link copy
  - WhatsApp
  - Email
  - Twitter

## API Endpoints

- `GET /` - Main application page
- `GET /api/rooms` - List all available rooms
- `POST /api/rooms/create` - Create a new room
- `GET /api/rooms/:roomId` - Get specific room details
- `DELETE /api/rooms/:roomId` - Delete a room
- `GET /api/health` - Health check endpoint

## WebSocket Events

### Client to Server
- `join-room` - Join a video conference room
- `leave-room` - Leave the current room
- `get-rooms` - Request list of available rooms
- `offer` - Send WebRTC offer
- `answer` - Send WebRTC answer
- `ice-candidate` - Send ICE candidate
- `chat-message` - Send chat message
- `screen-share-start` - Start screen sharing
- `screen-share-stop` - Stop screen sharing
- `user-status-update` - Update user status

### Server to Client
- `room-joined` - Successfully joined a room
- `room-left` - Left the room
- `rooms-list` - List of available rooms
- `room-error` - Error joining room (invalid password, etc.)
- `user-joined` - New user joined the room
- `user-left` - User left the room
- `room-participants` - Current room participants
- `offer` - Receive WebRTC offer
- `answer` - Receive WebRTC answer
- `ice-candidate` - Receive ICE candidate
- `chat-message` - Receive chat message
- `screen-share-start` - User started screen sharing
- `screen-share-stop` - User stopped screen sharing

## Browser Compatibility

This application requires modern browsers with WebRTC support:

- ✅ Chrome 56+
- ✅ Firefox 52+
- ✅ Safari 11+
- ✅ Edge 79+

## Security Considerations

- The application uses STUN servers for NAT traversal
- For production use, consider implementing:
  - Authentication and authorization
  - HTTPS/WSS for secure connections
  - TURN servers for enterprise networks
  - Rate limiting and abuse prevention

## Development

### Running in Development Mode

```bash
npm run dev
```

This uses nodemon for automatic server restarts on file changes.

### Project Structure

```
video-conference-system/
├── index.html          # Main HTML file
├── styles.css          # CSS styles
├── script.js           # Client-side JavaScript
├── server.js           # Node.js server
├── package.json        # Dependencies and scripts
└── README.md          # This file
```

## Troubleshooting

### Common Issues

1. **Camera/Microphone not working**
   - Check browser permissions
   - Ensure HTTPS (required for camera access on most browsers)
   - Try refreshing the page

2. **Connection issues**
   - Check firewall settings
   - Ensure STUN servers are accessible
   - Try different browsers

3. **Screen sharing not working**
   - Ensure browser supports getDisplayMedia API
   - Check browser permissions for screen sharing

### Browser Console

Check the browser console (F12) for error messages and debugging information.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Future Enhancements

- [ ] Recording capabilities
- [ ] Virtual backgrounds
- [ ] File sharing
- [ ] Whiteboard collaboration
- [ ] Breakout rooms
- [ ] Mobile app
- [ ] Integration with calendar systems
- [ ] Advanced moderation tools
