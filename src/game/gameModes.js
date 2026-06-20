export const GAME_MODES = {
  single: {
    id: 'single',
    name: '单打',
    description: '1对1，每人3球',
    playersPerTeam: 1,
    ballsPerPlayer: 3,
    ballsPerTeam: 3,
    icon: '👤',
    winningScore: 13
  },
  doubles: {
    id: 'doubles',
    name: '双人',
    description: '2对2，每人2球',
    playersPerTeam: 2,
    ballsPerPlayer: 2,
    ballsPerTeam: 4,
    icon: '👥',
    winningScore: 13
  },
  triples: {
    id: 'triples',
    name: '三人团体',
    description: '3对3，每人2球',
    playersPerTeam: 3,
    ballsPerPlayer: 2,
    ballsPerTeam: 6,
    icon: '👨‍👩‍👧',
    winningScore: 13
  }
}

export const PLAYER_AI_NAMES = [
  { name: '皮埃尔', style: 'roller' },
  { name: '马塞尔', style: 'lobber' },
  { name: '亨利', style: 'striker' },
  { name: '雅克', style: 'balanced' },
  { name: '让', style: 'roller' },
  { name: '路易', style: 'striker' },
  { name: '保罗', style: 'lobber' },
  { name: '皮埃尔', style: 'balanced' }
]

export function generateTournamentPlayers(count) {
  const players = []
  const usedNames = new Set()
  
  for (let i = 0; i < count; i++) {
    const idx = i % PLAYER_AI_NAMES.length
    const baseName = PLAYER_AI_NAMES[idx].name
    const style = PLAYER_AI_NAMES[idx].style
    
    let name = baseName
    let suffix = 2
    while (usedNames.has(name)) {
      name = `${baseName}${suffix}`
      suffix++
    }
    usedNames.add(name)
    
    players.push({
      id: `player_${i}`,
      name: name,
      isAI: true,
      style: style,
      difficulty: i === 0 ? 'medium' : (i < 3 ? 'easy' : 'medium')
    })
  }
  
  return players
}
