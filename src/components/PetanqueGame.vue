<template>
  <div class="game-container" :class="`terrain-${terrainType}`">
    <div class="game-header">
      <div class="back-btn" @click="$emit('backToMenu')">
        ← 返回
      </div>
      <div class="score-board">
        <div class="team team-red">
          <div class="team-info">
            <div class="team-name">{{ teamNames.red }}</div>
            <div v-if="gameModeConfig.playersPerTeam > 1" class="team-players">
              <span v-for="p in players.red" :key="p.id" class="player-tag">{{ p.name }}</span>
            </div>
          </div>
          <div class="team-score">{{ scores.red }}</div>
          <div class="team-balls">
            <span v-for="i in remainingBalls.red" :key="`red-${i}`" class="ball-indicator red"></span>
          </div>
        </div>
        <div class="round-info">
          <div class="round-num">第 {{ round }} 回合 / {{ gameModeConfig.name }}</div>
          <div class="current-turn" :class="`turn-${currentTeam}`">
            {{ currentTeam === 'red' ? teamNames.red : teamNames.blue }} 投掷
          </div>
          <div v-if="isAIThinking" class="ai-thinking">
            <span class="thinking-dots">AI 思考中</span>
          </div>
        </div>
        <div class="team team-blue">
          <div class="team-info">
            <div class="team-name">{{ teamNames.blue }}</div>
            <div v-if="gameModeConfig.playersPerTeam > 1" class="team-players">
              <span v-for="p in players.blue" :key="p.id" class="player-tag">{{ p.name }}</span>
            </div>
          </div>
          <div class="team-score">{{ scores.blue }}</div>
          <div class="team-balls">
            <span v-for="i in remainingBalls.blue" :key="`blue-${i}`" class="ball-indicator blue"></span>
          </div>
        </div>
      </div>
    </div>

    <div class="game-canvas-wrapper">
      <canvas 
        ref="gameCanvas" 
        class="game-canvas"
        @mousedown="onMouseDown"
        @mousemove="onMouseMove"
        @mouseup="onMouseUp"
        @mouseleave="onMouseUp"
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
      ></canvas>
      
      <div v-if="showAimAssist && !isAnimating && !roundComplete && !gameOver && !isAIThinking" class="aim-assist-panel">
        <div class="assist-title">🎯 策略辅助</div>
        <div class="assist-toggle" @click="showTrajectory = !showTrajectory">
          <span>轨迹预测</span>
          <span class="toggle-switch" :class="{on: showTrajectory}"></span>
        </div>
        <div class="assist-toggle" @click="showOptimalTarget = !showOptimalTarget">
          <span>最佳落点</span>
          <span class="toggle-switch" :class="{on: showOptimalTarget}"></span>
        </div>
        <div class="assist-toggle" @click="showDistanceLines = !showDistanceLines">
          <span>距离显示</span>
          <span class="toggle-switch" :class="{on: showDistanceLines}"></span>
        </div>
      </div>

      <div v-if="showThrowIndicator && !isAnimating" class="throw-indicator" :style="indicatorStyle">
        <div class="power-bar">
          <div class="power-fill" :style="{ height: throwPower + '%' }"></div>
          <div class="power-label">{{ Math.round(throwPower) }}%</div>
        </div>
        <div class="angle-arrow" :style="{ transform: `rotate(${throwAngle}deg)` }">
          <svg width="40" height="60" viewBox="0 0 40 60">
            <path d="M20 0 L40 40 L25 40 L25 60 L15 60 L15 40 L0 40 Z" fill="rgba(255,255,255,0.8)" />
          </svg>
        </div>
        <div class="throw-type-label">{{ throwType === 'roll' ? '🎱 滚球' : '🚀 抛掷' }}</div>
      </div>
    </div>

    <div class="game-controls">
      <div class="control-group">
        <label>场地类型</label>
        <div class="terrain-buttons">
          <button 
            v-for="t in terrainList" 
            :key="t.id"
            class="terrain-btn" 
            :class="{ active: terrainType === t.id }"
            @click="setTerrain(t.id)"
            :disabled="!canChangeTerrain"
          >
            {{ t.icon }} {{ t.name }}
          </button>
        </div>
      </div>

      <div class="control-group">
        <label>投掷方式</label>
        <div class="throw-buttons">
          <button 
            class="throw-btn" 
            :class="{ active: throwType === 'roll' }"
            @click="throwType = 'roll'"
            :disabled="isAnimating || isAIThinking"
          >
            🎱 滚动
          </button>
          <button 
            class="throw-btn" 
            :class="{ active: throwType === 'lob' }"
            @click="throwType = 'lob'"
            :disabled="isAnimating || isAIThinking"
          >
            🚀 抛掷
          </button>
        </div>
      </div>

      <div class="control-group">
        <label>旋转 (仅滚球)</label>
        <div class="spin-slider">
          <span>←左旋</span>
          <input type="range" v-model.number="spinAmount" min="-100" max="100" step="5" :disabled="throwType === 'lob' || isAnimating">
          <span>右旋→</span>
        </div>
      </div>

      <div class="control-group">
        <button 
          class="action-btn reset-btn"
          @click="resetGame"
        >
          🔄 重新开始
        </button>
        <button 
          v-if="roundComplete && !gameOver"
          class="action-btn next-btn"
          @click="nextRound"
        >
          ➡️ 下一回合
        </button>
      </div>
    </div>

    <div v-if="roundComplete || gameOver" class="result-modal">
      <div class="result-content">
        <h2 v-if="gameOver">🏆 游戏结束</h2>
        <h2 v-else>第 {{ round }} 回合结束</h2>
        <div class="winner-info" v-if="roundWinner">
          <p class="winner-text">
            <span :class="`winner-${roundWinner}`">{{ roundWinner === 'red' ? teamNames.red : teamNames.blue }}</span> 获胜！
          </p>
          <p class="points">获得 {{ roundPoints }} 分</p>
        </div>
        <div v-else class="tie-info">
          <p>🤝 平局！双方都不得分</p>
        </div>
        <div class="final-scores">
          <div class="final-score red">{{ teamNames.red }}: {{ scores.red }}</div>
          <div class="final-score blue">{{ teamNames.blue }}: {{ scores.blue }}</div>
        </div>
        <div v-if="gameOver" class="champion-info">
          <div class="champion-icon">👑</div>
          <div class="champion-name">{{ scores.red > scores.blue ? teamNames.red : teamNames.blue }} 获胜！</div>
        </div>
        <div class="result-actions">
          <button v-if="gameOver" class="action-btn reset-btn" @click="resetGame">
            🔄 再来一局
          </button>
          <button v-if="gameOver" class="action-btn menu-btn" @click="$emit('backToMenu')">
            🏠 主菜单
          </button>
          <button v-else class="action-btn next-btn" @click="nextRound">
            ➡️ 下一回合
          </button>
        </div>
      </div>
    </div>

    <div v-if="tournamentMode && tournament" class="tournament-hud">
      <div class="hud-title">🏆 {{ tournamentName }}</div>
      <div class="hud-info">
        <span>比赛: {{ tournament.currentMatchIndex + 1 }}/{{ tournament.matches.length }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { PhysicsEngine, calculateRoundScore } from '../game/physics.js'
import { AIPlayer, AI_STYLES, DIFFICULTY } from '../game/ai.js'
import { TERRAINS, TERRAIN_LIST } from '../config/terrains.js'
import { GAME_MODES, PLAYER_AI_NAMES } from '../game/gameModes.js'

const props = defineProps({
  mode: { type: String, default: 'single' },
  terrain: { type: String, default: 'sand' },
  aiStyle: { type: String, default: 'balanced' },
  difficulty: { type: String, default: 'medium' },
  vsAI: { type: Boolean, default: true },
  playerName: { type: String, default: '玩家' },
  tournament: { type: Object, default: null },
  tournamentName: { type: String, default: '' },
  matchPlayer1: { type: Object, default: null },
  matchPlayer2: { type: Object, default: null }
})

const emit = defineEmits(['backToMenu', 'gameOver', 'matchComplete'])

const gameCanvas = ref(null)
let ctx = null
let animationId = null
let canvasWidth = 0
let canvasHeight = 0
let physicsEngine = null
let particles = []

const terrainType = ref(props.terrain)
const throwType = ref('roll')
const spinAmount = ref(0)
const currentTeam = ref('red')
const round = ref(1)
const scores = ref({ red: 0, blue: 0 })
const ballsThrown = ref({ red: 0, blue: 0 })
const isAnimating = ref(false)
const canChangeTerrain = ref(true)
const roundComplete = ref(false)
const gameOver = ref(false)
const roundWinner = ref(null)
const roundPoints = ref(0)
const isAIThinking = ref(false)

const showAimAssist = ref(true)
const showTrajectory = ref(true)
const showOptimalTarget = ref(false)
const showDistanceLines = ref(true)

const showThrowIndicator = ref(false)
const throwPower = ref(50)
const throwAngle = ref(-90)
const startDragPos = ref({ x: 0, y: 0 })
const currentDragPos = ref({ x: 0, y: 0 })
const predictedTrajectory = ref([])
const predictedLobTrajectory = ref([])
const optimalTargets = ref([])

const balls = ref([])
const targetBall = ref(null)

const throwCircle = { x: 0, y: 0, radius: 50 }

const gameModeConfig = computed(() => GAME_MODES[props.mode] || GAME_MODES.single)
const terrainConfig = computed(() => TERRAINS[terrainType.value] || TERRAINS.sand)
const terrainList = TERRAIN_LIST
const winningScore = computed(() => gameModeConfig.value.winningScore || 13)

const tournamentMode = computed(() => !!props.tournament)

const teamNames = computed(() => {
  if (tournamentMode.value && props.matchPlayer1 && props.matchPlayer2) {
    return { red: props.matchPlayer1.name, blue: props.matchPlayer2.name }
  }
  if (props.vsAI) {
    return { red: props.playerName, blue: getAIName() }
  }
  return { red: '红队', blue: '蓝队' }
})

const players = computed(() => {
  const config = gameModeConfig.value
  const result = { red: [], blue: [] }
  for (let i = 0; i < config.playersPerTeam; i++) {
    result.red.push({ id: `r${i}`, name: i === 0 ? teamNames.value.red : `${teamNames.value.red}${i + 1}` })
    result.blue.push({ id: `b${i}`, name: i === 0 ? teamNames.value.blue : `${teamNames.value.blue}${i + 1}` })
  }
  return result
})

const remainingBalls = computed(() => ({
  red: Math.max(0, gameModeConfig.value.ballsPerTeam - ballsThrown.value.red),
  blue: Math.max(0, gameModeConfig.value.ballsPerTeam - ballsThrown.value.blue)
}))

const playerBalls = computed(() => balls.value.filter(b => b.type !== 'target'))

const indicatorStyle = computed(() => ({
  left: throwCircle.x - 30 + 'px',
  top: throwCircle.y - 110 + 'px'
}))

let aiOpponent = null

function getAIName() {
  const idx = Math.floor(Math.random() * PLAYER_AI_NAMES.length)
  return PLAYER_AI_NAMES[idx].name
}

function initGame() {
  if (props.vsAI || (tournamentMode.value && props.matchPlayer2?.isAI)) {
    const style = tournamentMode.value && props.matchPlayer2?.style 
      ? props.matchPlayer2.style 
      : props.aiStyle
    const diff = tournamentMode.value && props.matchPlayer2?.difficulty
      ? props.matchPlayer2.difficulty
      : props.difficulty
    aiOpponent = new AIPlayer(style, diff, 'blue')
  }
  if (tournamentMode.value && props.matchPlayer1?.isAI && props.matchPlayer2?.isAI) {
    aiOpponent = new AIPlayer(props.matchPlayer2.style, props.matchPlayer2.difficulty, 'blue')
  }
}

function initCanvas() {
  const canvas = gameCanvas.value
  ctx = canvas.getContext('2d')
  
  const wrapper = canvas.parentElement
  canvasWidth = wrapper.clientWidth
  canvasHeight = wrapper.clientHeight
  canvas.width = canvasWidth
  canvas.height = canvasHeight
  
  throwCircle.x = canvasWidth / 2
  throwCircle.y = canvasHeight - 120
  
  if (!physicsEngine) {
    physicsEngine = new PhysicsEngine(terrainConfig.value)
  }
  physicsEngine.setCanvasSize(canvasWidth, canvasHeight)
  physicsEngine.updateTerrain(terrainConfig.value)
  
  placeTargetBall()
  render()
}

function placeTargetBall() {
  const minX = 100
  const maxX = canvasWidth - 100
  const minY = 80
  const maxY = canvasHeight / 2 - 30

  targetBall.value = {
    x: minX + Math.random() * (maxX - minX),
    y: minY + Math.random() * (maxY - minY),
    vx: 0, vy: 0,
    type: 'target',
    team: 'target',
    radius: 10,
    mass: 0.6,
    isLob: false,
    lobProgress: 0,
    currentHeight: 0,
    spin: 0
  }

  balls.value = [targetBall.value]
  ballsThrown.value = { red: 0, blue: 0 }
  particles = []
}

function setTerrain(type) {
  if (terrainType.value !== type && canChangeTerrain.value) {
    terrainType.value = type
    physicsEngine.updateTerrain(terrainConfig.value)
    updatePredictions()
    render()
  }
}

function updatePredictions() {
  if (!targetBall.value) return
  
  if (showOptimalTarget.value) {
    optimalTargets.value = physicsEngine.findOptimalTarget(
      throwCircle.x, throwCircle.y,
      targetBall.value,
      balls.value,
      currentTeam.value
    )
  }
}

function onMouseDown(e) {
  if (isAnimating.value || roundComplete.value || gameOver.value || isAIThinking.value) return
  if (tournamentMode.value && props.matchPlayer1?.isAI) return
  if (props.vsAI && currentTeam.value === 'blue') return
  
  const rect = gameCanvas.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  const dist = Math.sqrt((x - throwCircle.x) ** 2 + (y - throwCircle.y) ** 2)
  
  if (dist <= throwCircle.radius + 30) {
    startDragPos.value = { x, y }
    currentDragPos.value = { x, y }
    showThrowIndicator.value = true
    updateThrowParams(x, y)
  }
}

function onMouseMove(e) {
  if (!showThrowIndicator.value) return
  
  const rect = gameCanvas.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  currentDragPos.value = { x, y }
  updateThrowParams(x, y)
  render()
}

function onMouseUp() {
  if (!showThrowIndicator.value) return
  
  showThrowIndicator.value = false
  predictedTrajectory.value = []
  predictedLobTrajectory.value = []
  
  if (throwPower.value > 5) {
    throwBall()
  }
  render()
}

function onTouchStart(e) {
  e.preventDefault()
  const touch = e.touches[0]
  onMouseDown({ clientX: touch.clientX, clientY: touch.clientY })
}

function onTouchMove(e) {
  e.preventDefault()
  const touch = e.touches[0]
  onMouseMove({ clientX: touch.clientX, clientY: touch.clientY })
}

function onTouchEnd(e) {
  e.preventDefault()
  onMouseUp({})
}

function updateThrowParams(x, y) {
  const dx = x - throwCircle.x
  const dy = y - throwCircle.y
  
  const distance = Math.sqrt(dx * dx + dy * dy)
  const maxDistance = 220
  
  throwPower.value = Math.min(100, (distance / maxDistance) * 100)
  
  let angle = Math.atan2(dy, dx) * 180 / Math.PI
  if (angle < 0) angle += 360
  throwAngle.value = angle
  
  const angleRad = throwAngle.value * Math.PI / 180
  const maxSpeed = 25
  const minSpeed = 3
  const speed = minSpeed + (throwPower.value / 100) * (maxSpeed - minSpeed)
  const vx = Math.cos(angleRad) * speed
  const vy = Math.sin(angleRad) * speed
  
  if (throwType.value === 'roll' && showTrajectory.value) {
    predictedTrajectory.value = physicsEngine.predictTrajectory(
      throwCircle.x, throwCircle.y, vx, vy, balls.value
    )
    predictedLobTrajectory.value = []
  } else if (throwType.value === 'lob' && showTrajectory.value) {
    const totalFrames = 50
    const simVx = vx * 0.55
    const simVy = vy * 0.55
    const endX = Math.max(15, Math.min(canvasWidth - 15, throwCircle.x + simVx * totalFrames))
    const endY = Math.max(15, Math.min(canvasHeight - 15, throwCircle.y + simVy * totalFrames))
    const lobMaxHeight = 50 + throwPower.value * 1.2
    predictedLobTrajectory.value = physicsEngine.predictLobTrajectory(
      throwCircle.x, throwCircle.y, endX, endY, lobMaxHeight, totalFrames
    )
    predictedTrajectory.value = []
  }
}

function throwBall() {
  const angleRad = throwAngle.value * Math.PI / 180
  const maxSpeed = 25
  const minSpeed = 3
  const speed = minSpeed + (throwPower.value / 100) * (maxSpeed - minSpeed)

  const vx = Math.cos(angleRad) * speed
  const vy = Math.sin(angleRad) * speed

  const isLob = throwType.value === 'lob'

  let newBall
  if (isLob) {
    const totalFrames = 50
    const simVx = vx * 0.55
    const simVy = vy * 0.55
    const endX = Math.max(15, Math.min(canvasWidth - 15, throwCircle.x + simVx * totalFrames))
    const endY = Math.max(15, Math.min(canvasHeight - 15, throwCircle.y + simVy * totalFrames))
    const lobMaxHeight = 50 + throwPower.value * 1.2

    newBall = {
      x: throwCircle.x, y: throwCircle.y,
      startX: throwCircle.x, startY: throwCircle.y,
      endX, endY,
      vx: 0, vy: 0,
      landingVx: simVx, landingVy: simVy,
      type: currentTeam.value,
      team: currentTeam.value,
      radius: 15,
      mass: 1,
      isLob: true,
      lobProgress: 0,
      lobMaxHeight,
      lobTotalFrames: totalFrames,
      lobBounceFactor: terrainConfig.value.lobBounceFactor || 0.5,
      currentHeight: 0,
      spin: 0,
      wobble: 0
    }
  } else {
    newBall = {
      x: throwCircle.x, y: throwCircle.y,
      vx, vy,
      type: currentTeam.value,
      team: currentTeam.value,
      radius: 15,
      mass: 1,
      isLob: false,
      lobProgress: 0,
      currentHeight: 0,
      spin: spinAmount.value * 0.08,
      wobble: 0
    }
  }

  balls.value.push(newBall)
  ballsThrown.value[currentTeam.value]++
  canChangeTerrain.value = false

  startAnimation()
}

function aiThrow() {
  if (!aiOpponent) return
  
  isAIThinking.value = true
  aiOpponent.setBallsLeft(remainingBalls.value.blue)
  
  const thinkTime = aiOpponent.getThinkingTime()
  
  setTimeout(() => {
    const decision = aiOpponent.decideThrow(
      balls.value,
      targetBall.value,
      throwCircle,
      terrainConfig.value
    )
    
    throwType.value = decision.type
    throwPower.value = decision.power * 100
    throwAngle.value = decision.angle * 180 / Math.PI
    spinAmount.value = 0
    
    isAIThinking.value = false
    
    setTimeout(() => {
      throwBall()
    }, 200)
  }, thinkTime)
}

function startAnimation() {
  isAnimating.value = true
  animate()
}

function animate() {
  const anyMoving = physicsEngine.stepSimulation(balls.value)
  
  if (physicsEngine.collisionChain) {
    for (const evt of physicsEngine.collisionChain) {
      if (evt.particles) {
        for (const p of evt.particles) {
          particles.push({ ...p, color: getParticleColor(evt) })
        }
      }
    }
  }
  
  updateParticles()
  render()

  if (!anyMoving) {
    isAnimating.value = false
    setTimeout(() => {
      if (!checkRoundComplete()) {
        switchTurn()
      }
    }, 300)
  } else {
    animationId = requestAnimationFrame(animate)
  }
}

function getParticleColor(evt) {
  if (evt.ball1Type === 'target' || evt.ball2Type === 'target') {
    return '#ffffff'
  }
  if (evt.ball1Type === 'red' || evt.ball2Type === 'red') {
    return '#e53935'
  }
  return '#1e88e5'
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.x += p.vx
    p.y += p.vy
    p.vy += 0.05
    p.vx *= 0.98
    p.vy *= 0.98
    p.life -= p.decay
    if (p.life <= 0) {
      particles.splice(i, 1)
    }
  }
}

function switchTurn() {
  if (roundComplete.value || gameOver.value) return
  
  if (ballsThrown.value.red >= gameModeConfig.value.ballsPerTeam &&
      ballsThrown.value.blue >= gameModeConfig.value.ballsPerTeam) {
    return
  }
  
  const redHasBalls = ballsThrown.value.red < gameModeConfig.value.ballsPerTeam
  const blueHasBalls = ballsThrown.value.blue < gameModeConfig.value.ballsPerTeam
  
  if (currentTeam.value === 'red' && blueHasBalls) {
    currentTeam.value = 'blue'
  } else if (currentTeam.value === 'blue' && redHasBalls) {
    currentTeam.value = 'red'
  } else if (!redHasBalls) {
    currentTeam.value = 'blue'
  } else if (!blueHasBalls) {
    currentTeam.value = 'red'
  }
  
  updatePredictions()
  render()
  
  setTimeout(() => {
    checkShouldAIPlay()
  }, 300)
}

function checkShouldAIPlay() {
  if (roundComplete.value || gameOver.value) return
  
  if (tournamentMode.value) {
    if (currentTeam.value === 'red' && props.matchPlayer1?.isAI) {
      playAIMatch('red')
    } else if (currentTeam.value === 'blue' && props.matchPlayer2?.isAI) {
      playAIMatch('blue')
    }
    return
  }
  
  if (props.vsAI && currentTeam.value === 'blue') {
    aiThrow()
  }
}

function playAIMatch(team) {
  isAIThinking.value = true
  const style = team === 'red' ? props.matchPlayer1.style : props.matchPlayer2.style
  const diff = team === 'red' ? props.matchPlayer1.difficulty : props.matchPlayer2.difficulty
  const ai = new AIPlayer(style, diff, team)
  ai.setBallsLeft(remainingBalls.value[team])
  
  const thinkTime = ai.getThinkingTime()
  
  setTimeout(() => {
    const decision = ai.decideThrow(
      balls.value,
      targetBall.value,
      throwCircle,
      terrainConfig.value
    )
    
    throwType.value = decision.type
    throwPower.value = decision.power * 100
    throwAngle.value = decision.angle * 180 / Math.PI
    spinAmount.value = 0
    
    isAIThinking.value = false
    
    setTimeout(() => {
      throwBall()
    }, 200)
  }, thinkTime)
}

function checkRoundComplete() {
  if (ballsThrown.value.red >= gameModeConfig.value.ballsPerTeam &&
      ballsThrown.value.blue >= gameModeConfig.value.ballsPerTeam) {
    roundComplete.value = true
    calculateScores()
    return true
  }
  return false
}

function calculateScores() {
  const result = calculateRoundScore(balls.value, targetBall.value)
  
  roundWinner.value = result.winner
  roundPoints.value = result.points
  
  if (result.winner) {
    scores.value[result.winner] += result.points
    
    if (scores.value[result.winner] >= winningScore.value) {
      gameOver.value = true
    }
  }
}

function nextRound() {
  round.value++
  roundComplete.value = false
  gameOver.value = false
  roundWinner.value = null
  roundPoints.value = null
  canChangeTerrain.value = true
  currentTeam.value = round.value % 2 === 1 ? 'red' : 'blue'
  
  placeTargetBall()
  updatePredictions()
  render()
  
  setTimeout(() => {
    checkShouldAIPlay()
  }, 500)
}

function resetGame() {
  round.value = 1
  scores.value = { red: 0, blue: 0 }
  roundComplete.value = false
  gameOver.value = false
  roundWinner.value = null
  roundPoints.value = null
  currentTeam.value = 'red'
  canChangeTerrain.value = true
  terrainType.value = props.terrain
  throwType.value = 'roll'
  spinAmount.value = 0
  particles = []
  
  physicsEngine.updateTerrain(terrainConfig.value)
  placeTargetBall()
  updatePredictions()
  render()
  
  setTimeout(() => {
    checkShouldAIPlay()
  }, 500)
}

function render() {
  if (!ctx) return

  drawTerrain()
  drawThrowCircle()
  
  if (showOptimalTarget.value && optimalTargets.value.length > 0 && !isAnimating.value) {
    drawOptimalTargets()
  }
  
  if (showTrajectory.value) {
    drawPredictedTrajectory()
  }
  
  if (showDistanceLines.value && !isAnimating.value && !roundComplete.value && targetBall.value) {
    drawDistanceLines()
  }
  
  drawParticles()
  
  for (const ball of balls.value) {
    drawBall(ball)
  }
}

function drawTerrain() {
  const config = terrainConfig.value
  
  const grad = ctx.createLinearGradient(0, 0, 0, canvasHeight)
  grad.addColorStop(0, config.bgGradient[0])
  grad.addColorStop(0.25, config.bgGradient[1])
  grad.addColorStop(1, config.groundColor)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvasWidth, canvasHeight)
  
  ctx.fillStyle = config.groundColor
  ctx.fillRect(0, canvasHeight * 0.25, canvasWidth, canvasHeight * 0.75)
  
  drawTerrainPattern(config)
  
  if (config.borderType === 'grass') {
    ctx.fillStyle = '#4a7c23'
    ctx.fillRect(0, canvasHeight * 0.23, canvasWidth, 8)
  } else if (config.borderType === 'cobblestone') {
    ctx.fillStyle = '#888'
    ctx.fillRect(0, canvasHeight * 0.23, canvasWidth, 8)
  } else if (config.borderType === 'water') {
    const waterGrad = ctx.createLinearGradient(0, canvasHeight * 0.23, 0, canvasHeight * 0.25)
    waterGrad.addColorStop(0, '#4fc3f7')
    waterGrad.addColorStop(1, '#0288d1')
    ctx.fillStyle = waterGrad
    ctx.fillRect(0, canvasHeight * 0.23, canvasWidth, 8)
  }
  
  if (config.hasSlope) {
    ctx.save()
    ctx.globalAlpha = 0.1
    const slopeGrad = ctx.createLinearGradient(0, canvasHeight * 0.3, canvasWidth, canvasHeight * 0.8)
    slopeGrad.addColorStop(0, '#000')
    slopeGrad.addColorStop(1, '#fff')
    ctx.fillStyle = slopeGrad
    ctx.fillRect(0, canvasHeight * 0.25, canvasWidth, canvasHeight * 0.75)
    ctx.restore()
  }
}

function drawTerrainPattern(config) {
  ctx.save()
  
  if (config.pattern === 'sand') {
    for (let i = 0; i < 800; i++) {
      const x = Math.random() * canvasWidth
      const y = canvasHeight * 0.25 + Math.random() * canvasHeight * 0.75
      ctx.fillStyle = Math.random() > 0.5 ? config.groundColor2 : config.groundAccent
      ctx.fillRect(x, y, 2, 2)
    }
  } else if (config.pattern === 'tiles') {
    ctx.strokeStyle = config.groundColor2
    ctx.lineWidth = 1
    const tileSize = 50
    for (let i = 0; i < canvasWidth; i += tileSize) {
      ctx.beginPath()
      ctx.moveTo(i, canvasHeight * 0.25)
      ctx.lineTo(i, canvasHeight)
      ctx.stroke()
    }
    for (let j = canvasHeight * 0.25; j < canvasHeight; j += tileSize) {
      ctx.beginPath()
      ctx.moveTo(0, j)
      ctx.lineTo(canvasWidth, j)
      ctx.stroke()
    }
  } else if (config.pattern === 'gravel') {
    for (let i = 0; i < 600; i++) {
      const x = Math.random() * canvasWidth
      const y = canvasHeight * 0.25 + Math.random() * canvasHeight * 0.75
      const size = 1 + Math.random() * 3
      ctx.fillStyle = Math.random() > 0.5 ? config.groundColor2 : config.groundAccent
      ctx.beginPath()
      ctx.arc(x, y, size, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (config.pattern === 'stone') {
    ctx.strokeStyle = config.groundColor2
    ctx.lineWidth = 1.5
    for (let i = 0; i < canvasWidth; i += 60) {
      for (let j = canvasHeight * 0.25; j < canvasHeight; j += 40) {
        const offset = (Math.floor((j - canvasHeight * 0.25) / 40) % 2) * 30
        ctx.strokeRect(i + offset, j, 58, 38)
      }
    }
  }
  
  ctx.restore()
}

function drawThrowCircle() {
  ctx.save()
  
  ctx.beginPath()
  ctx.arc(throwCircle.x, throwCircle.y, throwCircle.radius + 10, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
  ctx.fill()
  
  ctx.beginPath()
  ctx.arc(throwCircle.x, throwCircle.y, throwCircle.radius, 0, Math.PI * 2)
  const circleGrad = ctx.createRadialGradient(
    throwCircle.x - 10, throwCircle.y - 10, 5,
    throwCircle.x, throwCircle.y, throwCircle.radius
  )
  circleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.2)')
  circleGrad.addColorStop(1, 'rgba(0, 0, 0, 0.3)')
  ctx.fillStyle = circleGrad
  ctx.fill()
  
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(throwCircle.x, throwCircle.y, throwCircle.radius, 0, Math.PI * 2)
  ctx.strokeStyle = currentTeam.value === 'red' ? '#e53935' : '#1e88e5'
  ctx.lineWidth = 4
  ctx.stroke()
  
  ctx.setLineDash([8, 6])
  ctx.beginPath()
  ctx.arc(throwCircle.x, throwCircle.y, throwCircle.radius - 8, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.setLineDash([])
  
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
  ctx.font = 'bold 12px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('投掷圈', throwCircle.x, throwCircle.y + throwCircle.radius + 22)
  
  ctx.restore()
}

function drawPredictedTrajectory() {
  if (predictedTrajectory.value.length > 0) {
    ctx.save()
    for (let i = 0; i < predictedTrajectory.value.length; i++) {
      const p = predictedTrajectory.value[i]
      const alpha = 0.1 + (i / predictedTrajectory.value.length) * 0.4
      const size = p.collision ? 6 : 2 + (1 - i / predictedTrajectory.value.length) * 2
      
      ctx.beginPath()
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2)
      ctx.fillStyle = p.collision 
        ? `rgba(255, 87, 34, ${alpha + 0.3})`
        : currentTeam.value === 'red' 
          ? `rgba(229, 57, 53, ${alpha})`
          : `rgba(30, 136, 229, ${alpha})`
      ctx.fill()
    }
    
    if (predictedTrajectory.value.length > 0) {
      const last = predictedTrajectory.value[predictedTrajectory.value.length - 1]
      if (!last.collision) {
        ctx.beginPath()
        ctx.arc(last.x, last.y, 15, 0, Math.PI * 2)
        ctx.strokeStyle = currentTeam.value === 'red' 
          ? 'rgba(229, 57, 53, 0.6)'
          : 'rgba(30, 136, 229, 0.6)'
        ctx.lineWidth = 2
        ctx.setLineDash([4, 4])
        ctx.stroke()
        ctx.setLineDash([])
      }
    }
    ctx.restore()
  }
  
  if (predictedLobTrajectory.value.length > 0) {
    ctx.save()
    for (let i = 1; i < predictedLobTrajectory.value.length; i++) {
      const p0 = predictedLobTrajectory.value[i - 1]
      const p1 = predictedLobTrajectory.value[i]
      const alpha = 0.1 + p1.t * 0.5
      ctx.beginPath()
      ctx.moveTo(p0.x, p0.y - p0.h)
      ctx.lineTo(p1.x, p1.y - p1.h)
      ctx.strokeStyle = currentTeam.value === 'red'
        ? `rgba(229, 57, 53, ${alpha})`
        : `rgba(30, 136, 229, ${alpha})`
      ctx.lineWidth = 2 + p1.t * 2
      ctx.stroke()
    }
    
    const last = predictedLobTrajectory.value[predictedLobTrajectory.value.length - 1]
    ctx.beginPath()
    ctx.arc(last.x, last.y, 15, 0, Math.PI * 2)
    ctx.strokeStyle = currentTeam.value === 'red' 
      ? 'rgba(229, 57, 53, 0.6)'
      : 'rgba(30, 136, 229, 0.6)'
    ctx.lineWidth = 2
    ctx.setLineDash([4, 4])
    ctx.stroke()
    ctx.setLineDash([])
    
    ctx.beginPath()
    ctx.ellipse(last.x, last.y, 15, 5, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
    ctx.fill()
    ctx.restore()
  }
}

function drawOptimalTargets() {
  if (!targetBall.value) return
  ctx.save()
  
  for (let i = 0; i < optimalTargets.value.length; i++) {
    const t = optimalTargets.value[i]
    const alpha = 0.3 + (1 - i / optimalTargets.value.length) * 0.4
    const size = 10 - i
    
    ctx.beginPath()
    ctx.arc(t.x, t.y, Math.max(3, size), 0, Math.PI * 2)
    ctx.fillStyle = `rgba(76, 175, 80, ${alpha})`
    ctx.fill()
    ctx.strokeStyle = `rgba(76, 175, 80, 0.8)`
    ctx.lineWidth = 1
    ctx.stroke()
    
    if (i === 0) {
      ctx.beginPath()
      ctx.arc(t.x, t.y, 20, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(76, 175, 80, 0.5)'
      ctx.lineWidth = 2
      ctx.setLineDash([3, 3])
      ctx.stroke()
      ctx.setLineDash([])
      
      ctx.fillStyle = 'rgba(76, 175, 80, 0.9)'
      ctx.font = 'bold 11px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(`最佳 ${t.distance.toFixed(0)}px`, t.x, t.y - 25)
    }
  }
  
  ctx.restore()
}

function drawDistanceLines() {
  ctx.save()
  
  for (const ball of playerBalls.value) {
    ctx.beginPath()
    ctx.setLineDash([4, 4])
    ctx.moveTo(ball.x, ball.y)
    ctx.lineTo(targetBall.value.x, targetBall.value.y)
    ctx.strokeStyle = ball.type === 'red' 
      ? 'rgba(229, 57, 53, 0.35)'
      : 'rgba(30, 136, 229, 0.35)'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.setLineDash([])
    
    const midX = (ball.x + targetBall.value.x) / 2
    const midY = (ball.y + targetBall.value.y) / 2
    const dist = Math.sqrt(
      (ball.x - targetBall.value.x) ** 2 +
      (ball.y - targetBall.value.y) ** 2
    )
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
    ctx.fillRect(midX - 20, midY - 9, 40, 18)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 11px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(dist.toFixed(0), midX, midY)
  }
  
  ctx.restore()
}

function drawParticles() {
  for (const p of particles) {
    ctx.save()
    ctx.globalAlpha = Math.max(0, p.life)
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    ctx.fillStyle = p.color || '#fff'
    ctx.fill()
    ctx.restore()
  }
}

function drawBall(ball) {
  const h = ball.currentHeight || 0

  if (ball.isLob && ball.lobProgress < 1) {
    drawLobTrajectory(ball)
  }

  ctx.save()
  ctx.beginPath()
  const shadowY = ball.y + Math.abs(h) * 0.2
  const shadowRadius = ball.radius * (1 + h * 0.005)
  ctx.ellipse(ball.x, shadowY, shadowRadius, shadowRadius * 0.4, 0, 0, Math.PI * 2)
  ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0.08, 0.35 - h * 0.005)})`
  ctx.fill()
  ctx.restore()

  const visualRadius = ball.radius * (1 + h * 0.008)
  const drawX = ball.x
  const drawY = ball.y - h

  const gradient = ctx.createRadialGradient(
    drawX - visualRadius * 0.3, drawY - visualRadius * 0.3, 0,
    drawX, drawY, visualRadius
  )

  if (ball.type === 'target') {
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(0.6, '#f5f5f5')
    gradient.addColorStop(1, '#b0b0b0')
  } else if (ball.type === 'red') {
    gradient.addColorStop(0, '#ff8a80')
    gradient.addColorStop(0.5, '#e53935')
    gradient.addColorStop(1, '#8b0000')
  } else {
    gradient.addColorStop(0, '#82b1ff')
    gradient.addColorStop(0.5, '#1e88e5')
    gradient.addColorStop(1, '#0d47a1')
  }

  ctx.save()
  if (ball.spin && Math.abs(ball.spin) > 0.5) {
    ctx.translate(drawX, drawY)
    ctx.rotate(ball.spin * 0.1)
    ctx.translate(-drawX, -drawY)
  }
  
  ctx.beginPath()
  ctx.arc(drawX, drawY, visualRadius, 0, Math.PI * 2)
  ctx.fillStyle = gradient
  ctx.fill()
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + h * 0.003})`
  ctx.lineWidth = 1.5
  ctx.stroke()

  if (ball.type !== 'target') {
    ctx.beginPath()
    ctx.arc(drawX - visualRadius * 0.35, drawY - visualRadius * 0.35, visualRadius * 0.25, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
    ctx.fill()
    
    if (ball.type === 'red') {
      ctx.fillStyle = 'rgba(255, 215, 0, 0.6)'
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2
        ctx.beginPath()
        ctx.arc(
          drawX + Math.cos(angle) * visualRadius * 0.5,
          drawY + Math.sin(angle) * visualRadius * 0.5,
          visualRadius * 0.12, 0, Math.PI * 2
        )
        ctx.fill()
      }
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 + Math.PI / 6
        ctx.beginPath()
        ctx.arc(
          drawX + Math.cos(angle) * visualRadius * 0.5,
          drawY + Math.sin(angle) * visualRadius * 0.5,
          visualRadius * 0.12, 0, Math.PI * 2
        )
        ctx.fill()
      }
    }
  } else {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(drawX, drawY, visualRadius * 0.5, 0, Math.PI * 2)
    ctx.stroke()
  }
  
  ctx.restore()
}

function drawLobTrajectory(ball) {
  const t = ball.lobProgress
  const steps = 25
  const samples = []

  for (let i = 0; i <= steps; i++) {
    const s = i / steps
    if (s > t) break
    const x = ball.startX + (ball.endX - ball.startX) * s
    const y = ball.startY + (ball.endY - ball.startY) * s
    const h = 4 * (ball.lobMaxHeight || 60) * s * (1 - s)
    samples.push({ x, y, h, s })
  }

  if (samples.length < 2) return

  ctx.save()
  for (let i = 1; i < samples.length; i++) {
    const p0 = samples[i - 1]
    const p1 = samples[i]
    const alpha = 0.08 + p1.s * 0.35
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y - p0.h)
    ctx.lineTo(p1.x, p1.y - p1.h)
    ctx.strokeStyle = ball.type === 'red'
      ? `rgba(229, 57, 53, ${alpha})`
      : ball.type === 'blue'
        ? `rgba(30, 136, 229, ${alpha})`
        : `rgba(200, 200, 200, ${alpha})`
    ctx.lineWidth = 2 + p1.s * 2
    ctx.stroke()
  }
  ctx.restore()
}

watch(terrainType, () => {
  if (physicsEngine) {
    physicsEngine.updateTerrain(terrainConfig.value)
  }
})

onMounted(() => {
  initGame()
  initCanvas()
  window.addEventListener('resize', initCanvas)
  
  setTimeout(() => {
    if (tournamentMode.value && props.matchPlayer1?.isAI) {
      checkShouldAIPlay()
    }
  }, 500)
})

onUnmounted(() => {
  window.removeEventListener('resize', initCanvas)
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
})
</script>

<style scoped>
.game-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
}

.game-container.terrain-sand {
  background: linear-gradient(180deg, #87CEEB 0%, #d4a574 25%);
}
.game-container.terrain-hard {
  background: linear-gradient(180deg, #78909C 0%, #7a7a7a 25%);
}
.game-container.terrain-countryside {
  background: linear-gradient(180deg, #90BE6D 0%, #a89070 25%);
}
.game-container.terrain-plaza {
  background: linear-gradient(180deg, #B0C4DE 0%, #b8b0a0 25%);
}
.game-container.terrain-beach {
  background: linear-gradient(180deg, #87CEEB 0%, #f5deb3 25%);
}

.back-btn {
  position: absolute;
  top: 10px;
  left: 15px;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 14px;
  z-index: 20;
  transition: all 0.2s;
}
.back-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.game-header {
  padding: 10px 15px 12px;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(10px);
  z-index: 10;
  position: relative;
}

.score-board {
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 900px;
  margin: 0 auto;
  gap: 10px;
}

.team {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 16px;
  border-radius: 10px;
  min-width: 110px;
  flex: 1;
  max-width: 200px;
}
.team-red {
  background: rgba(229, 57, 53, 0.25);
  border: 2px solid #e53935;
}
.team-blue {
  background: rgba(30, 136, 229, 0.25);
  border: 2px solid #1e88e5;
}

.team-info {
  text-align: center;
}
.team-name {
  font-size: 14px;
  font-weight: bold;
  color: #fff;
  margin-bottom: 2px;
}
.team-players {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 3px;
  margin-top: 2px;
}
.player-tag {
  font-size: 10px;
  background: rgba(255, 255, 255, 0.15);
  padding: 1px 6px;
  border-radius: 8px;
  color: #ddd;
}

.team-score {
  font-size: 28px;
  font-weight: bold;
  color: #fff;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.team-balls {
  display: flex;
  gap: 4px;
  margin-top: 6px;
  justify-content: center;
}
.ball-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.ball-indicator.red {
  background: radial-gradient(circle at 30% 30%, #ff6b6b, #b71c1c);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}
.ball-indicator.blue {
  background: radial-gradient(circle at 30% 30%, #64b5f6, #0d47a1);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

.round-info {
  text-align: center;
  color: #fff;
  flex: 1;
}
.round-num {
  font-size: 13px;
  margin-bottom: 4px;
  color: #aaa;
}
.current-turn {
  font-size: 14px;
  font-weight: bold;
  padding: 6px 14px;
  border-radius: 16px;
  display: inline-block;
  animation: pulse 1.5s infinite;
}
.current-turn.turn-red { background: #e53935; }
.current-turn.turn-blue { background: #1e88e5; }

.ai-thinking {
  margin-top: 6px;
  font-size: 12px;
  color: #ffd700;
}
.thinking-dots {
  display: inline-block;
  animation: blink 1s infinite;
}
@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.85; transform: scale(1.02); }
}

.game-canvas-wrapper {
  flex: 1;
  position: relative;
  overflow: hidden;
}
.game-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: crosshair;
  touch-action: none;
}

.aim-assist-panel {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  padding: 10px 12px;
  border-radius: 10px;
  color: #fff;
  font-size: 12px;
  z-index: 5;
  min-width: 120px;
}
.assist-title {
  font-weight: bold;
  margin-bottom: 8px;
  font-size: 13px;
  color: #ffd700;
}
.assist-toggle {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  cursor: pointer;
  user-select: none;
}
.toggle-switch {
  width: 30px;
  height: 16px;
  background: #555;
  border-radius: 8px;
  position: relative;
  transition: background 0.2s;
}
.toggle-switch::after {
  content: '';
  position: absolute;
  width: 12px;
  height: 12px;
  background: #fff;
  border-radius: 50%;
  top: 2px;
  left: 2px;
  transition: transform 0.2s;
}
.toggle-switch.on {
  background: #4caf50;
}
.toggle-switch.on::after {
  transform: translateX(14px);
}

.throw-indicator {
  position: absolute;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  z-index: 6;
}
.power-bar {
  width: 24px;
  height: 70px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 12px;
  overflow: hidden;
  border: 2px solid rgba(255, 255, 255, 0.8);
  position: relative;
}
.power-fill {
  width: 100%;
  background: linear-gradient(180deg, #4caf50 0%, #ffeb3b 50%, #f44336 100%);
  transition: height 0.03s;
  position: absolute;
  bottom: 0;
}
.power-label {
  position: absolute;
  top: -2px;
  width: 100%;
  text-align: center;
  color: #fff;
  font-size: 9px;
  font-weight: bold;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
}
.angle-arrow {
  transition: transform 0.03s;
}
.throw-type-label {
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  white-space: nowrap;
}

.game-controls {
  padding: 10px 15px;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(10px);
  display: flex;
  justify-content: center;
  gap: 20px;
  flex-wrap: wrap;
  z-index: 10;
  align-items: flex-end;
}
.control-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.control-group label {
  color: #aaa;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.terrain-buttons, .throw-buttons {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
}
.terrain-btn, .throw-btn {
  padding: 7px 12px;
  border: 2px solid #444;
  background: #222;
  color: #fff;
  border-radius: 7px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
}
.terrain-btn:hover:not(:disabled), .throw-btn:hover:not(:disabled) {
  background: #333;
  border-color: #666;
  transform: translateY(-1px);
}
.terrain-btn.active, .throw-btn.active {
  background: #1e88e5;
  border-color: #1e88e5;
}
.terrain-btn:disabled, .throw-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.spin-slider {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #ccc;
  font-size: 11px;
}
.spin-slider input[type="range"] {
  width: 100px;
  accent-color: #1e88e5;
}

.action-btn {
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: bold;
  transition: all 0.2s;
  color: #fff;
}
.reset-btn { background: linear-gradient(135deg, #666, #444); }
.reset-btn:hover { background: linear-gradient(135deg, #777, #555); transform: translateY(-2px); }
.next-btn { background: linear-gradient(135deg, #4caf50, #2e7d32); }
.next-btn:hover { background: linear-gradient(135deg, #5cbf60, #3e8d42); transform: translateY(-2px); }
.menu-btn { background: linear-gradient(135deg, #ff9800, #f57c00); }
.menu-btn:hover { background: linear-gradient(135deg, #ffa726, #fb8c00); transform: translateY(-2px); }

.result-modal {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.82);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  backdrop-filter: blur(6px);
}
.result-content {
  background: linear-gradient(135deg, #2a2a3e, #1a1a2e);
  padding: 30px;
  border-radius: 18px;
  text-align: center;
  color: #fff;
  max-width: 400px;
  width: 90%;
  border: 2px solid #444;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  animation: modalIn 0.3s ease-out;
}
@keyframes modalIn {
  from { transform: scale(0.9); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}
.result-content h2 {
  font-size: 24px;
  margin-bottom: 16px;
  color: #ffd700;
}
.winner-text { font-size: 20px; margin-bottom: 8px; }
.winner-red { color: #e53935; font-weight: bold; }
.winner-blue { color: #1e88e5; font-weight: bold; }
.points { font-size: 16px; color: #ffd700; margin-bottom: 16px; }
.tie-info p { font-size: 16px; color: #ccc; margin-bottom: 16px; }
.final-scores {
  display: flex;
  justify-content: center;
  gap: 25px;
  margin: 16px 0 20px;
  padding: 14px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 10px;
}
.final-score { font-size: 20px; font-weight: bold; }
.final-score.red { color: #e53935; }
.final-score.blue { color: #1e88e5; }

.champion-info {
  margin: 15px 0;
  padding: 15px;
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.2), rgba(255, 140, 0, 0.2));
  border-radius: 12px;
  border: 2px solid rgba(255, 215, 0, 0.4);
}
.champion-icon {
  font-size: 48px;
  margin-bottom: 5px;
  animation: bounce 1s infinite;
}
@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}
.champion-name {
  font-size: 18px;
  font-weight: bold;
  color: #ffd700;
}

.result-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 10px;
}

.tournament-hud {
  position: absolute;
  top: 60px;
  left: 15px;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  padding: 8px 14px;
  border-radius: 10px;
  color: #fff;
  font-size: 12px;
  z-index: 5;
  border: 1px solid rgba(255, 215, 0, 0.3);
}
.hud-title {
  color: #ffd700;
  font-weight: bold;
  margin-bottom: 3px;
  font-size: 13px;
}
.hud-info {
  color: #ccc;
  font-size: 11px;
}

@media (max-width: 768px) {
  .score-board {
    flex-direction: column;
    gap: 8px;
  }
  .team {
    flex-direction: row;
    gap: 12px;
    min-width: auto;
    max-width: none;
    width: 100%;
    justify-content: space-between;
    padding: 6px 12px;
  }
  .team-info { text-align: left; }
  .team-balls { margin-top: 0; }
  .team-score { font-size: 22px; }
  
  .game-controls {
    gap: 12px;
    padding: 8px 10px;
  }
  .terrain-btn, .throw-btn {
    padding: 6px 10px;
    font-size: 11px;
  }
  .spin-slider input[type="range"] { width: 70px; }
  
  .aim-assist-panel {
    top: 8px;
    right: 8px;
    padding: 8px 10px;
    font-size: 11px;
    min-width: 100px;
  }
  
  .tournament-hud {
    top: 140px;
    left: 8px;
    padding: 6px 10px;
  }
}
</style>