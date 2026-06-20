export class PhysicsEngine {
  constructor(config) {
    this.config = config
    this.canvasWidth = 800
    this.canvasHeight = 600
    this.gravity = 9.8
    this.airResistance = 0.999
    this.collisionChain = []
    this.collisionParticles = []
  }

  setCanvasSize(w, h) {
    this.canvasWidth = w
    this.canvasHeight = h
  }

  updateTerrain(config) {
    this.config = config
  }

  stepSimulation(balls) {
    const config = this.config
    let anyMoving = false
    this.collisionChain = []
    this.collisionParticles = []

    for (let i = 0; i < balls.length; i++) {
      const ball = balls[i]

      if (ball.isLob && ball.lobProgress < 1) {
        anyMoving = true
        this.updateLobTrajectory(ball)
        continue
      }

      const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy)
      if (speed < 0.02) {
        ball.vx = 0
        ball.vy = 0
        ball.spin = ball.spin || 0
        ball.spin *= 0.95
        continue
      }

      anyMoving = true

      const dynamicFriction = this.calculateDynamicFriction(speed, config)
      ball.vx *= dynamicFriction
      ball.vy *= dynamicFriction

      if (ball.spin && Math.abs(ball.spin) > 0.01) {
        const spinEffect = ball.spin * (config.spinInfluence || 0.3) * 0.02
        const perpX = -ball.vy / speed
        const perpY = ball.vx / speed
        ball.vx += perpX * spinEffect
        ball.vy += perpY * spinEffect
        ball.spin *= 0.98
      }

      ball.x += ball.vx
      ball.y += ball.vy

      this.handleWallBounce(ball, config)
    }

    const collisionEvents = this.resolveAllCollisions(balls, config)
    this.collisionChain = collisionEvents

    return anyMoving
  }

  calculateDynamicFriction(speed, config) {
    const baseFriction = config.friction || 0.985
    const rollDecay = config.rollDecay || 1.0

    const threshold = 3.0
    let friction

    if (speed > threshold) {
      friction = baseFriction
    } else {
      const t = speed / threshold
      friction = baseFriction * (0.85 + 0.15 * t) * rollDecay
    }

    return friction
  }

  updateLobTrajectory(ball) {
    const totalFrames = ball.lobTotalFrames || 50
    const t = ball.lobProgress
    const dt = 1 / totalFrames
    const nextT = Math.min(1, t + dt)

    const arcHeight = ball.lobMaxHeight || 60

    ball.currentHeight = 4 * arcHeight * nextT * (1 - nextT)

    ball.x = ball.startX + (ball.endX - ball.startX) * nextT
    ball.y = ball.startY + (ball.endY - ball.startY) * nextT

    if (ball.wobble !== undefined) {
      ball.wobble += 0.3
    }

    ball.lobProgress = nextT

    if (nextT >= 1) {
      ball.currentHeight = 0
      ball.isLob = false
      const landingSpeed = Math.sqrt(ball.landingVx ** 2 + ball.landingVy ** 2)
      const angle = Math.atan2(ball.landingVy, ball.landingVx)
      const reduction = ball.lobBounceFactor || this.config.lobBounceFactor || 0.5
      ball.vx = Math.cos(angle) * landingSpeed * reduction
      ball.vy = Math.sin(angle) * landingSpeed * reduction
      ball.spin = (ball.spin || 0) + Math.random() * 2 - 1
    }
  }

  handleWallBounce(ball, config) {
    const bounce = config.bounce || 0.3
    const edgeFriction = 0.85

    if (ball.x - ball.radius < 0) {
      ball.x = ball.radius
      ball.vx = -ball.vx * bounce
      ball.vy *= edgeFriction
      ball.spin = (ball.spin || 0) * -0.5
    }
    if (ball.x + ball.radius > this.canvasWidth) {
      ball.x = this.canvasWidth - ball.radius
      ball.vx = -ball.vx * bounce
      ball.vy *= edgeFriction
      ball.spin = (ball.spin || 0) * -0.5
    }
    if (ball.y - ball.radius < 0) {
      ball.y = ball.radius
      ball.vy = -ball.vy * bounce
      ball.vx *= edgeFriction
    }
    if (ball.y + ball.radius > this.canvasHeight) {
      ball.y = this.canvasHeight - ball.radius
      ball.vy = -ball.vy * bounce
      ball.vx *= edgeFriction
    }
  }

  resolveAllCollisions(balls, config) {
    const maxIterations = 10
    const collisionEvents = []
    
    for (let iter = 0; iter < maxIterations; iter++) {
      let collided = false
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const b1 = balls[i]
          const b2 = balls[j]
          if (b1.isLob && b1.lobProgress < 1) continue
          if (b2.isLob && b2.lobProgress < 1) continue
          const event = this.checkAndResolveCollision(b1, b2, config)
          if (event) {
            collided = true
            collisionEvents.push(event)
          }
        }
      }
      if (!collided) break
    }

    return collisionEvents
  }

  checkAndResolveCollision(ball1, ball2, config) {
    const dx = ball2.x - ball1.x
    const dy = ball2.y - ball1.y
    const distSq = dx * dx + dy * dy
    const minDist = ball1.radius + ball2.radius
    const minDistSq = minDist * minDist

    if (distSq >= minDistSq || distSq === 0) return null

    const dist = Math.sqrt(distSq)
    const nx = dx / dist
    const ny = dy / dist

    const tx = -ny
    const ty = nx

    const dvx = ball1.vx - ball2.vx
    const dvy = ball1.vy - ball2.vy
    const dvn = dvx * nx + dvy * ny

    const dvt = dvx * tx + dvy * ty

    if (dvn <= 0) {
      const overlap = minDist - dist
      if (overlap > 0) {
        const m1 = ball1.mass || 1
        const m2 = ball2.mass || 1
        const mTotal = m1 + m2
        ball1.x -= (overlap * m2 / mTotal) * nx
        ball1.y -= (overlap * m2 / mTotal) * ny
        ball2.x += (overlap * m1 / mTotal) * nx
        ball2.y += (overlap * m1 / mTotal) * ny
      }
      return null
    }

    const m1 = ball1.mass || 1
    const m2 = ball2.mass || 1
    const restitution = config.bounce || 0.3
    const frictionCoeff = 0.15

    const impulseNormal = (-(1 + restitution) * dvn) / (1/m1 + 1/m2)
    const impulseTangent = (-frictionCoeff * dvt) / (1/m1 + 1/m2)

    ball1.vx += (impulseNormal * nx + impulseTangent * tx) / m1
    ball1.vy += (impulseNormal * ny + impulseTangent * ty) / m1
    ball2.vx -= (impulseNormal * nx + impulseTangent * tx) / m2
    ball2.vy -= (impulseNormal * ny + impulseTangent * ty) / m2

    const overlap = minDist - dist
    const mTotal = m1 + m2
    ball1.x -= (overlap * m2 / mTotal) * nx
    ball1.y -= (overlap * m2 / mTotal) * ny
    ball2.x += (overlap * m1 / mTotal) * nx
    ball2.y += (overlap * m1 / mTotal) * ny

    if (ball1.spin !== undefined) {
      ball1.spin += impulseTangent * 0.05
    }
    if (ball2.spin !== undefined) {
      ball2.spin -= impulseTangent * 0.05
    }

    const impactSpeed = Math.abs(dvn)
    const collisionEvent = {
      x: (ball1.x + ball2.x) / 2,
      y: (ball1.y + ball2.y) / 2,
      impactSpeed,
      ball1Type: ball1.type || ball1.team,
      ball2Type: ball2.type || ball2.team,
      particles: this.generateCollisionParticles(
        (ball1.x + ball2.x) / 2,
        (ball1.y + ball2.y) / 2,
        impactSpeed,
        nx, ny
      )
    }

    if (ball1.onCollision) ball1.onCollision(ball2, impactSpeed)
    if (ball2.onCollision) ball2.onCollision(ball1, impactSpeed)

    return collisionEvent
  }

  generateCollisionParticles(x, y, speed, nx, ny) {
    const particles = []
    const count = Math.min(12, Math.floor(speed * 2) + 3)
    
    for (let i = 0; i < count; i++) {
      const angle = Math.atan2(ny, nx) + (Math.random() - 0.5) * Math.PI
      const velocity = (0.5 + Math.random() * 1.5) * Math.min(speed * 0.3, 3)
      particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 1.0,
        decay: 0.02 + Math.random() * 0.03,
        size: 1.5 + Math.random() * 2.5
      })
    }
    return particles
  }

  predictTrajectory(startX, startY, vx, vy, balls = [], steps = 150) {
    const points = []
    let x = startX
    let y = startY
    let cvx = vx
    let cvy = vy
    const config = this.config
    const radius = 15

    const simBalls = balls.map(b => ({
      x: b.x, y: b.y,
      radius: b.radius,
      isLob: b.isLob,
      lobProgress: b.lobProgress
    }))

    for (let i = 0; i < steps; i++) {
      x += cvx
      y += cvy
      cvx *= config.friction
      cvy *= config.friction

      const speed = Math.sqrt(cvx * cvx + cvy * cvy)
      if (speed > 3) {
      } else {
        const t = speed / 3
        const f = config.friction * (0.85 + 0.15 * t) * (config.rollDecay || 1.0)
        cvx *= f / config.friction
        cvy *= f / config.friction
      }

      if (x - radius < 0) { x = radius; cvx = -cvx * config.bounce }
      if (x + radius > this.canvasWidth) { x = this.canvasWidth - radius; cvx = -cvx * config.bounce }
      if (y - radius < 0) { y = radius; cvy = -cvy * config.bounce }
      if (y + radius > this.canvasHeight) { y = this.canvasHeight - radius; cvy = -cvy * config.bounce }

      for (const sb of simBalls) {
        if (sb.isLob && sb.lobProgress < 1) continue
        const dx = x - sb.x
        const dy = y - sb.y
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d < radius + sb.radius) {
          points.push({ x, y, collision: true, collideWith: sb })
          return points
        }
      }

      if (speed < 0.05) break

      points.push({ x, y })
    }

    return points
  }

  predictLobTrajectory(startX, startY, endX, endY, maxHeight, totalFrames = 50) {
    const points = []
    for (let i = 0; i <= totalFrames; i++) {
      const t = i / totalFrames
      const x = startX + (endX - startX) * t
      const y = startY + (endY - startY) * t
      const h = 4 * maxHeight * t * (1 - t)
      points.push({ x, y, h, t })
    }
    return points
  }

  findOptimalTarget(startX, startY, targetBall, existingBalls, team) {
    const results = []
    const radius = 15
    const angleToTarget = Math.atan2(targetBall.y - startY, targetBall.x - startX)
    const distToTarget = Math.sqrt(
      (targetBall.x - startX) ** 2 + (targetBall.y - startY) ** 2
    )

    for (let offsetAngle = -0.5; offsetAngle <= 0.5; offsetAngle += 0.05) {
      const angle = angleToTarget + offsetAngle
      
      for (let powerRatio = 0.6; powerRatio <= 1.4; powerRatio += 0.05) {
        const distance = distToTarget * powerRatio
        const testX = startX + Math.cos(angle) * distance
        const testY = startY + Math.sin(angle) * distance

        const distToJack = Math.sqrt(
          (testX - targetBall.x) ** 2 + (testY - targetBall.y) ** 2
        )

        let blocked = false
        let score = 1000 - distToJack

        for (const b of existingBalls) {
          const bd = Math.sqrt((testX - b.x) ** 2 + (testY - b.y) ** 2)
          if (bd < radius + b.radius + 5) {
            blocked = true
            break
          }
          if (b.type !== team && b.type !== 'target') {
            const hitChance = Math.max(0, 1 - bd / (radius + b.radius + 20))
            if (bd < distToJack * 0.8 && distToJack < 200) {
              score += hitChance * 300
            }
          }
        }

        if (!blocked && testX > 30 && testX < this.canvasWidth - 30 
            && testY > 30 && testY < this.canvasHeight - 30) {
          results.push({
            x: testX, y: testY, angle, powerRatio, score, distance: distToJack
          })
        }
      }
    }

    results.sort((a, b) => b.score - a.score)
    return results.slice(0, 5)
  }
}

export function calculateDistances(balls, target) {
  if (!target) return []
  return balls
    .filter(b => b.type !== 'target')
    .map(ball => ({
      ball,
      team: ball.team || ball.type,
      distance: Math.sqrt(
        (ball.x - target.x) ** 2 + (ball.y - target.y) ** 2
      )
    }))
    .sort((a, b) => a.distance - b.distance)
}

export function calculateRoundScore(balls, target) {
  const distances = calculateDistances(balls, target)
  if (distances.length === 0) return { winner: null, points: 0 }

  const first = distances[0]
  const winningTeam = first.team
  const opponentTeam = winningTeam === 'red' ? 'blue' : 'red'

  const opponentBest = distances.find(d => d.team === opponentTeam)
  const opponentBestDist = opponentBest ? opponentBest.distance : Infinity

  let points = 0
  for (const d of distances) {
    if (d.team === winningTeam && d.distance < opponentBestDist) {
      points++
    } else if (d.team === winningTeam) {
      continue
    } else {
      break
    }
  }

  if (distances.length >= 2 &&
      Math.abs(distances[0].distance - distances[1].distance) < 0.5 &&
      distances[0].team !== distances[1].team) {
    return { winner: null, points: 0, distances }
  }

  return { winner: winningTeam, points, distances }
}
