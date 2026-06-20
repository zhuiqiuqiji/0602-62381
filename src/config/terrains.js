export const TERRAINS = {
  sand: {
    id: 'sand',
    name: '沙地',
    description: '经典法式滚球场地，摩擦力中等',
    friction: 0.985,
    bounce: 0.3,
    rollDecay: 0.992,
    spinInfluence: 0.3,
    groundColor: '#d4a574',
    groundColor2: '#c4956a',
    groundAccent: '#e4b584',
    bgGradient: ['#87CEEB', '#d4a574'],
    pattern: 'sand',
    ambientLight: 1.0
  },
  hard: {
    id: 'hard',
    name: '硬地',
    description: '光滑硬地，球速快反弹高',
    friction: 0.995,
    bounce: 0.6,
    rollDecay: 0.998,
    spinInfluence: 0.1,
    groundColor: '#7a7a7a',
    groundColor2: '#6a6a6a',
    groundAccent: '#8a8a8a',
    bgGradient: ['#78909C', '#7a7a7a'],
    pattern: 'tiles',
    ambientLight: 1.1
  },
  countryside: {
    id: 'countryside',
    name: '法式乡村',
    description: '碎石小径，略带坡度和草地边缘',
    friction: 0.982,
    bounce: 0.35,
    rollDecay: 0.990,
    spinInfluence: 0.5,
    groundColor: '#a89070',
    groundColor2: '#8a7050',
    groundAccent: '#b8a080',
    bgGradient: ['#90BE6D', '#a89070'],
    pattern: 'gravel',
    ambientLight: 1.05,
    hasSlope: true,
    borderType: 'grass'
  },
  plaza: {
    id: 'plaza',
    name: '城市广场',
    description: '平整石砖地，周围有喷泉和建筑',
    friction: 0.993,
    bounce: 0.55,
    rollDecay: 0.997,
    spinInfluence: 0.15,
    groundColor: '#b8b0a0',
    groundColor2: '#a8a090',
    groundAccent: '#c8c0b0',
    bgGradient: ['#B0C4DE', '#b8b0a0'],
    pattern: 'stone',
    ambientLight: 1.15,
    borderType: 'cobblestone'
  },
  beach: {
    id: 'beach',
    name: '海滩',
    description: '细沙地面，阻力大球速慢',
    friction: 0.975,
    bounce: 0.2,
    rollDecay: 0.985,
    spinInfluence: 0.6,
    groundColor: '#f5deb3',
    groundColor2: '#deb887',
    groundAccent: '#ffe4b5',
    bgGradient: ['#87CEEB', '#f5deb3'],
    pattern: 'sand',
    ambientLight: 1.2,
    borderType: 'water'
  }
}

export const TERRAIN_LIST = [
  { id: 'sand', name: '沙地', icon: '🏜️', unlocked: true },
  { id: 'hard', name: '硬地', icon: '🧱', unlocked: true },
  { id: 'countryside', name: '法式乡村', icon: '🌾', unlocked: true },
  { id: 'plaza', name: '城市广场', icon: '🏛️', unlocked: true },
  { id: 'beach', name: '海滩', icon: '🏖️', unlocked: true }
]
