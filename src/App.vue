<template>
  <div class="app-container">
    <MainMenu 
      v-if="currentView === 'menu'"
      @startGame="handleStartGame"
      @startTournament="handleStartTournament"
      @startOnline="handleStartOnline"
    />
    
    <PetanqueGame
      v-else-if="currentView === 'game'"
      :mode="gameConfig.mode"
      :terrain="gameConfig.terrain"
      :aiStyle="gameConfig.aiStyle"
      :difficulty="gameConfig.difficulty"
      :vsAI="gameConfig.vsAI"
      :playerName="gameConfig.playerName"
      @backToMenu="backToMenu"
    />
    
    <TournamentView
      v-else-if="currentView === 'tournament'"
      :tournament="activeTournament"
      :tournamentName="tournamentConfig.name"
      :gameMode="tournamentConfig.gameMode"
      :terrain="tournamentConfig.terrain"
      @backToMenu="backToMenu"
    />
    
    <OnlineLobby
      v-else-if="currentView === 'online'"
      :roomCode="onlineConfig.roomCode"
      :isHost="onlineConfig.isHost"
      :playerName="onlineConfig.playerName"
      @backToMenu="backToMenu"
      @startMatch="handleStartOnlineMatch"
    />
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import MainMenu from './components/MainMenu.vue'
import PetanqueGame from './components/PetanqueGame.vue'
import TournamentView from './components/TournamentView.vue'
import OnlineLobby from './components/OnlineLobby.vue'
import { generateTournamentPlayers } from './game/gameModes.js'
import { createTournament } from './game/tournament.js'

const currentView = ref('menu')

const gameConfig = reactive({
  mode: 'single',
  terrain: 'sand',
  aiStyle: 'balanced',
  difficulty: 'medium',
  vsAI: true,
  playerName: '玩家'
})

const tournamentConfig = reactive({
  name: '法式滚球锦标赛',
  type: 'knockout',
  players: 4,
  gameMode: 'single',
  terrain: 'sand'
})
const activeTournament = ref(null)

const onlineConfig = reactive({
  roomCode: '',
  isHost: false,
  playerName: '玩家',
  opponentName: ''
})

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

function handleStartGame(config) {
  Object.assign(gameConfig, {
    mode: config.mode,
    terrain: config.terrain,
    aiStyle: config.aiStyle,
    difficulty: config.difficulty,
    vsAI: true,
    playerName: '玩家'
  })
  currentView.value = 'game'
}

function handleStartTournament(config) {
  const playerList = generateTournamentPlayers(config.players)
  playerList.unshift({
    id: 'player_me',
    name: '玩家',
    isAI: false,
    style: 'balanced',
    difficulty: 'medium'
  })
  
  activeTournament.value = createTournament(config.type, playerList)
  Object.assign(tournamentConfig, {
    name: `${config.type === 'knockout' ? '淘汰赛' : config.type === 'roundRobin' ? '循环赛' : '大满贯'}锦标赛`,
    type: config.type,
    players: config.players,
    gameMode: 'single',
    terrain: config.terrain || 'sand'
  })
  currentView.value = 'tournament'
}

function handleStartOnline(config) {
  Object.assign(onlineConfig, {
    roomCode: config.mode === 'host' ? generateRoomCode() : '',
    isHost: config.mode === 'host',
    playerName: config.playerName || '玩家'
  })
  currentView.value = 'online'
}

function handleStartOnlineMatch(matchConfig) {
  Object.assign(gameConfig, {
    mode: 'single',
    terrain: matchConfig.terrain || 'sand',
    aiStyle: 'balanced',
    difficulty: 'medium',
    vsAI: false,
    playerName: onlineConfig.playerName
  })
  currentView.value = 'game'
}

function backToMenu() {
  currentView.value = 'menu'
  activeTournament.value = null
}
</script>

<style scoped>
.app-container {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}
</style>
