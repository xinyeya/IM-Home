<template>
  <view class="chat-container">
    <view class="sidebar" :class="{ 'sidebar-open': showSidebar }">
      <view class="sidebar-header">
        <text>聊天室列表</text>
        <text class="close-sidebar" @click="toggleSidebar">×</text>
      </view>
      <scroll-view scroll-y="true" class="room-list">
        <view 
          v-for="room in rooms" 
          :key="room._id" 
          class="room-item" 
          :class="{ 'room-active': currentRoom && currentRoom._id === room._id }"
          @click="selectRoom(room)"
        >
          <text class="room-name">{{ room.name }}</text>
          <text class="room-tag" v-if="room.isPrivate">私密</text>
        </view>
      </scroll-view>
    </view>
    <view class="sidebar-mask" v-if="showSidebar" @click="toggleSidebar"></view>

    <view class="main-chat">
      <view class="topbar">
        <view class="topbar-left">
          <view class="menu-icon" @click="toggleSidebar">☰</view>
          <view class="room-dot" :class="{ 'room-dot-private': currentRoom && currentRoom.isPrivate }"></view>
          <text class="topbar-title">{{ currentRoom ? currentRoom.name : '请选择聊天室' }}</text>
        </view>
        <text class="topbar-action" @click="logout">退出</text>
      </view>

      <scroll-view scroll-y="true" class="message-list" :scroll-into-view="scrollInto">
        <view v-for="(msg, index) in messages" :key="index" :id="'msg-'+index" class="message-item" :class="{'self': isSelf(msg)}">
          <image class="avatar" :src="msg.sender.avatar"></image>
          <view class="content">
            <view class="meta" v-if="!isSelf(msg)">
              <text class="username">{{ msg.sender.username }}</text>
              <text class="time">{{ formatTime(msg.createdAt) }}</text>
            </view>
            <view class="meta self-meta" v-else>
              <text class="time">{{ formatTime(msg.createdAt) }}</text>
              <text class="username self-username">{{ msg.sender.username }}</text>
            </view>

            <view class="bubble" :class="{ 'bubble-image': msg.type === 'image' }">
              <text v-if="msg.type === 'text'">{{ msg.content }}</text>
              <image v-if="msg.type === 'image'" :src="serverUrl + msg.content" mode="widthFix" class="chat-image" @click="previewImage(serverUrl + msg.content)"></image>
            </view>
          </view>
        </view>
      </scroll-view>
      
      <view class="input-area" v-if="currentRoom">
        <view class="action-btn" @click="chooseImage">+</view>
        <input class="input" type="text" v-model="inputText" @confirm="sendText" placeholder="发送消息..." />
        <button class="send-btn" @click="sendText">发送</button>
      </view>
    </view>
  </view>
</template>

<script>
import io from 'socket.io-client';
import config from '../../config.js';

export default {
  data() {
    return {
      user: null,
      messages: [],
      inputText: '',
      socket: null,
      scrollInto: '',
      serverUrl: config.baseURL,
      rooms: [],
      currentRoom: null,
      showSidebar: false
    };
  },
  onLoad() {
    const user = uni.getStorageSync('user');
    if (!user) {
      uni.redirectTo({ url: '/pages/login/login' });
      return;
    }
    this.user = user;
    this.initSocket();
    this.loadRooms();
  },
  methods: {
    isSelf(msg) {
      if (!msg || !msg.sender) return false;
      const senderId = String(msg.sender._id || msg.sender);
      const myId = String(this.user._id);
      return senderId === myId;
    },
    toggleSidebar() {
      this.showSidebar = !this.showSidebar;
    },
    async loadRooms() {
      try {
        const res = await uni.request({
          url: `${this.serverUrl}/api/rooms`,
          data: { userId: this.user._id }
        });
        if (res.data && res.data.success) {
          this.rooms = res.data.rooms;
          if (this.rooms.length > 0 && !this.currentRoom) {
            this.selectRoom(this.rooms[0]);
          }
        }
      } catch (e) {
        console.error(e);
      }
    },
    selectRoom(room) {
      this.currentRoom = room;
      this.showSidebar = false;
      this.loadHistory();
    },
    logout() {
      uni.removeStorageSync('user');
      uni.redirectTo({ url: '/pages/login/login' });
    },
    formatTime(v) {
      if (!v) return '';
      const d = new Date(v);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return `${hh}:${mm}`;
    },
    async loadHistory() {
      if (!this.currentRoom) return;
      try {
        const res = await uni.request({
          url: `${this.serverUrl}/api/messages`,
          data: { roomId: this.currentRoom._id }
        });
        if (res.data && res.data.success) {
          this.messages = res.data.messages;
          this.scrollToBottom();
        }
      } catch (e) {
        console.error(e);
      }
    },
    initSocket() {
      this.socket = io(this.serverUrl);
      this.socket.on('connect', () => {
        this.socket.emit('join', this.user._id);
      });
      this.socket.on('receiveMessage', (msg) => {
        if (this.currentRoom && msg.roomId === this.currentRoom._id) {
          this.messages.push(msg);
          this.scrollToBottom();
        }
      });
    },
    sendText() {
      if (!this.inputText.trim() || !this.currentRoom) return;
      
      const msgData = {
        senderId: this.user._id,
        roomId: this.currentRoom._id,
        content: this.inputText,
        type: 'text'
      };

      this.socket.emit('sendMessage', msgData);
      
      // Opt: Optionally append optimistically or wait for broadcast
      this.inputText = '';
    },
    chooseImage() {
      uni.chooseImage({
        count: 1,
        success: (res) => {
          const tempFilePaths = res.tempFilePaths;
          this.uploadImage(tempFilePaths[0]);
        }
      });
    },
    uploadImage(filePath) {
      if (!this.currentRoom) return;
      uni.uploadFile({
        url: `${this.serverUrl}/api/upload`,
        filePath: filePath,
        name: 'image',
        success: (uploadFileRes) => {
          const res = JSON.parse(uploadFileRes.data);
          if (res.success) {
            this.socket.emit('sendMessage', {
              senderId: this.user._id,
              roomId: this.currentRoom._id,
              content: res.url,
              type: 'image'
            });
          }
        }
      });
    },
    previewImage(url) {
      uni.previewImage({
        urls: [url]
      });
    },
    scrollToBottom() {
      this.$nextTick(() => {
        setTimeout(() => {
          this.scrollInto = 'msg-' + (this.messages.length - 1);
        }, 100);
      });
    }
  }
};
</script>

<style>
page {
  background-color: #f5f5f5;
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
}
.chat-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  max-width: 800px;
  background: linear-gradient(180deg, #f1f5ff 0%, #f7f7fb 40%, #f5f5f5 100%);
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
  position: relative;
}
@media (min-width: 768px) {
  .chat-container {
    height: 90vh;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid #e0e0e0;
    flex-direction: row;
  }
  .sidebar {
    position: static;
    width: 250px;
    height: 100%;
    transform: none;
    box-shadow: none;
    border-right: 1px solid rgba(17, 24, 39, 0.06);
  }
  .sidebar-mask {
    display: none;
  }
  .menu-icon {
    display: none;
  }
}
.sidebar {
  position: absolute;
  left: 0;
  top: 0;
  width: 70%;
  max-width: 300px;
  height: 100%;
  background: #fff;
  z-index: 100;
  transform: translateX(-100%);
  transition: transform 0.3s ease;
  display: flex;
  flex-direction: column;
  box-shadow: 2px 0 10px rgba(0,0,0,0.1);
}
.sidebar-open {
  transform: translateX(0);
}
.sidebar-mask {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.4);
  z-index: 99;
}
.sidebar-header {
  height: 54px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #eee;
  font-weight: bold;
  color: #333;
}
.close-sidebar {
  font-size: 24px;
  color: #999;
  cursor: pointer;
}
.room-list {
  flex: 1;
  overflow: hidden;
}
.room-item {
  padding: 15px;
  border-bottom: 1px solid #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: background 0.2s;
}
.room-item:hover {
  background: #f9fafb;
}
.room-active {
  background: #f0f5ff !important;
}
.room-name {
  font-size: 15px;
  color: #333;
}
.room-tag {
  font-size: 11px;
  color: #ef4444;
  background: #fee2e2;
  padding: 2px 6px;
  border-radius: 4px;
}
.main-chat {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
}
.menu-icon {
  font-size: 20px;
  margin-right: 12px;
  color: #666;
  cursor: pointer;
}
.topbar {
  height: 54px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.9);
  border-bottom: 1px solid rgba(17, 24, 39, 0.06);
  backdrop-filter: blur(10px);
}
.topbar-left {
  display: flex;
  align-items: center;
}
.room-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.15);
  margin-right: 10px;
}
.topbar-title {
  font-size: 16px;
  font-weight: 700;
  color: #111827;
}
.topbar-action {
  font-size: 13px;
  color: #6b7280;
}
.message-list {
  flex: 1;
  padding: 14px 12px;
  overflow: hidden;
}
.message-item {
  display: flex;
  margin-bottom: 14px;
  flex-direction: row;
}
.message-item.self {
  flex-direction: row-reverse;
}
.avatar {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(17, 24, 39, 0.06);
  flex-shrink: 0;
}
.content {
  max-width: 70%;
  margin: 0 10px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.message-item.self .content {
  align-items: flex-end;
}
.meta {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
  justify-content: flex-start;
}
.self-meta {
  justify-content: flex-end;
}
.username {
  font-size: 12px;
  color: #6b7280;
  font-weight: 600;
  margin-right: 8px;
  margin-left: 0;
}
.self-username {
  margin-left: 8px;
  margin-right: 0;
}
.time {
  font-size: 11px;
  color: rgba(107, 114, 128, 0.8);
}
.bubble {
  background: #fff;
  color: #333;
  padding: 10px 12px;
  border-radius: 8px;
  word-break: break-all;
  border: 1px solid rgba(17, 24, 39, 0.06);
  box-shadow: none;
  position: relative;
}
.bubble::before {
  content: '';
  position: absolute;
  top: 12px;
  width: 0;
  height: 0;
  border: 6px solid transparent;
}
.message-item:not(.self) .bubble::before {
  left: -12px;
  border-right-color: #fff;
}
.message-item.self .bubble {
  background-color: #95ec69;
  color: #333;
  border: 1px solid rgba(0, 0, 0, 0.05);
}
.message-item.self .bubble::before {
  right: -12px;
  border-left-color: #95ec69;
}
.bubble-image {
  padding: 0;
  background: transparent !important;
  color: #111827;
  border: none !important;
}
.bubble-image::before {
  display: none !important;
}
.message-item.self .bubble-image {
  background: transparent !important;
  color: #111827;
  border: none !important;
}
.chat-image {
  max-width: 150px;
  border-radius: 10px;
}
.input-area {
  display: flex;
  align-items: center;
  padding: 10px;
  background: rgba(255, 255, 255, 0.95);
  border-top: 1px solid rgba(17, 24, 39, 0.06);
  backdrop-filter: blur(10px);
}
.action-btn {
  width: 36px;
  height: 36px;
  line-height: 32px;
  text-align: center;
  font-size: 24px;
  color: #5b8cff;
  border: 1px solid rgba(91, 140, 255, 0.25);
  border-radius: 50%;
  margin-right: 10px;
  background: rgba(91, 140, 255, 0.08);
}
.input {
  flex: 1;
  height: 36px;
  background-color: rgba(17, 24, 39, 0.04);
  border-radius: 18px;
  padding: 0 15px;
}
.send-btn {
  width: 60px;
  height: 36px;
  line-height: 36px;
  font-size: 14px;
  margin-left: 10px;
  background: linear-gradient(90deg, #5b8cff 0%, #7c5cff 100%);
  color: #fff;
  border-radius: 18px;
  padding: 0;
}
</style>
