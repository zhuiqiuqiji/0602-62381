<template>
  <div class="lobby-container">
    <div class="lobby-bg">
      <div class="network-nodes">
        <div v-for="i in 12" :key="i" class="node" :style="getNodeStyle(i)"></div>
      </div>
    </div>

    <div class="lobby-content">
      <div class="back-btn" @click="$emit('backToMenu')">
        ← 返回主菜单
      </div>

      <div class="lobby-header">
        <div class="lobby-icon">🌐</div>
        <h1>在线对战</h1>
        <p class="subtitle">Pétanque Online</p>
      </div>

      <div v-if="lobbyPhase === 'setup'" class="lobby-setup">
        <div class="setup-card">
          <h2>输入你的昵称</h2>
          <input 
            v-model="playerName" 
            type="text" 
            class="name-input"
            placeholder="输入昵称..."
            maxlength="12"
          >
          
          <div class="setup-actions">
            <button class="action-btn host-btn" @click="createRoom">
              <span class="btn-icon">🏠</span>
              创建房间
            </button>
            <button class="action-btn join-btn" @click="showJoinInput = true">
              <span class="btn-icon">🚪</span>
              加入房间
            </button>
          </div>

          <div v-if="showJoinInput" class="join-input-wrapper">
            <h3>输入房间码</h3>
            <div class="room-code-inputs">
              <input 
                v-for="i in 6" 
                :key="i"
                v-model="joinCodeDigits[i-1]"
                type="text"
                maxlength="1"
                class="code-digit"
                :ref="el => setCodeRef(el, i-1)"
                @input="onCodeDigitInput(i-1)"
                @keydown="onCodeKeyDown($event, i-1)"
              >
            </div>
            <button 
              class="action-btn confirm-btn" 
              :disabled="joinCodeDigits.join('').length < 6"
              @click="joinRoom"
            >
              加入房间 →
            </button>
          </div>
        </div>
      </div>

      <div v-if="lobbyPhase === 'host'" class="room-lobby">
        <div class="room-code-display">
          <div class="code-label">房间码</div>
          <div class="room-code">
            <span v-for="(ch, i) in roomCode" :key="i" class="code-char">{{ ch }}</span>
          </div>
          <div class="code-hint">分享房间码给你的好友</div>
          <button class="copy-btn" @click="copyRoomCode">
            📋 复制房间码
          </button>
        </div>

        <div class="players-list">
          <h3>等待玩家加入...</h3>
          <div class="players-row">
            <div class="player-slot host">
              <div class="player-avatar">👤</div>
              <div class="player-name">{{ playerName }}</div>
              <div class="player-badge host-badge">房主</div>
            </div>
            <div class="vs-indicator">VS</div>
            <div class="player-slot" :class="{ filled: opponentConnected }">
              <template v-if="opponentConnected">
                <div class="player-avatar">🤖</div>
                <div class="player-name">{{ opponentName }}</div>
              </template>
              <template v-else>
                <div class="player-avatar empty">?</div>
                <div class="player-name empty">等待中...</div>
              </template>
            </div>
          </div>
        </div>

        <div v-if="!opponentConnected" class="waiting-status">
          <div class="spinner"></div>
          <span>正在等待对手连接...</span>
          <div class="simulate-hint" @click="simulateOpponentJoin">
            [测试] 模拟对手加入
          </div>
        </div>

        <div class="terrain-select">
          <h3>选择场地</h3>
          <div class="terrain-options">
            <div 
              v-for="t in terrains" 
              :key="t.id"
              class="terrain-option"
              :class="{ selected: selectedTerrain === t.id }"
              :style="getTerrainStyle(t.id)"
              @click="selectedTerrain = t.id"
            >
              <span class="terrain-icon">{{ t.icon }}</span>
              <span class="terrain-name">{{ t.name }}</span>
            </div>
          </div>
        </div>

        <div class="lobby-actions">
          <button 
            class="action-btn start-btn" 
            :disabled="!opponentConnected"
            @click="startMatch"
          >
            {{ opponentConnected ? '▶️ 开始比赛' : '等待对手...' }}
          </button>
        </div>
      </div>

      <div v-if="lobbyPhase === 'join'" class="room-lobby">
        <div class="room-status">
          <div class="status-icon">✅</div>
          <div class="status-text">已连接到房间 {{ roomCode }}</div>
        </div>

        <div class="players-list">
          <h3>房间玩家</h3>
          <div class="players-row">
            <div class="player-slot">
              <div class="player-avatar">🤖</div>
              <div class="player-name">{{ opponentName }}</div>
              <div class="player-badge host-badge">房主</div>
            </div>
            <div class="vs-indicator">VS</div>
            <div class="player-slot filled">
              <div class="player-avatar">👤</div>
              <div class="player-name">{{ playerName }}</div>
            </div>
          </div>
        </div>

        <div class="waiting-status">
          <div class="spinner"></div>
          <span>等待房主开始比赛...</span>
          <div class="simulate-hint" @click="startMatch">
            [测试] 直接开始
          </div>
        </div>
      </div>
    </div>

    <div v-if="copyNotification" class="copy-toast">
      ✅ 房间码已复制到剪贴板
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import { TERRAIN_LIST } from '../config/terrains.js'

const props = defineProps({
  roomCode: { type: String, default: '' },
  isHost: { type: Boolean, default: false },
  playerName: { type: String, default: '玩家' }
})

const emit = defineEmits(['backToMenu', 'startMatch'])

const terrains = TERRAIN_LIST
const nameInput = ref(props.playerName || '玩家')
const playerName = ref(props.playerName || '玩家')
const showJoinInput = ref(false)
const lobbyPhase = ref(props.isHost ? 'setup' : 'setup')
const roomCode = ref(props.roomCode || '')
const selectedTerrain = ref('sand')
const opponentConnected = ref(false)
const opponentName = ref('')
const copyNotification = ref(false)
const joinCodeDigits = reactive(['', '', '', '', '', ''])
const codeRefs = []

function setCodeRef(el, idx) {
  if (el) codeRefs[idx] = el
}

function onCodeDigitInput(idx) {
  joinCodeDigits[idx] = joinCodeDigits[idx].toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (joinCodeDigits[idx] && idx < 5) {
    nextTick(() => codeRefs[idx + 1]?.focus())
  }
}

function onCodeKeyDown(e, idx) {
  if (e.key === 'Backspace' && !joinCodeDigits[idx] && idx > 0) {
    nextTick(() => codeRefs[idx - 1]?.focus())
  }
}

function getNodeStyle(i) {
  return {
    left: `${5 + (i * 8.3) % 90}%`,
    top: `${10 + (i * 13) % 80}%`,
    animationDelay: `${i * 0.4}s`
  }
}

function getTerrainStyle(id) {
  const styles = {
    sand: { bg: 'linear-gradient(135deg, #d4a574, #c4956a)' },
    hard: { bg: 'linear-gradient(135deg, #7a7a7a, #6a6a6a)' },
    countryside: { bg: 'linear-gradient(135deg, #90BE6D, #a89070)' },
    plaza: { bg: 'linear-gradient(135deg, #B0C4DE, #b8b0a0)' },
    beach: { bg: 'linear-gradient(135deg, #87CEEB, #f5deb3)' }
  }
  return styles[id] || { bg: '#666' }
}

function createRoom() {
  if (!nameInput.value.trim()) return
  playerName.value = nameInput.value.trim()
  roomCode.value = props.roomCode || generateCode()
  lobbyPhase.value = 'host'
}

function joinRoom() {
  if (!nameInput.value.trim()) return
  playerName.value = nameInput.value.trim()
  roomCode.value = joinCodeDigits.join('').toUpperCase()
  lobbyPhase.value = 'join'
  opponentName.value = '远程玩家' + Math.floor(Math.random() * 900 + 100)
}

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

function simulateOpponentJoin() {
  const names = ['皮埃尔', '马塞尔', '亨利', '雅克', '让', '路易', '保罗']
  opponentName.value = names[Math.floor(Math.random() * names.length)]
  opponentConnected.value = true
}

async function copyRoomCode() {
  try {
    await navigator.clipboard.writeText(roomCode.value)
    copyNotification.value = true
    setTimeout(() => copyNotification.value = false, 2000)
  } catch {
    copyNotification.value = true
    setTimeout(() => copyNotification.value = false, 2000)
  }
}

function startMatch() {
  emit('startMatch', { terrain: selectedTerrain.value })
}
</script>

<style scoped>
.lobby-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #0c1445 0%, #1a1a3e 50%, #0f2847 100%);
  color: #fff;
}

.lobby-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.network-nodes {
  position: absolute;
  inset: 0;
}
.node {
  position: absolute;
  width: 8px;
  height: 8px;
  background: rgba(100, 200, 255, 0.4);
  border-radius: 50%;
  box-shadow: 0 0 15px rgba(100, 200, 255, 0.5);
  animation: pulse 3s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { transform: scale(1); opacity: 0.4; }
  50% { transform: scale(1.5); opacity: 0.8; }
}

.lobby-content {
  position: relative;
  z-index:10;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
  overflow-y: auto;
}

.back-btn {
  position: absolute;
  top: 15px;
  left: 20px;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 14px;
  transition: all 0.2s;
  z-index: 20;
}
.back-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.lobby-header {
  text-align: center;
  margin: 30px 0 25px;
}
.lobby-icon { font-size: 56px; margin-bottom: 8px; }
.lobby-header h1 {
  font-size: 36px;
  margin: 0;
  color: #64b5f6;
  text-shadow: 0 2px 20px rgba(100, 181, 246, 0.4);
}
.subtitle {
  color: #888;
  letter-spacing: 4px;
  margin-top: 4px;
  font-style: italic;
}

.setup-card {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 30px;
  max-width: 420px;
  width: 100%;
  backdrop-filter: blur(10px);
}
.setup-card h2 {
  font-size: 18px;
  margin: 0 0 12px;
  color: #64b5f6;
  text-align: center;
}
.name-input {
  width: 100%;
  padding: 14px 18px;
  background: rgba(0, 0, 0, 0.3);
  border: 2px solid rgba(255, 255, 255, 0.15);
  border-radius: 10px;
  color: #fff;
  font-size: 16px;
  text-align: center;
  margin-bottom: 20px;
  outline: none;
  transition: border-color 0.2s;
}
.name-input:focus {
  border-color: #64b5f6;
}
.name-input::placeholder { color: #666; }

.setup-actions {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}
.action-btn {
  flex: 1;
  padding: 14px 16px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-size: 14px;
  font-weight: bold;
  color: #fff;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.host-btn {
  background: linear-gradient(135deg, #4caf50, #2e7d32);
}
.host-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(76, 175, 80, 0.4);
}
.join-btn {
  background: linear-gradient(135deg, #2196f3, #1565c0);
}
.join-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(33, 150, 243, 0.4);
}
.confirm-btn {
  width: 100%;
  margin-top: 15px;
  background: linear-gradient(135deg, #ff9800, #f57c00);
}
.confirm-btn:hover:not(:disabled) {
  transform: translateY(-2px);
}

.join-input-wrapper h3 {
  font-size: 15px;
  color: #aaa;
  margin: 15px 0 10px;
  text-align: center;
  font-weight: 500;
}
.room-code-inputs {
  display: flex;
  gap: 8px;
  justify-content: center;
}
.code-digit {
  width: 42px;
  height: 52px;
  text-align: center;
  font-size: 24px;
  font-weight: bold;
  background: rgba(0, 0, 0, 0.3);
  border: 2px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  color: #64b5f6;
  outline: none;
  text-transform: uppercase;
  transition: border-color 0.2s;
}
.code-digit:focus { border-color: #64b5f6; }

.room-lobby {
  max-width: 500px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  margin-top: 20px;
}

.room-code-display {
  background: rgba(100, 181, 246, 0.1);
  border: 2px solid rgba(100, 181, 246, 0.3);
  border-radius: 14px;
  padding: 20px 30px;
  text-align: center;
}
.code-label {
  font-size: 12px;
  color: #aaa;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 8px;
}
.room-code {
  display: flex;
  gap: 6px;
  justify-content: center;
  margin-bottom: 8px;
}
.code-char {
  width: 38px;
  height: 46px;
  background: rgba(0, 0, 0, 0.4);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: bold;
  color: #64b5f6;
  font-family: monospace;
}
.code-hint {
  font-size: 12px;
  color: #888;
  margin-bottom: 10px;
}
.copy-btn {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #fff;
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}
.copy-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.room-status {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(76, 175, 80, 0.1);
  border: 1px solid rgba(76, 175, 80, 0.3);
  padding: 12px 20px;
  border-radius: 10px;
}
.status-icon { font-size: 20px; }
.status-text { color: #81c784; font-weight: 500; }

.players-list { width: 100%; }
.players-list h3 {
  font-size: 15px;
  color: #aaa;
  text-align: center;
  margin: 0 0 15px;
  font-weight: 500;
}
.players-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
}
.player-slot {
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 18px 20px;
  text-align: center;
  min-width: 130px;
  position: relative;
  transition: all 0.3s;
}
.player-slot.filled {
  border-color: rgba(76, 175, 80, 0.4);
  background: rgba(76, 175, 80, 0.08);
}
.player-slot.host {
  border-color: rgba(255, 193, 7, 0.4);
  background: rgba(255, 193, 7, 0.08);
}
.player-avatar {
  font-size: 36px;
  margin-bottom: 6px;
}
.player-avatar.empty { opacity: 0.3; }
.player-name {
  font-size: 14px;
  font-weight: 500;
}
.player-name.empty { color: #666; }
.player-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 8px;
}
.host-badge {
  background: linear-gradient(135deg, #ffd700, #ff8c00);
  color: #1a1a2e;
  font-weight: bold;
}
.vs-indicator {
  font-size: 18px;
  font-weight: bold;
  color: #666;
}

.waiting-status {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-direction: column;
}
.spinner {
  width: 26px;
  height: 26px;
  border: 3px solid rgba(100, 181, 246, 0.2);
  border-top-color: #64b5f6;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
.waiting-status span { color: #aaa; font-size: 13px; }
.simulate-hint {
  font-size: 11px;
  color: #666;
  cursor: pointer;
  text-decoration: underline;
  margin-top: 4px;
}
.simulate-hint:hover { color: #888; }

.terrain-select { width: 100%; }
.terrain-select h3 {
  font-size: 14px;
  color: #aaa;
  text-align: center;
  margin: 0 0 12px;
  font-weight: 500;
}
.terrain-options {
  display: flex;
  gap: 8px;
  justify-content: center;
  flex-wrap: wrap;
}
.terrain-option {
  padding: 10px 14px;
  border-radius: 10px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 72px;
}
.terrain-option:hover {
  transform: translateY(-2px);
}
.terrain-option.selected {
  border-color: #64b5f6;
  box-shadow: 0 0 12px rgba(100, 181, 246, 0.3);
}
.terrain-icon { font-size: 22px; }
.terrain-name {
  font-size: 11px;
  color: #fff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.lobby-actions {
  margin-top: 5px;
}
.start-btn {
  background: linear-gradient(135deg, #4caf50, #2e7d32);
  padding: 16px 40px;
  font-size: 16px;
  min-width: 220px;
}
.start-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 25px rgba(76, 175, 80, 0.4);
}

.copy-toast {
  position: fixed;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.85);
  color: #fff;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 13px;
  z-index: 200;
  animation: toastIn 0.3s ease-out;
}
@keyframes toastIn {
  from { transform: translate(-50%, 20px); opacity: 0; }
  to { transform: translate(-50%, 0); opacity: 1; }
}

@media (max-width: 600px) {
  .lobby-header h1 { font-size: 28px; }
  .setup-card { padding: 20px; }
  .player-slot { min-width: 100px; padding: 14px 10px; }
  .code-digit { width: 34px; height: 44px; font-size: 20px; }
}
</style>
