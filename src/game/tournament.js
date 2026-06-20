export const GAME_MODES = {
  single: {
    id: 'single',
    name: '单打',
    description: '1对1，每队3球',
    playersPerTeam: 1,
    ballsPerPlayer: 3,
    ballsPerTeam: 3,
    icon: '👤'
  },
  doubles: {
    id: 'doubles',
    name: '双人',
    description: '2对2，每人2球',
    playersPerTeam: 2,
    ballsPerPlayer: 2,
    ballsPerTeam: 4,
    icon: '👥'
  },
  triples: {
    id: 'triples',
    name: '三人团体',
    description: '3对3，每人2球',
    playersPerTeam: 3,
    ballsPerPlayer: 2,
    ballsPerTeam: 6,
    icon: '👨‍👩‍👧'
  }
}

export const TOURNAMENT_TYPES = {
  knockout: {
    id: 'knockout',
    name: '淘汰赛',
    description: '单败淘汰制',
    icon: '🏆'
  },
  roundRobin: {
    id: 'roundRobin',
    name: '循环赛',
    description: '积分循环制',
    icon: '🔄'
  },
  grandSlam: {
    id: 'grandSlam',
    name: '大满贯',
    description: '多场地巡回赛',
    icon: '👑'
  }
}

export class TournamentManager {
  constructor() {
    this.players = []
    this.matches = []
    this.currentMatchIndex = 0
    this.type = 'knockout'
    this.standings = []
    this.isActive = false
    this.winner = null
  }

  initKnockout(playerList) {
    this.players = [...playerList]
    this.type = 'knockout'
    this.matches = []
    this.currentMatchIndex = 0
    this.isActive = true
    this.winner = null

    const shuffled = [...playerList].sort(() => Math.random() - 0.5)
    const numPlayers = shuffled.length

    for (let i = 0; i < numPlayers; i += 2) {
      if (i + 1 < numPlayers) {
        this.matches.push({
          player1: shuffled[i],
          player2: shuffled[i + 1],
          winner: null,
          round: 1,
          completed: false
        })
      } else {
        this.matches.push({
          player1: shuffled[i],
          player2: null,
          winner: shuffled[i],
          round: 1,
          completed: true,
          isBye: true
        })
      }
    }
  }

  initRoundRobin(playerList) {
      this.players = [...playerList]
      this.type = 'roundRobin'
      this.matches = []
      this.currentMatchIndex = 0
      this.isActive = true
      this.winner = null

      this.standings = playerList.map(p => ({
        player: p,
        wins: 0,
        losses: 0,
        points: 0,
        pointsFor: 0,
        pointsAgainst: 0
      }))

      for (let i = 0; i < playerList.length; i++) {
        for (let j = i + 1; j < playerList.length; j++) {
          this.matches.push({
            player1: playerList[i],
            player2: playerList[j],
            winner: null,
            round: 1,
            completed: false,
            score1: 0,
            score2: 0
          })
        }
      }

      this.matches.sort(() => Math.random() - 0.5)
  }

  getCurrentMatch() {
    if (this.currentMatchIndex < this.matches.length) {
      return this.matches[this.currentMatchIndex]
    }
    return null
  }

  reportMatchResult(winner, loser, scoreWinner, scoreLoser) {
    const match = this.matches[this.currentMatchIndex]
    if (!match) return false

    match.winner = winner
    match.completed = true
    match.score1 = match.player1 === winner ? scoreWinner : scoreLoser
    match.score2 = match.player2 === winner ? scoreWinner : scoreLoser

    if (this.type === 'roundRobin') {
      const wEntry = this.standings.find(s => s.player === winner)
      const lEntry = this.standings.find(s => s.player === loser)
      if (wEntry) {
        wEntry.wins++
        wEntry.points += 3
        wEntry.pointsFor += scoreWinner
        wEntry.pointsAgainst += scoreLoser
      }
      if (lEntry) {
        lEntry.losses++
        lEntry.pointsFor += scoreLoser
        lEntry.pointsAgainst += scoreWinner
      }
      this.standings.sort((a, b) => b.points - a.points || (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst))
    }

    return true
  }

  advanceToNextMatch() {
    this.currentMatchIndex++

    if (this.type === 'knockout') {
      const roundMatches = this.matches.filter(m => m.round === this._getCurrentRound())
      const allRoundDone = roundMatches.every(m => m.completed)

      if (allRoundDone && roundMatches.length > 1) {
        const winners = roundMatches.map(m => m.winner).filter(w => w)
        const nextRound = this._getCurrentRound() + 1

        for (let i = 0; i < winners.length; i += 2) {
          if (i + 1 < winners.length) {
            this.matches.push({
              player1: winners[i],
              player2: winners[i + 1],
              winner: null,
              round: nextRound,
              completed: false
            })
          } else {
            this.matches.push({
              player1: winners[i],
              player2: null,
              winner: winners[i],
              round: nextRound,
              completed: true,
              isBye: true
            })
          }
        }
      }

      const finalMatch = this.matches.find(m => m.round === this._getCurrentRound() && !m.completed)
      if (!finalMatch && roundMatches.length === 1 && roundMatches[0].completed) {
        this.winner = roundMatches[0].winner
        this.isActive = false
        return false
      }
    }

    if (this.currentMatchIndex >= this.matches.length) {
      if (this.type === 'roundRobin' && this.standings.length > 0) {
        this.winner = this.standings[0].player
      }
      this.isActive = false
      return false
    }

    return true
  }

  _getCurrentRound() {
    let maxRound = 1
    for (const m of this.matches) {
      if (m.round > maxRound) maxRound = m.round
    }

    const currentRoundMatches = this.matches.filter(m => m.round === maxRound && !m.completed)
    if (currentRoundMatches.length > 0) return maxRound
    return maxRound + 1
  }

  getStandings() {
    return this.standings
  }

  isTournamentOver() {
    return !this.isActive && this.winner !== null
  }
}

export function createTournament(type, players) {
  const tournament = new TournamentManager()
  if (type === 'knockout') {
    tournament.initKnockout(players)
  } else if (type === 'roundRobin') {
    tournament.initRoundRobin(players)
  }
  return tournament
}
