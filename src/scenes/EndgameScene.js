import Phaser from 'phaser'
import KeyboardNavigation from '../utils/KeyboardNavigation.js'
import { Buttons } from '../utils/Buttons.js'
import NameInput from '../utils/NameInput.js'
import { saveScore, getLastPseudo, setLastPseudo, sanitizePseudo, getMaxPseudoLength } from '../utils/ScoreStorage.js'

export default class EndgameScene extends Phaser.Scene {
  constructor() {
    super('EndgameScene')
  }

  init(data) {
    this.animationPlayed = false
    this.scoreSaved = false
    this.menuButtons = []
    this.promptElements = []
    this.statsText = null
    this.nameInput = null
    this.keyboardNav = null
  }

  preload() {
  }

  create() {
    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2

    const bg = this.add.rectangle(centerX, centerY, this.scale.width, this.scale.height, 0x000033)

    this.createVictoryParticles()

    const victoryTitle = this.add.text(centerX, centerY - 200, 'VICTORY!', {
      fontSize: '72px',
      color: '#FFD700',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
      shadow: {
        offsetX: 4,
        offsetY: 4,
        color: '#000000',
        blur: 8,
        fill: true
      }
    }).setOrigin(0.5).setAlpha(0)

    const subtitle = this.add.text(centerX, centerY - 120, 'You have conquered all challenges!', {
      fontSize: '32px',
      color: '#FFFFFF',
      fontStyle: 'italic',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5).setAlpha(0)

    const congratsText = this.add.text(centerX, centerY - 40, 'Congratulations, Hero!\nYou have successfully defeated all enemies\nand completed the ultimate challenge!', {
      fontSize: '24px',
      color: '#CCCCCC',
      align: 'center',
      lineSpacing: 8
    }).setOrigin(0.5).setAlpha(0)

    this.playEntranceAnimation(victoryTitle, subtitle, congratsText)

    this.createVictoryEffects()

    this.time.delayedCall(2000, () => {
      this.showNamePrompt()
    })
  }

  showNamePrompt() {
    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2
    const promptY = centerY + 80

    const promptLabel = this.add.text(centerX, promptY - 50, 'Enter your name, Hero, to engrave your victory!', {
      fontSize: '20px',
      color: '#FFD700',
      fontFamily: 'monospace',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5).setAlpha(0)
    this.promptElements.push(promptLabel)

    this.tweens.add({
      targets: promptLabel,
      alpha: 1,
      duration: 400,
      ease: 'Power2.easeOut'
    })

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
      result: 'victory'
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

    this.showStatsAndMenu(pseudo, finalScore)
  }

  showStatsAndMenu(pseudo, finalScore) {
    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2

    const highScore = Number(localStorage.getItem('highScore')) || 0
    const isNewRecord = localStorage.getItem('lastScoreIsNewRecord') === 'true' && finalScore > 0

    const recordLine = isNewRecord ? '\n★ NEW RECORD ★' : ''
    this.statsText = this.add.text(
      centerX,
      centerY + 60,
      `Hero: ${pseudo}\nMission Status: COMPLETE\nFinal Score: ${finalScore.toLocaleString()}\nBest Score: ${highScore.toLocaleString()}${recordLine}`,
      {
        fontSize: '20px',
        color: isNewRecord ? '#FFD700' : '#00FF00',
        align: 'center',
        fontFamily: 'monospace',
        lineSpacing: 5
      }
    ).setOrigin(0.5).setAlpha(0)

    this.tweens.add({
      targets: this.statsText,
      alpha: 1,
      duration: 600,
      ease: 'Power2.easeOut'
    })

    const menuOptions = [
      { text: 'Play Again', action: () => this.scene.start('GameScene') },
      { text: 'Leaderboard', action: () => this.scene.start('LeaderboardScene') },
      { text: 'Main Menu', action: () => this.scene.start('MenuScene') }
    ]

    this.menuButtons = []
    const buttonSpacing = 60
    const startY = centerY + 220

    menuOptions.forEach((option, index) => {
      const button = new Buttons(this, centerX, startY + index * buttonSpacing, option.text, {
        fontSize: '28px',
        color: '#ffffff',
        hoverColor: '#ffff00',
        backgroundColor: 0x004400,
        hoverBackgroundColor: 0x006600,
        padding: { x: 20, y: 10 },
        onClick: option.action
      })

      this.menuButtons.push(button)
      button.setAlpha(0)
    })

    this.keyboardNav = new KeyboardNavigation(this, this.menuButtons)
    this.keyboardNav.setOnSelect((selectedItem) => {
      if (selectedItem && selectedItem.options && selectedItem.options.onClick) {
        selectedItem.options.onClick()
      }
    })

    this.menuButtons.forEach((button, index) => {
      button.on('pointerover', () => {
        if (this.keyboardNav) {
          this.keyboardNav.setSelectedIndex(index)
        }
      })
    })

    this.keyboardNav.highlightSelection()

    this.menuButtons.forEach((button, index) => {
      this.time.delayedCall(index * 200, () => {
        this.tweens.add({
          targets: button,
          alpha: 1,
          y: button.y - 10,
          duration: 400,
          ease: 'Back.easeOut'
        })
      })
    })
  }

  createVictoryParticles() {
    this.createSimpleParticles()
  }

  createSimpleParticles() {
    for (let i = 0; i < 30; i++) {
      const x = Phaser.Math.Between(0, this.scale.width)
      const y = Phaser.Math.Between(-200, -50)

      const particle = this.add.circle(x, y, 3, Phaser.Math.RND.pick([0xFFD700, 0xFFA500, 0xFFFF00]))
      particle.setAlpha(0.8)

      this.tweens.add({
        targets: particle,
        y: this.scale.height + 100,
        alpha: 0,
        duration: Phaser.Math.Between(3000, 6000),
        ease: 'Linear',
        onComplete: () => particle.destroy()
      })

      this.tweens.add({
        targets: particle,
        x: particle.x + Phaser.Math.Between(-50, 50),
        duration: Phaser.Math.Between(2000, 4000),
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1
      })
    }

    this.time.addEvent({
      delay: 500,
      callback: () => {
        if (this.scene.isActive()) {
          for (let i = 0; i < 5; i++) {
            const x = Phaser.Math.Between(0, this.scale.width)
            const y = -50

            const particle = this.add.circle(x, y, 2, Phaser.Math.RND.pick([0xFFD700, 0xFFA500, 0xFFFF00]))
            particle.setAlpha(0.6)

            this.tweens.add({
              targets: particle,
              y: this.scale.height + 50,
              alpha: 0,
              duration: 4000,
              ease: 'Linear',
              onComplete: () => particle.destroy()
            })
          }
        }
      },
      repeat: 10
    })
  }

  createVictoryEffects() {
    this.cameras.main.flash(2000, 255, 255, 255, false, (camera, progress) => {
      if (progress === 1) {
        this.cameras.main.flash(1000, 255, 215, 0, false)
      }
    })

    this.cameras.main.shake(500, 0.005)
  }

  playEntranceAnimation(title, subtitle, congratsText) {
    this.tweens.add({
      targets: title,
      alpha: 1,
      scaleX: { from: 0.5, to: 1.2 },
      scaleY: { from: 0.5, to: 1.2 },
      duration: 800,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: title,
          scaleX: 1,
          scaleY: 1,
          duration: 200,
          ease: 'Power2.easeOut'
        })
      }
    })

    this.time.delayedCall(500, () => {
      this.tweens.add({
        targets: subtitle,
        alpha: 1,
        y: subtitle.y + 10,
        duration: 600,
        ease: 'Power2.easeOut'
      })
    })

    this.time.delayedCall(1000, () => {
      this.tweens.add({
        targets: congratsText,
        alpha: 1,
        duration: 800,
        ease: 'Power2.easeOut'
      })
    })
  }

  update() {
    if (this.keyboardNav) {
      this.keyboardNav.update()
    }
  }

  shutdown() {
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

    if (this.statsText && this.statsText.destroy) {
      this.statsText.destroy()
      this.statsText = null
    }
  }
}
