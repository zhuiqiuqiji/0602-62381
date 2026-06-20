import { calculateDistances } from './physics.js'

export const AI_STYLES = {
  roller: {
    id: 'roller',
    name: '滚球大师',
    description: '擅长精准地滚球，稳定性高',
    icon: '🎯',
    preferRoll: 0.9,
    precision: 0.85,
    aggressiveness: 0.3,
    powerMod: 0.9,
    riskTaking: 0.2
  },
  lobber: {
    id: 'lobber',
    name: '抛球高手',
    description: '喜欢高抛球，落点精准',
    icon: '🎪',
    preferRoll: 0.2,
    precision: 0.75,
    aggressiveness: 0.5,
    powerMod: 1.0,
    riskTaking: 0.6
  },
  striker: {
    id: 'striker',
    name: '撞击专家',
    description: '善于撞击对方球，进攻性强',
    icon: '💥',
    preferRoll: 0.6,
    precision: 0.7,
    aggressiveness: 0.9,
    powerMod: 1.1,
    riskTaking: 0.7
  },
  balanced: {
    id: 'balanced',
    name: '全能选手',
    description: '技术全面，随机应变',
    icon: '⚖️',
    preferRoll: 0.5,
    precision: 0.8,
    aggressiveness: 0.5,
    powerMod: 1.0,
    riskTaking: 0.4
  }
}

export const DIFFICULTY = {
  easy: { accuracy: 0.55, name: '简单', thinkingTime: 1500 },
  medium: { accuracy: 0.75, name: '中等', thinkingTime: 1000 },
  hard: { accuracy: 0.92, name: '困难', thinkingTime: 600 }
}

export class AIPlayer {
  constructor(style = 'balanced', difficulty = 'medium', team = 'blue') {
    this.style = AI_STYLES[style] || AI_STYLES.balanced
    this.difficulty = DIFFICULTY[difficulty] || DIFFICULTY.medium
    this.team = team
    this.ballsLeft = 3
  }

  setBallsLeft(count) {
    this.ballsLeft = count
  }

  decideThrow(balls, target, throwCircle, terrainConfig) {
    const teamBalls = balls.filter(b => b.team === this.team)
    const opponentTeam = this.team === 'red' ? 'blue' : 'red'
    const opponentBalls = balls.filter(b => b.team === opponentTeam)
    const accuracy = this.difficulty.accuracy

    const shouldHit = this._shouldHitStrategy(teamBalls, opponentBalls, target)

    if (shouldHit && opponentBalls.length > 0) {
      return this._aimStrikeThrow(target, opponentBalls, throwCircle, terrainConfig, accuracy)
    }

    return this._aimPlacementThrow(target, teamBalls, throwCircle, terrainConfig, accuracy)
  }

  _shouldHitStrategy(teamBalls, opponentBalls, target) {
    if (!target) return false
    if (opponentBalls.length === 0) return false
    if (teamBalls.length === 0) return false

    const myClosest = this._getClosest(teamBalls, target)
    const oppClosest = this._getClosest(opponentBalls, target)

    if (!myClosest || !oppClosest) return false

    const myDist = Math.sqrt((myClosest.x - target.x) ** 2 + (myClosest.y - target.y) ** 2)
    const oppDist = Math.sqrt((oppClosest.x - target.x) ** 2 + (oppClosest.y - target.y) ** 2)

    if (oppDist < myDist && this.style.aggressiveness > 0.4) {
      return Math.random() < this.style.aggressiveness
    }

    if (this.style.aggressiveness > 0.7) {
      return Math.random() < 0.3
    }

    return Math.random() < 0.1
  }

  _getClosest(ballList, target) {
    if (!target || ballList.length === 0) return null
    let closest = null
    let minDist = Infinity
    for (const b of ballList) {
      const dist = Math.sqrt((b.x - target.x) ** 2 + (b.y - target.y) ** 2)
      if (dist < minDist) {
        minDist = dist
        closest = b
      }
    }
    return closest
  }

  _aimPlacementThrow(target, teamBalls, throwCircle, terrainConfig, accuracy) {
    const useRoll = Math.random() < this.style.preferRoll

    const angleToTarget = Math.atan2(target.y - throwCircle.y, target.x - throwCircle.x)
    const distToTarget = Math.sqrt(
      (target.x - throwCircle.x) ** 2 + (target.y - throwCircle.y) ** 2
    )

    const angleNoise = (Math.random() - 0.5) * 0.35 * (1 - accuracy)
    const finalAngle = angleToTarget + angleNoise

    const idealPower = this._calculatePowerForDistance(distToTarget, useRoll, terrainConfig)
    const powerNoise = (Math.random() - 0.5) * 0.2 * (1 - accuracy)
    const finalPower = Math.max(0.05, Math.min(1, idealPower * this.style.powerMod * (1 + powerNoise)))

    return {
      type: useRoll ? 'roll' : 'lob',
      angle: finalAngle,
      power: finalPower,
      targetX: target.x,
      targetY: target.y,
      isStrike: false
    }
  }

  _aimStrikeThrow(target, opponentBalls, throwCircle, terrainConfig, accuracy) {
    const oppClosest = this._getClosest(opponentBalls, target)
    if (!oppClosest) {
      return this._aimPlacementThrow(target, [], throwCircle, terrainConfig, accuracy)
    }

    const useRoll = Math.random() < (this.style.preferRoll * 0.7)

    const angleToOpp = Math.atan2(oppClosest.y - throwCircle.y, oppClosest.x - throwCircle.x)

    const angleNoise = (Math.random() - 0.5) * 0.25 * (1 - accuracy)
    const finalAngle = angleToOpp + angleNoise

    const distToOpp = Math.sqrt(
      (oppClosest.x - throwCircle.x) ** 2 + (oppClosest.y - throwCircle.y) ** 2
    )

    const idealPower = this._calculatePowerForDistance(distToOpp * 1.02, useRoll, terrainConfig)
    const powerNoise = (Math.random() - 0.5) * 0.12 * (1 - accuracy)
    const strikePower = Math.max(0.3, Math.min(1, idealPower * this.style.powerMod * 1.15 * (1 + powerNoise)))

    return {
      type: useRoll ? 'roll' : 'lob',
      angle: finalAngle,
      power: strikePower,
      targetX: oppClosest.x,
      targetY: oppClosest.y,
      isStrike: true
    }
  }

  _calculatePowerForDistance(distance, isRoll, terrainConfig) {
    const maxSpeed = 25
    const minSpeed = 3
    const speedRange = maxSpeed - minSpeed

    let totalDist = 0
    let speed = 15

    for (let i = 0; i < 200; i++) {
      totalDist += speed
      speed *= terrainConfig.friction
      if (terrainConfig.rollDecay && isRoll) {
        speed *= terrainConfig.rollDecay
      }
      if (speed < 0.05) break
    }

    const ratio = distance / totalDist
    const targetSpeed = ratio * (maxSpeed - minSpeed) + minSpeed
    const normalizedPower = (targetSpeed - minSpeed) / speedRange

    return Math.max(0.05, Math.min(1, normalizedPower))
  }

  getThinkingTime() {
    return this.difficulty.thinkingTime + Math.random() * 400
  }
}

export function createAIOpponent(style, difficulty, team) {
  return new AIPlayer(style, difficulty, team)
}
