<template>
  <div class="menu-container">
    <div class="menu-bg">
      <div class="floating-balls">
        <div v-for="i in 6" :key="i" class="floating-ball" :style="getBallStyle(i)">
        </div>
      </div>
    </div>

    <div class="menu-content">
      <div class="game-title">
        <div class="title-icon">🎳</div>
        <h1>法式滚球</h1>
        <p class="subtitle">Pétanque</p>
      </div>

      <div class="menu-section" v-if="currentStep === 'main'">
        <button class="menu-btn primary" @click="startQuickGame">
          <span class="btn-icon">⚡</span>
          <span class="btn-text">快速开始</span>
        </button>
        <button class="menu-btn" @click="currentStep = 'mode'">
          <span class="btn-icon">🎮</span>
          <span class="btn-text">选择模式</span>
        </button>
        <button class="menu-btn" @click="currentStep = 'tournament'">
          <span class="btn-icon">🏆</span>
          <span class="btn-text">锦标赛</span>
        </button>
        <button class="menu-btn online" @click="currentStep = 'online'">
          <span class="btn-icon">🌐</span>
          <span class="btn-text">在线对战</span>
        </button>
        <button class="menu-btn" @click="currentStep = 'howto'">
          <span class="btn-icon">📖</span>
          <span class="btn-text">游戏规则</span>
        </button>
      </div>

      <div class="menu-section" v-if="currentStep === 'mode'">
        <h2 class="section-title">选择比赛模式</h2>
        <div class="mode-grid">
          <div 
            v-for="mode in gameModes" 
            :key="mode.id"
            class="mode-card"
            :class="{ selected: selectedMode === mode.id }"
            @click="selectedMode = mode.id"
          >
            <div class="mode-icon">{{ mode.icon }}</div>
            <div class="mode-name">{{ mode.name }}</div>
            <div class="mode-desc">{{ mode.description }}</div>
          </div>
        </div>

        <h2 class="section-title">选择场地</h2>
        <div class="terrain-scroll">
          <div 
            v-for="terrain in terrains" 
            :key="terrain.id"
            class="terrain-item"
            :class="{ selected: selectedTerrain === terrain.id }"
            :style="getTerrainPreview(terrain.id)"
            @click="selectedTerrain = terrain.id"
          >
            <div class="terrain-icon">{{ terrain.icon }}</div>
            <div class="terrain-name">{{ terrain.name }}</div>
          </div>
        </div>

        <h2 class="section-title">AI 对手风格</h2>
        <div class="ai-grid">
          <div 
            v-for="ai in aiStyles" 
            :key="ai.id"
            class="ai-card"
            :class="{ selected: selectedAIStyle === ai.id }"
            @click="selectedAIStyle = ai.id"
          >
            <div class="ai-icon">{{ ai.icon }}</div>
            <div class="ai-name">{{ ai.name }}</div>
            <div class="ai-desc">{{ ai.description }}</div>
          </div>
        </div>

        <h2 class="section-title">难度</h2>
        <div class="difficulty-buttons">
          <button 
            v-for="diff in difficulties" 
            :key="diff.id"
            class="diff-btn"
            :class="{ selected: selectedDifficulty === diff.id }"
            @click="selectedDifficulty = diff.id"
          >
            {{ diff.name }}
          </button>
        </div>

        <div class="menu-actions">
          <button class="menu-btn back" @click="currentStep = 'main'">
            ← 返回
          </button>
          <button class="menu-btn primary" @click="startGame">
            开始游戏 →
          </button>
        </div>
      </div>

      <div class="menu-section" v-if="currentStep === 'tournament'">
        <h2 class="section-title">锦标赛模式</h2>
        <div class="tournament-type-grid">
          <div 
            v-for="tt in tournamentTypes" 
            :key="tt.id"
            class="tt-card"
            :class="{ selected: selectedTournamentType === tt.id }"
            @click="selectedTournamentType = tt.id"
          >
            <div class="tt-icon">{{ tt.icon }}</div>
            <div class="tt-name">{{ tt.name }}</div>
            <div class="tt-desc">{{ tt.description }}</div>
          </div>
        </div>

        <h2 class="section-title">参赛选手</h2>
        <div class="player-setup">
          <div class="player-count">
            <span>参赛人数</span>
            <div class="count-controls">
              <button @click="tournamentPlayers = Math.max(4, tournamentPlayers - 2)">-</button>
              <span class="count-num">{{ tournamentPlayers }}</span>
              <button @click="tournamentPlayers = Math.min(8, tournamentPlayers + 2)">+</button>
            </div>
          </div>
        </div>

        <div class="menu-actions">
          <button class="menu-btn back" @click="currentStep = 'main'">
            ← 返回
          </button>
          <button class="menu-btn primary" @click="startTournament">
            开始锦标赛 🏆
          </button>
        </div>
      </div>

      <div class="menu-section online-section" v-if="currentStep === 'online'">
        <h2 class="section-title">🌐 在线对战</h2>
        <div class="online-desc">
          <p>与全球玩家一起体验法式滚球的乐趣！</p>
        </div>
        <div class="online-input-group">
          <label>你的昵称</label>
          <input v-model="onlinePlayerName" type="text" class="online-name-input" placeholder="输入昵称..." maxlength="12">
        </div>
        <div class="online-buttons">
          <button class="menu-btn host" @click="hostOnlineGame">
            <span class="btn-icon">🏠</span>
            <span class="btn-text">创建房间</span>
          </button>
          <button class="menu-btn join" @click="joinOnlineGame">
            <span class="btn-icon">🚪</span>
            <span class="btn-text">加入房间</span>
          </button>
        </div>
        <div class="online-hint">
          <p>💡 提示：创建房间后会生成房间码，分享给好友即可一起对战</p>
        </div>
        <div class="menu-actions">
          <button class="menu-btn back" @click="currentStep = 'main'">
            ← 返回主菜单
          </button>
        </div>
      </div>

      <div class="menu-section howto-section" v-if="currentStep === 'howto'">
        <h2 class="section-title">🎯 游戏规则</h2>
        <div class="rules-content">
          <div class="rule-item">
            <div class="rule-icon">🎯</div>
            <div class="rule-text">
              <h3>目标</h3>
              <p>将你的金属球投得比对方更靠近白色目标小球（Jack）</p>
            </div>
          </div>
          <div class="rule-item">
            <div class="rule-icon">🎱</div>
            <div class="rule-text">
              <h3>滚球</h3>
              <p>地面滚动，速度快、距离远，适合长距离投球</p>
            </div>
          </div>
          <div class="rule-item">
            <div class="rule-icon">🚀</div>
            <div class="rule-text">
              <h3>抛掷</h3>
              <p>抛物线高抛，落点精准，适合绕过障碍或近距离</p>
            </div>
          </div>
          <div class="rule-item">
            <div class="rule-icon">💥</div>
            <div class="rule-text">
              <h3>撞击</h3>
              <p>可以撞击对方的球，将其撞离目标球</p>
            </div>
          </div>
          <div class="rule-item">
            <div class="rule-icon">🏆</div>
            <div class="rule-text">
              <h3>得分</h3>
              <p>每回合结束，比对方最靠近的球更近的己方球，每颗得1分</p>
            </div>
          </div>
          <div class="rule-item">
            <div class="rule-icon">🎮</div>
            <div class="rule-text">
              <h3>操作</h3>
              <p>从投掷圈拖拽鼠标调整方向和力度，松开发射</p>
            </div>
          </div>
        </div>
        <div class="menu-actions">
          <button class="menu-btn back" @click="currentStep = 'main'">
            ← 返回主菜单
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { GAME_MODES } from '../game/gameModes.js'
import { AI_STYLES } from '../game/ai.js'
import { TERRAIN_LIST } from '../config/terrains.js'
import { TOURNAMENT_TYPES } from '../game/tournament.js'

const emit = defineEmits(['startGame', 'startTournament', 'startOnline'])

const currentStep = ref('main')
const selectedMode = ref('single')
const selectedTerrain = ref('sand')
const selectedAIStyle = ref('balanced')
const selectedDifficulty = ref('medium')
const selectedTournamentType = ref('knockout')
const tournamentPlayers = ref(4)
const onlinePlayerName = ref('玩家')

const gameModes = Object.values(GAME_MODES)
const terrains = TERRAIN_LIST
const aiStyles = Object.values(AI_STYLES)
const difficulties = [
  { id: 'easy', name: '简单' },
  { id: 'medium', name: '中等' },
  { id: 'hard', name: '困难' }
]
const tournamentTypes = Object.values(TOURNAMENT_TYPES)

function getBallStyle(i) {
  const colors = ['#e53935', '#1e88e5', '#ffd700', '#4caf50', '#ff9800', '#9c27b0']
  return {
    left: `${10 + i * 15}%`,
    top: `${20 + (i % 3) * 20}%`,
    background: `radial-gradient(circle at 30% 30%, ${colors[i]}, #333)`,
    animationDelay: `${i * 0.5}s`
  }
}

function getTerrainPreview(id) {
  const terrain = {
    sand: { bg: 'linear-gradient(135deg, #d4a574, #c4956a)' },
    hard: { bg: 'linear-gradient(135deg, #7a7a7a, #6a6a6a)' },
    countryside: { bg: 'linear-gradient(135deg, #90BE6D, #a89070)' },
    plaza: { bg: 'linear-gradient(135deg, #B0C4DE, #b8b0a0)' },
    beach: { bg: 'linear-gradient(135deg, #87CEEB, #f5deb3)' }
  }
  return { background: terrain[id]?.bg || '#999' }
}

function startQuickGame() {
  emit('startGame', {
    mode: 'single',
    terrain: 'sand',
    aiStyle: 'balanced',
    difficulty: 'medium'
  })
}

function startGame() {
  emit('startGame', {
    mode: selectedMode.value,
    terrain: selectedTerrain.value,
    aiStyle: selectedAIStyle.value,
    difficulty: selectedDifficulty.value
  })
}

function startTournament() {
  emit('startTournament', {
    type: selectedTournamentType.value,
    players: tournamentPlayers.value,
    terrain: selectedTerrain.value
  })
}

function hostOnlineGame() {
  emit('startOnline', {
    mode: 'host',
    playerName: onlinePlayerName.value || '玩家'
  })
}

function joinOnlineGame() {
  emit('startOnline', {
    mode: 'join',
    playerName: onlinePlayerName.value || '玩家'
  })
}
</script>

<style scoped>
.menu-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
}

.menu-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.floating-balls {
  position: absolute;
  inset: 0;
}

.floating-ball {
  position: absolute;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  opacity: 0.3;
  animation: float 6s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-30px) rotate(180deg); }
}

.menu-content {
  position: relative;
  z-index: 10;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overflow-y: auto;
}

.game-title {
  text-align: center;
  margin-bottom: 30px;
}

.title-icon {
  font-size: 64px;
  margin-bottom: 10px;
}

.game-title h1 {
  font-size: 48px;
  color: #ffd700;
  text-shadow: 0 4px 20px rgba(255, 215, 0, 0.5);
  margin: 0;
  font-weight: 900;
}

.subtitle {
  font-size: 18px;
  color: #888;
  margin-top: 5px;
  font-style: italic;
  letter-spacing: 4px;
}

.menu-section {
  width: 100%;
  max-width: 600px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}

.section-title {
  color: #fff;
  font-size: 18px;
  margin: 20px 0 10px;
  text-align: center;
  width: 100%;
}

.menu-btn {
  width: 100%;
  max-width: 320px;
  padding: 16px 24px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border-radius: 12px;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  backdrop-filter: blur(10px);
}

.menu-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.4);
  transform: translateY(-2px);
}

.menu-btn.primary {
  background: linear-gradient(135deg, #ffd700, #ff8c00);
  border-color: #ffd700;
  color: #1a1a2e;
  font-weight: bold;
}

.menu-btn.primary:hover {
  box-shadow: 0 4px 20px rgba(255, 215, 0, 0.4);
}

.menu-btn.back {
  max-width: 200px;
  background: rgba(100, 100, 100, 0.3);
}

.btn-icon {
  font-size: 20px;
}

.btn-text {
  font-weight: 500;
}

.mode-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  width: 100%;
}

.mode-card,
.ai-card,
.tt-card {
  padding: 15px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  text-align: center;
  color: #fff;
}

.mode-card:hover,
.ai-card:hover,
.tt-card:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.mode-card.selected,
.ai-card.selected,
.tt-card.selected {
  border-color: #ffd700;
  background: rgba(255, 215, 0, 0.15);
  box-shadow: 0 0 15px rgba(255, 215, 0, 0.3);
}

.mode-icon,
.ai-icon,
.tt-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.mode-name,
.ai-name,
.tt-name {
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 4px;
}

.mode-desc,
.ai-desc,
.tt-desc {
  font-size: 11px;
  color: #999;
}

.terrain-scroll {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  width: 100%;
  padding-bottom: 5px;
}

.terrain-item {
  min-width: 80px;
  padding: 12px 8px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
  text-align: center;
}

.terrain-item:hover {
  transform: translateY(-2px);
}

.terrain-item.selected {
  border-color: #ffd700;
  box-shadow: 0 0 10px rgba(255, 215, 0, 0.4);
}

.terrain-icon {
  font-size: 24px;
  margin-bottom: 4px;
}

.terrain-name {
  font-size: 12px;
  color: #fff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.ai-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  width: 100%;
}

.tournament-type-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  width: 100%;
}

.difficulty-buttons {
  display: flex;
  gap: 10px;
  width: 100%;
}

.diff-btn {
  flex: 1;
  padding: 12px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 14px;
}

.diff-btn:hover {
  background: rgba(255, 255, 255, 0.15);
}

.diff-btn.selected {
  border-color: #ffd700;
  background: rgba(255, 215, 0, 0.2);
  color: #ffd700;
}

.player-setup {
  width: 100%;
  padding: 15px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.player-count {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #fff;
}

.count-controls {
  display: flex;
  align-items: center;
  gap: 15px;
}

.count-controls button {
  width: 36px;
  height: 36px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border-radius: 8px;
  cursor: pointer;
  font-size: 18px;
  font-weight: bold;
  transition: all 0.2s;
}

.count-controls button:hover {
  background: rgba(255, 215, 0, 0.3);
  border-color: #ffd700;
}

.count-num {
  font-size: 20px;
  font-weight: bold;
  color: #ffd700;
  min-width: 40px;
  text-align: center;
}

.menu-actions {
  display: flex;
  gap: 15px;
  margin-top: 20px;
  justify-content: center;
  width: 100%;
}

.howto-section {
  max-width: 500px;
}

.rules-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.rule-item {
  display: flex;
  gap: 15px;
  padding: 15px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.rule-icon {
  font-size: 32px;
  flex-shrink: 0;
}

.rule-text h3 {
  color: #ffd700;
  margin: 0 0 5px;
  font-size: 16px;
}

.rule-text p {
  color: #ccc;
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
}

.menu-btn.online {
  background: linear-gradient(135deg, #1e88e5, #43a047);
  border-color: #1e88e5;
}

.menu-btn.online:hover {
  box-shadow: 0 4px 20px rgba(30, 136, 229, 0.5);
}

.online-section {
  max-width: 500px;
}

.online-desc {
  color: #ccc;
  font-size: 14px;
  text-align: center;
  margin-bottom: 15px;
}

.online-input-group {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 15px;
}

.online-input-group label {
  color: #fff;
  font-size: 14px;
  font-weight: 500;
}

.online-name-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  border-radius: 10px;
  font-size: 16px;
  outline: none;
  transition: all 0.3s ease;
}

.online-name-input:focus {
  border-color: #1e88e5;
  background: rgba(30, 136, 229, 0.1);
}

.online-name-input::placeholder {
  color: #666;
}

.online-buttons {
  display: flex;
  gap: 12px;
  width: 100%;
}

.online-buttons .menu-btn {
  flex: 1;
  max-width: none;
}

.menu-btn.host {
  background: linear-gradient(135deg, #ff8c00, #ffd700);
  border-color: #ff8c00;
  color: #1a1a2e;
  font-weight: bold;
}

.menu-btn.join {
  background: linear-gradient(135deg, #1e88e5, #64b5f6);
  border-color: #1e88e5;
  color: #fff;
  font-weight: bold;
}

.online-hint {
  width: 100%;
  padding: 12px;
  background: rgba(30, 136, 229, 0.1);
  border-radius: 8px;
  border: 1px solid rgba(30, 136, 229, 0.3);
}

.online-hint p {
  margin: 0;
  color: #64b5f6;
  font-size: 12px;
  line-height: 1.5;
}

@media (max-width: 600px) {
  .online-buttons {
    flex-direction: column;
  }

  .game-title h1 {
    font-size: 32px;
  }
  
  .title-icon {
    font-size: 48px;
  }
  
  .mode-grid,
  .ai-grid,
  .tournament-type-grid {
    grid-template-columns: 1fr;
  }
}
</style>
