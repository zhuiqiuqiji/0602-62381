<template>
  <div class="tournament-container">
    <div class="tournament-header">
      <div class="back-btn" @click="$emit('backToMenu')">
        ← 返回主菜单
      </div>
      <h1 class="tournament-title">🏆 {{ tournamentName }}</h1>
      <div class="tournament-type-badge">{{ tournamentTypeLabel }}</div>
    </div>

    <div v-if="currentView === 'standings'" class="tournament-body">
      <div v-if="tournament.type === 'roundRobin'" class="standings-panel">
        <h2>积分榜</h2>
        <table class="standings-table">
          <thead>
            <tr>
              <th>排名</th>
              <th>选手</th>
              <th>胜</th>
              <th>负</th>
              <th>得分</th>
              <th>净胜分</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(s, idx) in tournament.standings" :key="s.player.id" :class="{ highlight: idx < 2 }">
              <td class="rank">
                <span v-if="idx === 0" class="medal gold">🥇</span>
                <span v-else-if="idx === 1" class="medal silver">🥈</span>
                <span v-else-if="idx === 2" class="medal bronze">🥉</span>
                <span v-else>{{ idx + 1 }}</span>
              </td>
              <td class="player-name">
                <span class="player-style">{{ getStyleIcon(s.player.style) }}</span>
                {{ s.player.name }}
                <span v-if="!s.player.isAI" class="you-tag">(你)</span>
              </td>
              <td>{{ s.wins }}</td>
              <td>{{ s.losses }}</td>
              <td class="points">{{ s.points }}</td>
              <td>{{ s.pointsFor - s.pointsAgainst }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="bracket-panel">
        <h2>{{ tournament.type === 'knockout' ? '对阵图' : '赛程' }}</h2>
        <div v-if="tournament.type === 'knockout'" class="bracket">
          <div v-for="round in sortedRounds" :key="round" class="bracket-round">
            <div class="round-label">{{ getRoundLabel(round) }}</div>
            <div class="round-matches">
              <div 
                v-for="(match, idx) in getRoundMatches(round)" 
                :key="idx"
                class="match-card"
                :class="{ 
                  completed: match.completed, 
                  current: !match.completed && isCurrentMatch(match),
                  bye: match.isBye
                }"
              >
                <div v-if="match.isBye" class="bye-match">
                  <span>{{ match.player1?.name || '轮空' }} 晋级</span>
                </div>
                <template v-else>
                  <div class="match-player" :class="{ winner: match.winner === match.player1 }">
                    <span class="player-style">{{ getStyleIcon(match.player1?.style) }}</span>
                    <span class="name">{{ match.player1?.name || '待定' }}</span>
                    <span v-if="match.completed" class="score">{{ match.score1 }}</span>
                  </div>
                  <div class="vs-label">VS</div>
                  <div class="match-player" :class="{ winner: match.winner === match.player2 }">
                    <span class="player-style">{{ getStyleIcon(match.player2?.style) }}</span>
                    <span class="name">{{ match.player2?.name || '待定' }}</span>
                    <span v-if="match.completed" class="score">{{ match.score2 }}</span>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="match-list">
          <div 
            v-for="(match, idx) in tournament.matches" 
            :key="idx"
            class="match-card simple"
            :class="{ completed: match.completed, current: !match.completed && isCurrentMatch(match) }"
          >
            <div class="match-player" :class="{ winner: match.winner === match.player1 }">
              <span class="player-style">{{ getStyleIcon(match.player1?.style) }}</span>
              {{ match.player1?.name }}
              <span v-if="match.completed" class="score">{{ match.score1 }}</span>
            </div>
            <span class="vs-sep">-</span>
            <div class="match-player" :class="{ winner: match.winner === match.player2 }">
              <span class="player-style">{{ getStyleIcon(match.player2?.style) }}</span>
              {{ match.player2?.name }}
              <span v-if="match.completed" class="score">{{ match.score2 }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="tournament-actions">
        <button v-if="!tournament.isTournamentOver() && currentMatch" class="action-btn primary" @click="playCurrentMatch">
          ▶️ 开始下一场比赛
        </button>
        <button v-if="tournament.isTournamentOver()" class="action-btn champion" @click="showChampion = true">
          🏆 查看冠军
        </button>
      </div>
    </div>

    <div v-if="currentView === 'playing'" class="game-view">
      <PetanqueGame
        :mode="gameMode"
        :terrain="terrain"
        :vsAI="currentMatch ? (currentMatch.player1?.isAI && currentMatch.player2?.isAI) : true"
        :tournament="tournament"
        :tournamentName="tournamentName"
        :matchPlayer1="currentMatch?.player1"
        :matchPlayer2="currentMatch?.player2"
        @backToMenu="currentView = 'standings'"
      />
    </div>

    <div v-if="showChampion || tournament.isTournamentOver()" class="champion-modal">
      <div class="champion-content">
        <div class="confetti">🎉🎊🎉🎊🎉</div>
        <div class="trophy">🏆</div>
        <h1>锦标赛冠军！</h1>
        <div class="champion-details">
          <div class="champion-avatar">
            <span class="big-style">{{ getStyleIcon(tournament.winner?.style) }}</span>
          </div>
          <div class="champion-name">{{ tournament.winner?.name }}</div>
          <div class="champion-style">{{ getStyleName(tournament.winner?.style) }}</div>
        </div>
        <div class="champion-actions">
          <button class="action-btn primary" @click="goBackToMenu">
            🏠 返回主菜单
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import PetanqueGame from './PetanqueGame.vue'
import { TournamentManager } from '../game/tournament.js'
import { AI_STYLES } from '../game/ai.js'

const props = defineProps({
  tournament: { type: Object, required: true },
  tournamentName: { type: String, default: '法式滚球锦标赛' },
  gameMode: { type: String, default: 'single' },
  terrain: { type: String, default: 'sand' }
})

const emit = defineEmits(['backToMenu'])

const currentView = ref('standings')
const showChampion = ref(false)

const tournamentTypeLabel = computed(() => {
  const types = { knockout: '淘汰赛', roundRobin: '循环赛', grandSlam: '大满贯' }
  return types[props.tournament.type] || '锦标赛'
})

const currentMatch = computed(() => props.tournament.getCurrentMatch())

const sortedRounds = computed(() => {
  const rounds = new Set(props.tournament.matches.map(m => m.round))
  return Array.from(rounds).sort((a, b) => a - b)
})

function getRoundMatches(round) {
  return props.tournament.matches.filter(m => m.round === round)
}

function getRoundLabel(round) {
  const totalRounds = sortedRounds.value.length
  const fromEnd = totalRounds - round
  if (fromEnd === 0) return '决赛'
  if (fromEnd === 1) return '半决赛'
  if (fromEnd === 2) return '四分之一决赛'
  return `第 ${round} 轮`
}

function isCurrentMatch(match) {
  return !match.completed && match === currentMatch.value
}

function getStyleIcon(style) {
  return AI_STYLES[style]?.icon || '🎯'
}

function getStyleName(style) {
  return AI_STYLES[style]?.name || '未知'
}

function playCurrentMatch() {
  currentView.value = 'playing'
}

function goBackToMenu() {
  emit('backToMenu')
}

onMounted(() => {
  if (props.tournament.isTournamentOver()) {
    showChampion.value = true
  }
})
</script>

<style scoped>
.tournament-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  color: #fff;
  overflow: hidden;
}

.tournament-header {
  padding: 15px 20px;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: wrap;
}

.back-btn {
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 14px;
  transition: all 0.2s;
}
.back-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.tournament-title {
  font-size: 22px;
  margin: 0;
  color: #ffd700;
  text-shadow: 0 2px 10px rgba(255, 215, 0, 0.4);
}

.tournament-type-badge {
  background: rgba(255, 215, 0, 0.2);
  color: #ffd700;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  border: 1px solid rgba(255, 215, 0, 0.4);
}

.tournament-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.standings-panel h2,
.bracket-panel h2 {
  font-size: 18px;
  margin: 0 0 12px;
  color: #ffd700;
}

.standings-table {
  width: 100%;
  border-collapse: collapse;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  overflow: hidden;
}

.standings-table th,
.standings-table td {
  padding: 10px 14px;
  text-align: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.standings-table th {
  background: rgba(0, 0, 0, 0.3);
  font-size: 12px;
  color: #aaa;
  font-weight: 500;
}

.standings-table tr.highlight {
  background: rgba(255, 215, 0, 0.08);
}

.rank { font-weight: bold; }
.medal { font-size: 16px; }

.player-name {
  text-align: left !important;
  font-weight: 500;
}
.player-style { margin-right: 6px; }
.you-tag {
  font-size: 10px;
  color: #4caf50;
  margin-left: 4px;
}
.points { color: #ffd700; font-weight: bold; }

.bracket {
  display: flex;
  gap: 16px;
  overflow-x: auto;
  padding-bottom: 10px;
}

.bracket-round {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 200px;
}

.round-label {
  font-size: 13px;
  color: #aaa;
  text-align: center;
  font-weight: bold;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.round-matches {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  justify-content: space-around;
}

.match-card {
  background: rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  padding: 10px 12px;
  border: 2px solid transparent;
  transition: all 0.2s;
}
.match-card.simple {
  display: flex;
  align-items: center;
  gap: 10px;
}
.match-card.current {
  border-color: #4caf50;
  box-shadow: 0 0 15px rgba(76, 175, 80, 0.3);
  background: rgba(76, 175, 80, 0.1);
}
.match-card.completed {
  opacity: 0.85;
}
.match-card.bye {
  background: rgba(255, 215, 0, 0.08);
  border-color: rgba(255, 215, 0, 0.3);
}

.match-player {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  padding: 3px 0;
}
.match-player.winner {
  color: #4caf50;
  font-weight: bold;
}
.match-player.winner::before {
  content: '✓';
  color: #4caf50;
  margin-right: 4px;
}
.match-player .name { flex: 1; }
.match-player .score {
  font-weight: bold;
  color: #ffd700;
  font-size: 15px;
}

.vs-label {
  text-align: center;
  font-size: 10px;
  color: #888;
  padding: 2px 0;
  font-weight: bold;
}
.vs-sep { color: #666; }

.bye-match {
  text-align: center;
  font-size: 12px;
  color: #ffd700;
  padding: 8px 0;
}

.match-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tournament-actions {
  display: flex;
  justify-content: center;
  gap: 15px;
  padding: 10px 0 20px;
}

.action-btn {
  padding: 12px 28px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-size: 15px;
  font-weight: bold;
  transition: all 0.2s;
  color: #fff;
}
.action-btn.primary {
  background: linear-gradient(135deg, #4caf50, #2e7d32);
}
.action-btn.primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(76, 175, 80, 0.4);
}
.action-btn.champion {
  background: linear-gradient(135deg, #ffd700, #ff8c00);
  color: #1a1a2e;
}
.action-btn.champion:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 215, 0, 0.4);
}

.game-view {
  width: 100%;
  height: 100%;
}

.champion-modal {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  backdrop-filter: blur(8px);
}

.champion-content {
  text-align: center;
  animation: champIn 0.5s ease-out;
}

@keyframes champIn {
  from { transform: scale(0.8); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.confetti {
  font-size: 36px;
  margin-bottom: 10px;
  animation: wave 2s ease-in-out infinite;
}
@keyframes wave {
  0%, 100% { transform: rotate(-5deg); }
  50% { transform: rotate(5deg); }
}

.trophy {
  font-size: 80px;
  animation: bounce 1.5s ease-in-out infinite;
}
@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-15px); }
}

.champion-content h1 {
  font-size: 32px;
  color: #ffd700;
  margin: 10px 0 20px;
  text-shadow: 0 2px 20px rgba(255, 215, 0, 0.6);
}

.champion-details {
  background: rgba(255, 215, 0, 0.1);
  border: 2px solid rgba(255, 215, 0, 0.4);
  border-radius: 16px;
  padding: 25px 40px;
  margin-bottom: 25px;
}

.champion-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ffd700, #ff8c00);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 12px;
  box-shadow: 0 4px 20px rgba(255, 215, 0, 0.4);
}
.big-style { font-size: 40px; }

.champion-name {
  font-size: 24px;
  font-weight: bold;
  color: #fff;
  margin-bottom: 4px;
}
.champion-style {
  font-size: 14px;
  color: #aaa;
}

.champion-actions {
  display: flex;
  gap: 15px;
  justify-content: center;
}

@media (max-width: 768px) {
  .tournament-title { font-size: 18px; }
  .standings-table th, .standings-table td { padding: 8px 6px; font-size: 12px; }
  .bracket { gap: 10px; }
  .bracket-round { min-width: 160px; }
  .match-player { font-size: 12px; }
}
</style>
