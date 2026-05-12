import Phaser from 'phaser'
import { Buttons, addBackButton } from '../utils/Buttons.js'
import KeyboardNavigation from '../utils/KeyboardNavigation.js'
import { loadScores, clearScores } from '../utils/ScoreStorage.js'

const MAX_DISPLAYED = 20

export default class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super('LeaderboardScene')
    this.menuButtons = []
    this.entryTexts = []
    this.keyboardNavigation = null
    this.backButton = null
    this.clearButton = null
    this.starfield = null
    this.confirmingClear = false
    this.confirmTimer = null
  }

  create() {
    this.menuButtons = []
    this.entryTexts = []
    this.confirmingClear = false

    this.sound.stopAll()

    const mainVolume = Number(localStorage.getItem("mainVolume")) || 100
    const volumeEnabled = localStorage.getItem("mainVolumeEnabled") !== "false"
    const effectiveVolume = volumeEnabled ? (mainVolume / 100 * 0.5) : 0

    this.titleMusic = this.sound.add('title-screen', {
      volume: effectiveVolume,
      loop: true
    })

    if (this.titleMusic) {
      this.titleMusic.play()
    }

    if (this.textures.exists('starfield')) {
      this.starfield = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, 'starfield').setOrigin(0, 0)
    } else {
      this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x0a0520).setOrigin(0, 0)
    }

    const centerX = this.scale.width / 2

    this.add.text(centerX, 70, '🏆 LEADERBOARD 🏆', {
      fontSize: '42px',
      color: '#ffd700',
      fontFamily: 'monospace',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5)

    this.renderScores()

    this.clearButton = new Buttons(this, centerX, this.scale.height - 60, 'Clear All Scores', {
      fontSize: '20px',
      color: '#ff8888',
      hoverColor: '#ff0000',
      backgroundColor: 'transparent',
      onClick: () => this.handleClearAll()
    })

    this.menuButtons.push(this.clearButton)

    this.clearButton.on('pointerover', () => {
      if (this.keyboardNavigation) {
        this.keyboardNavigation.setSelectedIndex(0)
      }
    })

    this.keyboardNavigation = new KeyboardNavigation(this, this.menuButtons, {
      selectedColor: '#ff0000',
      defaultColor: '#ff8888'
    })

    this.keyboardNavigation.setOnSelect((item) => {
      if (item && item.options && item.options.onClick) {
        item.options.onClick()
      }
    })

    this.keyboardNavigation.highlightSelection()

    this.backButton = addBackButton(this, 'MenuScene')
  }

  renderScores() {
    this.entryTexts.forEach(t => {
      if (t && t.destroy) t.destroy()
    })
    this.entryTexts = []

    const scores = loadScores()
    const centerX = this.scale.width / 2
    const startY = 140

    const header = this.add.text(centerX, startY, ' #    PSEUDO          SCORE      RESULT      DATE', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#aaaaaa'
    }).setOrigin(0.5)
    this.entryTexts.push(header)

    const separator = this.add.text(centerX, startY + 20, '────────────────────────────────────────────────────────────', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#4a3b5c'
    }).setOrigin(0.5)
    this.entryTexts.push(separator)

    if (scores.length === 0) {
      const empty = this.add.text(centerX, startY + 80, 'No scores yet.\nPlay a game to get on the board!', {
        fontSize: '22px',
        fontFamily: 'monospace',
        color: '#888888',
        align: 'center'
      }).setOrigin(0.5)
      this.entryTexts.push(empty)
      return
    }

    const top = scores.slice(0, MAX_DISPLAYED)

    top.forEach((entry, index) => {
      const y = startY + 45 + index * 24
      const rank = `${(index + 1).toString().padStart(2, ' ')}.`
      const pseudo = (entry.pseudo || 'Anonymous').padEnd(14, ' ').slice(0, 14)
      const score = (Number(entry.score) || 0).toLocaleString().padStart(8, ' ')
      const result = entry.result === 'victory' ? '🏆 WIN   ' : '💀 DEFEAT'
      const date = new Date(entry.date || Date.now()).toLocaleDateString()

      const line = ` ${rank}  ${pseudo}  ${score}    ${result}   ${date}`

      let color = '#ffffff'
      if (index === 0) color = '#ffd700'
      else if (index === 1) color = '#c0c0c0'
      else if (index === 2) color = '#cd7f32'

      const text = this.add.text(centerX, y, line, {
        fontSize: '16px',
        fontFamily: 'monospace',
        color: color
      }).setOrigin(0.5)

      this.entryTexts.push(text)
    })
  }

  handleClearAll() {
    if (this.confirmingClear) {
      clearScores()
      this.confirmingClear = false
      if (this.confirmTimer) {
        this.confirmTimer.remove()
        this.confirmTimer = null
      }
      if (this.clearButton && !this.clearButton.isDestroyed) {
        this.clearButton.setText('Clear All Scores')
        this.clearButton.setColor('#ff8888')
      }
      this.renderScores()
      return
    }

    this.confirmingClear = true
    if (this.clearButton && !this.clearButton.isDestroyed) {
      this.clearButton.setText('Press ENTER again to confirm')
      this.clearButton.setColor('#ffff00')
    }

    this.confirmTimer = this.time.delayedCall(3000, () => {
      this.confirmingClear = false
      this.confirmTimer = null
      if (this.clearButton && !this.clearButton.isDestroyed) {
        this.clearButton.setText('Clear All Scores')
        this.clearButton.setColor('#ff8888')
      }
    })
  }

  update() {
    if (this.keyboardNavigation) {
      this.keyboardNavigation.update()
    }

    if (this.starfield) {
      this.starfield.tilePositionY -= 0.5
    }
  }

  shutdown() {
    if (this.titleMusic) {
      this.titleMusic.stop()
      this.titleMusic = null
    }

    if (this.keyboardNavigation) {
      this.keyboardNavigation.destroy()
      this.keyboardNavigation = null
    }

    if (this.backButton) {
      this.backButton.destroy()
      this.backButton = null
    }

    this.menuButtons.forEach(button => {
      if (button && !button.isDestroyed) button.destroy()
    })
    this.menuButtons = []

    this.entryTexts.forEach(text => {
      if (text && text.destroy) text.destroy()
    })
    this.entryTexts = []

    if (this.starfield) {
      this.starfield.destroy()
      this.starfield = null
    }

    if (this.confirmTimer) {
      this.confirmTimer.remove()
      this.confirmTimer = null
    }
  }
}
