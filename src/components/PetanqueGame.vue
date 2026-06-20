<template>
  <div class="game-container" :class="`terrain-${terrainType}`">
    <div class="game-header">
      <div class="score-board">
        <div class="team team-red">
          <div class="team-name">红队</div>
          <div class="team-score">{{ scores.red }}</div>
          <div class="team-balls">
            <span v-for="i in (3 - redBallsThrown)" :key="`red-${i}`" class="ball-indicator red"></span>
          </div>
        </div>
        <div class="round-info">
          <div class="round-num">第 {{ round }} 回合</div>
          <div class="current-turn" :class="`turn-${currentTeam}`">
            {{ currentTeam === 'red' ? '红队' : '蓝队' }} 投掷
          </div>
        </div>
        <div class="team team-blue">
          <div class="team-name">蓝队</div>
          <div class="team-score">{{ scores.blue }}</div>
          <div class="team-balls">
            <span v-for="i in (3 - blueBallsThrown)" :key="`blue-${i}`" class="ball-indicator blue"></span>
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
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
      ></canvas>
      
      <div v-if="showThrowIndicator && !isAnimating" class="throw-indicator" :style="indicatorStyle">
        <div class="power-bar">
          <div class="power-fill" :style="{ height: throwPower + '%' }"></div>
        </div>
        <div class="angle-arrow" :style="{ transform: `rotate(${throwAngle}deg)` }">
          <svg width="40" height="60" viewBox="0 0 40 60">
            <path d="M20 0 L40 40 L25 40 L25 60 L15 60 L15 40 L0 40 Z" fill="rgba(255,255,255,0.8)" />
          </svg>
        </div>
      </div>
    </div>

    <div class="game-controls">
      <div class="control-group">
        <label>场地类型</label>
        <div class="terrain-buttons">
          <button 
            class="terrain-btn" 
            :class="{ active: terrainType === 'sand' }"
            @click="setTerrain('sand')"
            :disabled="!roundStarted"
          >
            沙地
          </button>
          <button 
            class="terrain-btn" 
            :class="{ active: terrainType === 'hard' }"
            @click="setTerrain('hard')"
            :disabled="!roundStarted"
          >
            硬地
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
            :disabled="isAnimating"
          >
            🎱 滚动
          </button>
          <button 
            class="throw-btn" 
            :class="{ active: throwType === 'lob' }"
            @click="throwType = 'lob'"
            :disabled="isAnimating"
          >
            🚀 抛掷
          </button>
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
            <span :class="`winner-${roundWinner}`">{{ roundWinner === 'red' ? '红队' : '蓝队' }}</span> 获胜！
          </p>
          <p class="points">获得 {{ roundPoints }} 分</p>
        </div>
        <div v-else class="tie-info">
          <p>平局！双方都不得分</p>
        </div>
        <div class="final-scores">
          <div class="final-score red">红队: {{ scores.red }}</div>
          <div class="final-score blue">蓝队: {{ scores.blue }}</div>
        </div>
        <button v-if="gameOver" class="action-btn reset-btn" @click="resetGame">
          🔄 再来一局
        </button>
        <button v-else class="action-btn next-btn" @click="nextRound">
          ➡️ 下一回合
        </button>
      </div>
    </div>

    <div class="game-tips">
      <p>💡 操作提示：从投掷圈拖拽鼠标来调整方向和力度，松开发射</p>
      <p>🎯 目标：让你的金属球比对方更靠近白色目标小球</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'

const gameCanvas = ref(null)
let ctx = null
let animationId = null
let canvasWidth = 0
let canvasHeight = 0

const terrainType = ref('sand')
const throwType = ref('roll')
const currentTeam = ref('red')
const round = ref(1)
const scores = ref({ red: 0, blue: 0 })
const redBallsThrown = ref(0)
const blueBallsThrown = ref(0)
const isAnimating = ref(false)
const roundStarted = ref(true)
const roundComplete = ref(false)
const gameOver = ref(false)
const roundWinner = ref(null)
const roundPoints = ref(0)
const winningScore = 13

const showThrowIndicator = ref(false)
const throwPower = ref(50)
const throwAngle = ref(-90)
const startDragPos = ref({ x: 0, y: 0 })
const currentDragPos = ref({ x: 0, y: 0 })

const balls = ref([])
const targetBall = ref(null)

const throwCircle = {
  x: 0,
  y: 0,
  radius: 50
}

const terrainConfig = {
  sand: {
    friction: 0.985,
    bounce: 0.3,
    color1: '#d4a574',
    color2: '#c4956a',
    name: '沙地'
  },
  hard: {
    friction: 0.995,
    bounce: 0.6,
    color1: '#808080',
    color2: '#707070',
    name: '硬地'
  }
}

const ballConfig = {
  radius: 15,
  targetRadius: 10,
  mass: 1,
  targetMass: 0.6
}

const indicatorStyle = computed(() => {
  const circleX = throwCircle.x
  const circleY = throwCircle.y
  return {
    left: circleX - 20 + 'px',
    top: circleY - 80 + 'px'
  }
})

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
  
  placeTargetBall()
  render()
}

function placeTargetBall() {
  const minX = 100
  const maxX = canvasWidth - 100
  const minY = 100
  const maxY = canvasHeight / 2

  targetBall.value = {
    x: minX + Math.random() * (maxX - minX),
    y: minY + Math.random() * (maxY - minY),
    vx: 0,
    vy: 0,
    type: 'target',
    radius: ballConfig.targetRadius,
    mass: ballConfig.targetMass,
    isLob: false,
    lobProgress: 0,
    currentHeight: 0
  }

  balls.value = [targetBall.value]
}

function setTerrain(type) {
  if (terrainType.value !== type && roundStarted.value) {
    terrainType.value = type
    render()
  }
}

function onMouseDown(e) {
  if (isAnimating.value || roundComplete.value || gameOver.value) return
  
  const rect = gameCanvas.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  const dist = Math.sqrt((x - throwCircle.x) ** 2 + (y - throwCircle.y) ** 2)
  
  if (dist <= throwCircle.radius + 20) {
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
}

function onMouseUp(e) {
  if (!showThrowIndicator.value) return
  
  showThrowIndicator.value = false
  
  if (throwPower.value > 5) {
    throwBall()
  }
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
  const maxDistance = 200
  
  throwPower.value = Math.min(100, (distance / maxDistance) * 100)
  
  let angle = Math.atan2(dy, dx) * 180 / Math.PI
  if (angle < 0) angle += 360
  throwAngle.value = angle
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
    const totalFrames = 45
    const simVx = vx * 0.55
    const simVy = vy * 0.55
    const endX = Math.max(ballConfig.radius, Math.min(canvasWidth - ballConfig.radius,
      throwCircle.x + simVx * totalFrames))
    const endY = Math.max(ballConfig.radius, Math.min(canvasHeight - ballConfig.radius,
      throwCircle.y + simVy * totalFrames))
    const lobMaxHeight = 50 + throwPower.value * 1.2

    newBall = {
      x: throwCircle.x,
      y: throwCircle.y,
      startX: throwCircle.x,
      startY: throwCircle.y,
      endX: endX,
      endY: endY,
      vx: 0,
      vy: 0,
      landingVx: simVx,
      landingVy: simVy,
      type: currentTeam.value,
      radius: ballConfig.radius,
      mass: ballConfig.mass,
      isLob: true,
      lobProgress: 0,
      lobMaxHeight: lobMaxHeight,
      currentHeight: 0
    }
  } else {
    newBall = {
      x: throwCircle.x,
      y: throwCircle.y,
      vx: vx,
      vy: vy,
      type: currentTeam.value,
      radius: ballConfig.radius,
      mass: ballConfig.mass,
      isLob: false,
      lobProgress: 0,
      currentHeight: 0
    }
  }

  balls.value.push(newBall)

  if (currentTeam.value === 'red') {
    redBallsThrown.value++
  } else {
    blueBallsThrown.value++
  }

  startAnimation()

  setTimeout(() => {
    if (redBallsThrown.value < 3 || blueBallsThrown.value < 3) {
      currentTeam.value = currentTeam.value === 'red' ? 'blue' : 'red'
    }
  }, 500)
}

function startAnimation() {
  isAnimating.value = true
  animate()
}

function animate() {
  const config = terrainConfig[terrainType.value]
  let allStopped = true

  for (let i = 0; i < balls.value.length; i++) {
    const ball = balls.value[i]

    if (ball.isLob && ball.lobProgress < 1) {
      allStopped = false
      updateLobTrajectory(ball)
      continue
    }

    const isMoving = Math.abs(ball.vx) > 0.05 || Math.abs(ball.vy) > 0.05
    if (!isMoving) continue

    allStopped = false

    ball.x += ball.vx
    ball.y += ball.vy

    ball.vx *= config.friction
    ball.vy *= config.friction

    if (ball.x - ball.radius < 0) {
      ball.x = ball.radius
      ball.vx = -ball.vx * config.bounce
    }
    if (ball.x + ball.radius > canvasWidth) {
      ball.x = canvasWidth - ball.radius
      ball.vx = -ball.vx * config.bounce
    }
    if (ball.y - ball.radius < 0) {
      ball.y = ball.radius
      ball.vy = -ball.vy * config.bounce
    }
    if (ball.y + ball.radius > canvasHeight) {
      ball.y = canvasHeight - ball.radius
      ball.vy = -ball.vy * config.bounce
    }
  }

  for (let i = 0; i < balls.value.length; i++) {
    for (let j = i + 1; j < balls.value.length; j++) {
      const b1 = balls.value[i]
      const b2 = balls.value[j]
      if (b1.isLob && b1.lobProgress < 1) continue
      if (b2.isLob && b2.lobProgress < 1) continue
      resolveCollision(b1, b2, config)
    }
  }

  render()

  if (allStopped) {
    isAnimating.value = false
    checkRoundComplete()
  } else {
    animationId = requestAnimationFrame(animate)
  }
}

function updateLobTrajectory(ball) {
  const totalFrames = 45
  const t = ball.lobProgress
  const nextT = Math.min(1, t + 1 / totalFrames)

  const arcHeight = ball.lobMaxHeight

  ball.currentHeight = 4 * arcHeight * nextT * (1 - nextT)

  ball.x = ball.startX + (ball.endX - ball.startX) * nextT
  ball.y = ball.startY + (ball.endY - ball.startY) * nextT

  ball.lobProgress = nextT

  if (nextT >= 1) {
    ball.currentHeight = 0
    ball.isLob = false
    const landingSpeed = Math.sqrt(ball.landingVx ** 2 + ball.landingVy ** 2)
    const angle = Math.atan2(ball.landingVy, ball.landingVx)
    const reduction = 0.55
    ball.vx = Math.cos(angle) * landingSpeed * reduction
    ball.vy = Math.sin(angle) * landingSpeed * reduction
  }
}

function resolveCollision(ball1, ball2, config) {
  const dx = ball2.x - ball1.x
  const dy = ball2.y - ball1.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  const minDist = ball1.radius + ball2.radius

  if (dist >= minDist || dist === 0) return

  const nx = dx / dist
  const ny = dy / dist

  const dvx = ball1.vx - ball2.vx
  const dvy = ball1.vy - ball2.vy
  const dvn = dvx * nx + dvy * ny

  if (dvn <= 0) return

  const m1 = ball1.mass || 1
  const m2 = ball2.mass || 1
  const restitution = config.bounce
  const impulse = (2 * dvn * restitution) / (m1 + m2)

  ball1.vx -= impulse * m2 * nx
  ball1.vy -= impulse * m2 * ny
  ball2.vx += impulse * m1 * nx
  ball2.vy += impulse * m1 * ny

  const overlap = minDist - dist
  const mTotal = m1 + m2
  const separateX1 = (overlap * m2 / mTotal) * nx
  const separateY1 = (overlap * m2 / mTotal) * ny
  const separateX2 = (overlap * m1 / mTotal) * nx
  const separateY2 = (overlap * m1 / mTotal) * ny

  ball1.x -= separateX1
  ball1.y -= separateY1
  ball2.x += separateX2
  ball2.y += separateY2
}

function checkRoundComplete() {
  if (redBallsThrown.value >= 3 && blueBallsThrown.value >= 3) {
    roundComplete.value = true
    calculateScores()
  }
}

function calculateScores() {
  if (!targetBall.value) return
  
  const playerBalls = balls.value.filter(b => b.type !== 'target')
  
  const distances = playerBalls.map(ball => ({
    team: ball.type,
    distance: Math.sqrt(
      (ball.x - targetBall.value.x) ** 2 + 
      (ball.y - targetBall.value.y) ** 2
    )
  }))
  
  distances.sort((a, b) => a.distance - b.distance)
  
  if (distances.length === 0) {
    roundWinner.value = null
    roundPoints.value = 0
    return
  }
  
  const winningTeam = distances[0].team
  const secondTeam = winningTeam === 'red' ? 'blue' : 'red'
  
  const secondTeamBest = distances.find(d => d.team === secondTeam)
  const secondBestDist = secondTeamBest ? secondTeamBest.distance : Infinity
  
  let points = 0
  for (const d of distances) {
    if (d.team === winningTeam && d.distance < secondBestDist) {
      points++
    } else {
      break
    }
  }
  
  if (distances[0].distance === (distances[1]?.distance || Infinity) && 
      distances[0].team !== distances[1]?.team) {
    roundWinner.value = null
    roundPoints.value = 0
  } else {
    roundWinner.value = winningTeam
    roundPoints.value = points
    scores.value[winningTeam] += points
    
    if (scores.value[winningTeam] >= winningScore) {
      gameOver.value = true
    }
  }
}

function nextRound() {
  round.value++
  redBallsThrown.value = 0
  blueBallsThrown.value = 0
  roundComplete.value = false
  roundWinner.value = null
  roundPoints.value = 0
  currentTeam.value = round.value % 2 === 1 ? 'red' : 'blue'
  
  placeTargetBall()
  render()
}

function resetGame() {
  round.value = 1
  scores.value = { red: 0, blue: 0 }
  redBallsThrown.value = 0
  blueBallsThrown.value = 0
  roundComplete.value = false
  gameOver.value = false
  roundWinner.value = null
  roundPoints.value = 0
  currentTeam.value = 'red'
  terrainType.value = 'sand'
  throwType.value = 'roll'
  
  placeTargetBall()
  render()
}

function render() {
  if (!ctx) return

  const config = terrainConfig[terrainType.value]

  ctx.fillStyle = config.color1
  ctx.fillRect(0, 0, canvasWidth, canvasHeight)

  if (terrainType.value === 'sand') {
    for (let i = 0; i < 500; i++) {
      const x = Math.random() * canvasWidth
      const y = Math.random() * canvasHeight
      ctx.fillStyle = Math.random() > 0.5 ? config.color2 : '#e4b584'
      ctx.fillRect(x, y, 2, 2)
    }
  } else {
    ctx.strokeStyle = config.color2
    ctx.lineWidth = 1
    for (let i = 0; i < canvasWidth; i += 40) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, canvasHeight)
      ctx.stroke()
    }
    for (let i = 0; i < canvasHeight; i += 40) {
      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(canvasWidth, i)
      ctx.stroke()
    }
  }

  ctx.beginPath()
  ctx.arc(throwCircle.x, throwCircle.y, throwCircle.radius, 0, Math.PI * 2)
  ctx.strokeStyle = '#333'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.setLineDash([5, 5])
  ctx.beginPath()
  ctx.arc(throwCircle.x, throwCircle.y, throwCircle.radius - 5, 0, Math.PI * 2)
  ctx.strokeStyle = '#555'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'
  ctx.font = '12px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('投掷圈', throwCircle.x, throwCircle.y + throwCircle.radius + 20)

  for (const ball of balls.value) {
    const h = ball.currentHeight || 0

    if (ball.isLob && ball.lobProgress < 1) {
      drawLobTrajectory(ball)
    }

    ctx.beginPath()
    ctx.arc(ball.x, ball.y + h * 0.15, ball.radius + 3, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0.08, 0.3 - h * 0.004)})`
    ctx.fill()

    const visualRadius = ball.radius * (1 + h * 0.006)
    const drawX = ball.x
    const drawY = ball.y - h

    const gradient = ctx.createRadialGradient(
      drawX - visualRadius * 0.3, drawY - visualRadius * 0.3, 0,
      drawX, drawY, visualRadius
    )

    if (ball.type === 'target') {
      gradient.addColorStop(0, '#ffffff')
      gradient.addColorStop(0.7, '#f0f0f0')
      gradient.addColorStop(1, '#d0d0d0')
    } else if (ball.type === 'red') {
      gradient.addColorStop(0, '#ff6b6b')
      gradient.addColorStop(0.7, '#e53935')
      gradient.addColorStop(1, '#b71c1c')
    } else {
      gradient.addColorStop(0, '#64b5f6')
      gradient.addColorStop(0.7, '#1e88e5')
      gradient.addColorStop(1, '#0d47a1')
    }

    ctx.beginPath()
    ctx.arc(drawX, drawY, visualRadius, 0, Math.PI * 2)
    ctx.fillStyle = gradient
    ctx.fill()
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 + h * 0.003})`
    ctx.lineWidth = 1
    ctx.stroke()

    if (ball.type !== 'target') {
      ctx.beginPath()
      ctx.arc(drawX - visualRadius * 0.3, drawY - visualRadius * 0.3, visualRadius * 0.2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
      ctx.fill()
    }
  }

  if (targetBall.value && !isAnimating.value && !roundComplete.value && !gameOver.value) {
    playerBalls.value.forEach(ball => {
      ctx.beginPath()
      ctx.setLineDash([5, 5])
      ctx.moveTo(ball.x, ball.y)
      ctx.lineTo(targetBall.value.x, targetBall.value.y)
      ctx.strokeStyle = ball.type === 'red' ? 'rgba(229, 57, 53, 0.4)' : 'rgba(30, 136, 229, 0.4)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.setLineDash([])

      const midX = (ball.x + targetBall.value.x) / 2
      const midY = (ball.y + targetBall.value.y) / 2
      const dist = Math.sqrt(
        (ball.x - targetBall.value.x) ** 2 +
        (ball.y - targetBall.value.y) ** 2
      )
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
      ctx.font = '10px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(dist.toFixed(0), midX, midY)
    })
  }
}

function drawLobTrajectory(ball) {
  const t = ball.lobProgress
  const steps = 20
  const samples = []

  for (let i = 0; i <= steps; i++) {
    const s = i / steps
    if (s > t) break
    const x = ball.startX + (ball.endX - ball.startX) * s
    const y = ball.startY + (ball.endY - ball.startY) * s
    const h = 4 * ball.lobMaxHeight * s * (1 - s)
    samples.push({ x, y, h, s })
  }

  if (samples.length < 2) return

  for (let i = 1; i < samples.length; i++) {
    const p0 = samples[i - 1]
    const p1 = samples[i]
    const alpha = 0.1 + p1.s * 0.35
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
}

const playerBalls = computed(() => {
  return balls.value.filter(b => b.type !== 'target')
})

onMounted(() => {
  initCanvas()
  window.addEventListener('resize', initCanvas)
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
  background: linear-gradient(180deg, #87CEEB 0%, #d4a574 30%);
}

.game-container.terrain-hard {
  background: linear-gradient(180deg, #87CEEB 0%, #808080 30%);
}

.game-header {
  padding: 15px;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(10px);
  z-index: 10;
}

.score-board {
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 900px;
  margin: 0 auto;
}

.team {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 20px;
  border-radius: 10px;
  min-width: 120px;
}

.team-red {
  background: rgba(229, 57, 53, 0.3);
  border: 2px solid #e53935;
}

.team-blue {
  background: rgba(30, 136, 229, 0.3);
  border: 2px solid #1e88e5;
}

.team-name {
  font-size: 16px;
  font-weight: bold;
  color: #fff;
  margin-bottom: 5px;
}

.team-score {
  font-size: 32px;
  font-weight: bold;
  color: #fff;
}

.team-balls {
  display: flex;
  gap: 5px;
  margin-top: 8px;
}

.ball-indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.ball-indicator.red {
  background: radial-gradient(circle at 30% 30%, #ff6b6b, #b71c1c);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}

.ball-indicator.blue {
  background: radial-gradient(circle at 30% 30%, #64b5f6, #0d47a1);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}

.round-info {
  text-align: center;
  color: #fff;
}

.round-num {
  font-size: 18px;
  margin-bottom: 5px;
  color: #ccc;
}

.current-turn {
  font-size: 16px;
  font-weight: bold;
  padding: 8px 16px;
  border-radius: 20px;
  animation: pulse 1.5s infinite;
}

.current-turn.turn-red {
  background: #e53935;
}

.current-turn.turn-blue {
  background: #1e88e5;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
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
}

.throw-indicator {
  position: absolute;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.power-bar {
  width: 20px;
  height: 60px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 10px;
  overflow: hidden;
  border: 2px solid rgba(255, 255, 255, 0.8);
}

.power-fill {
  width: 100%;
  background: linear-gradient(180deg, #4caf50, #ffeb3b, #f44336);
  transition: height 0.05s;
}

.angle-arrow {
  transition: transform 0.05s;
}

.game-controls {
  padding: 15px;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(10px);
  display: flex;
  justify-content: center;
  gap: 30px;
  flex-wrap: wrap;
  z-index: 10;
}

.control-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.control-group label {
  color: #ccc;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.terrain-buttons,
.throw-buttons {
  display: flex;
  gap: 10px;
}

.terrain-btn,
.throw-btn {
  padding: 10px 20px;
  border: 2px solid #555;
  background: #333;
  color: #fff;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.terrain-btn:hover:not(:disabled),
.throw-btn:hover:not(:disabled) {
  background: #444;
  border-color: #777;
  transform: translateY(-2px);
}

.terrain-btn.active,
.throw-btn.active {
  background: #1e88e5;
  border-color: #1e88e5;
}

.terrain-btn:disabled,
.throw-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: bold;
  transition: all 0.2s;
  color: #fff;
}

.reset-btn {
  background: linear-gradient(135deg, #666, #444);
}

.reset-btn:hover {
  background: linear-gradient(135deg, #777, #555);
  transform: translateY(-2px);
}

.next-btn {
  background: linear-gradient(135deg, #4caf50, #2e7d32);
}

.next-btn:hover {
  background: linear-gradient(135deg, #5cbf60, #3e8d42);
  transform: translateY(-2px);
}

.result-modal {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  backdrop-filter: blur(5px);
}

.result-content {
  background: linear-gradient(135deg, #2a2a3e, #1a1a2e);
  padding: 40px;
  border-radius: 20px;
  text-align: center;
  color: #fff;
  max-width: 400px;
  width: 90%;
  border: 2px solid #444;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.result-content h2 {
  font-size: 28px;
  margin-bottom: 20px;
  color: #ffd700;
}

.winner-text {
  font-size: 24px;
  margin-bottom: 10px;
}

.winner-red {
  color: #e53935;
  font-weight: bold;
}

.winner-blue {
  color: #1e88e5;
  font-weight: bold;
}

.points {
  font-size: 18px;
  color: #ffd700;
  margin-bottom: 20px;
}

.tie-info p {
  font-size: 18px;
  color: #ccc;
  margin-bottom: 20px;
}

.final-scores {
  display: flex;
  justify-content: center;
  gap: 30px;
  margin: 20px 0 30px;
  padding: 20px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 10px;
}

.final-score {
  font-size: 24px;
  font-weight: bold;
}

.final-score.red {
  color: #e53935;
}

.final-score.blue {
  color: #1e88e5;
}

.result-content .action-btn {
  margin: 5px;
  min-width: 140px;
}

.game-tips {
  position: absolute;
  bottom: 130px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.6);
  padding: 10px 20px;
  border-radius: 10px;
  color: #ccc;
  font-size: 12px;
  text-align: center;
  pointer-events: none;
  z-index: 5;
}

.game-tips p {
  margin: 3px 0;
}

@media (max-width: 768px) {
  .score-board {
    flex-direction: column;
    gap: 10px;
  }
  
  .team {
    flex-direction: row;
    gap: 15px;
    min-width: auto;
  }
  
  .game-controls {
    gap: 15px;
    padding: 10px;
  }
  
  .terrain-btn,
  .throw-btn {
    padding: 8px 14px;
    font-size: 12px;
  }
  
  .game-tips {
    font-size: 10px;
    bottom: 120px;
  }
}
</style>
