import Phaser from 'phaser'
import KeyboardNavigation from '../utils/KeyboardNavigation.js'
import { Buttons } from '../utils/Buttons.js'
import NameInput from '../utils/NameInput.js'
import { saveScore, getLastPseudo, setLastPseudo, sanitizePseudo, getMaxPseudoLength } from '../utils/ScoreStorage.js'

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene')
    this.menuButtons = []
    this.keyboardNav = null
    this.nameInput = null
    this.gameOverMusic = null
    this.scoreSaved = false
    this.promptElements = []
    this.scoreElements = []
  }

  init(data) {
    this.scoreSaved = false
    this.menuButtons = []
    this.promptElements = []
    this.scoreElements = []
  }

  preload() {
    this.load.image('youdied', 'assets/images/youdied.jpeg')
    this.load.audio('game-over', 'assets/audio/game-over.mp3')
  }

  create() {
    this.sound.stopAll()

    const mainVolume = Number(localStorage.getItem("mainVolume")) || 100
    const volumeEnabled = localStorage.getItem("mainVolumeEnabled") !== "false"
    const effectiveVolume = volumeEnabled ? (mainVolume / 100 * 0.5) : 0

    this.gameOverMusic = this.sound.add('game-over', {
      volume: effectiveVolume,
      loop: false
    })
    this.gameOverMusic.play()

    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2

    this.add.rectangle(centerX, centerY, this.scale.width, this.scale.height, 0x000000, 0.8)

    const youDiedImage = this.add.image(centerX, centerY - 150, 'youdied')
    youDiedImage.setOrigin(0.5)
    youDiedImage.setScale(0.3)

    this.add.text(centerX, centerY + 100, 'GAME OVER', {
      fontSize: '32px',
      color: '#ff0000',
      fontStyle: 'bold'
    }).setOrigin(0.5)

    this.cameras.main.fadeIn(500, 0, 0, 0)

    this.showNamePrompt()
  }

  showNamePrompt() {
    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2
    const promptY = centerY + 170

    const promptLabel = this.add.text(centerX, promptY - 50, 'Enter your name to save your score', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5)
    this.promptElements.push(promptLabel)

    this.nameInput = new NameInput(this, centerX, promptY, {
      maxLength: getMaxPseudoLength(),
      initialValue: getLastPseudo(),
      onSubmit: (value) => this.handleNameSubmit(value),
      onCancel: () => this.handleNameSubmit('')
    })
  }

  handleNameSubmit(rawValue) {
    if (this.scoreSaved) return
    this.scoreSaved = true

    const pseudo = sanitizePseudo(rawValue)
    const finalScore = Number(localStorage.getItem('lastScore')) || 0

    saveScore({
      pseudo: pseudo,
      score: finalScore,
      result: 'defeat'
    })

    if (rawValue && rawValue.trim().length > 0) {
      setLastPseudo(rawValue)
    }

    if (this.nameInput) {
      this.nameInput.destroy()
      this.nameInput = null
    }

    this.promptElements.forEach(el => {
      if (el && el.destroy) el.destroy()
    })
    this.promptElements = []

    this.showResults(pseudo, finalScore)
  }

  showResults(pseudo, finalScore) {
    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2

    const highScore = Number(localStorage.getItem('highScore')) || 0
    const isNewRecord = localStorage.getItem('lastScoreIsNewRecord') === 'true' && finalScore > 0

    const pseudoText = this.add.text(centerX, centerY + 140, `Saved as: ${pseudo}`, {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5)
    this.scoreElements.push(pseudoText)

    const scoreText = this.add.text(centerX, centerY + 170, `Score: ${finalScore.toLocaleString()}`, {
      fontSize: '22px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5)
    this.scoreElements.push(scoreText)

    const bestText = this.add.text(centerX, centerY + 200, `Best: ${highScore.toLocaleString()}${isNewRecord ? '  ★ NEW RECORD' : ''}`, {
      fontSize: '18px',
      color: isNewRecord ? '#ffdd55' : '#aaaaaa',
      fontFamily: 'monospace'
    }).setOrigin(0.5)
    this.scoreElements.push(bestText)

    this.showMenu()
  }

  showMenu() {
    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2

    const menuOptions = [
      { text: 'Try Again', action: () => this.scene.start('GameScene') },
      { text: 'Leaderboard', action: () => this.scene.start('LeaderboardScene') },
      { text: 'Main Menu', action: () => this.scene.start('MenuScene') }
    ]

    this.menuButtons = []
    const buttonSpacing = 50
    const startY = centerY + 250

    menuOptions.forEach((option, index) => {
      const button = new Buttons(this, centerX, startY + index * buttonSpacing, option.text, {
        fontSize: '28px',
        color: '#ffffff',
        hoverColor: '#ffff00',
        backgroundColor: 'transparent',
        onClick: option.action
      })

      this.menuButtons.push(button)

      button.on('pointerover', () => {
        if (this.keyboardNav) {
          this.keyboardNav.setSelectedIndex(index)
        }
      })
    })

    this.keyboardNav = new KeyboardNavigation(this, this.menuButtons)
    this.keyboardNav.setOnSelect((selectedItem) => {
      if (selectedItem && selectedItem.options && selectedItem.options.onClick) {
        selectedItem.options.onClick()
      }
    })

    this.keyboardNav.highlightSelection()
  }

  update() {
    if (this.keyboardNav) {
      this.keyboardNav.update()
    }
  }

  shutdown() {
    if (this.gameOverMusic) {
      this.gameOverMusic.stop()
      this.gameOverMusic = null
    }

    if (this.nameInput) {
      this.nameInput.destroy()
      this.nameInput = null
    }

    if (this.keyboardNav) {
      this.keyboardNav.destroy()
      this.keyboardNav = null
    }

    if (this.menuButtons) {
      this.menuButtons.forEach(button => {
        if (button && !button.isDestroyed) {
          button.destroy()
        }
      })
      this.menuButtons = []
    }

    this.promptElements.forEach(el => {
      if (el && el.destroy) el.destroy()
    })
    this.promptElements = []

    this.scoreElements.forEach(el => {
      if (el && el.destroy) el.destroy()
    })
    this.scoreElements = []
  }
}
