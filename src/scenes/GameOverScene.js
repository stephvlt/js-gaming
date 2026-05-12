import Phaser from 'phaser'
import KeyboardNavigation from '../utils/KeyboardNavigation.js'
import { Buttons } from '../utils/Buttons.js'

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene')
  }

  init(data) {
  }

  preload() {
    this.load.image('youdied', 'assets/images/youdied.jpeg')
    this.load.audio('game-over', 'assets/audio/game-over.mp3')
  }

  create() {
    this.sound.stopAll()
    
    const mainVolume = Number(localStorage.getItem("mainVolume")) || 100;
    const volumeEnabled = localStorage.getItem("mainVolumeEnabled") !== "false";
    const effectiveVolume = volumeEnabled ? (mainVolume / 100 * 0.5) : 0;
    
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

    const finalScore = Number(localStorage.getItem("lastScore")) || 0
    const highScore = Number(localStorage.getItem("highScore")) || 0
    const isNewRecord = finalScore > 0 && finalScore >= highScore

    this.add.text(centerX, centerY + 140, `Score: ${finalScore.toLocaleString()}`, {
      fontSize: '22px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5)

    this.add.text(centerX, centerY + 170, `Best: ${highScore.toLocaleString()}${isNewRecord ? '  ★ NEW RECORD' : ''}`, {
      fontSize: '18px',
      color: isNewRecord ? '#ffdd55' : '#aaaaaa',
      fontFamily: 'monospace'
    }).setOrigin(0.5)

    const menuOptions = [
      { text: 'Try Again', action: () => this.scene.start('GameScene') },
      { text: 'Main Menu', action: () => this.scene.start('MenuScene') }
    ]
    this.menuButtons = []
    const buttonSpacing = 60
    const startY = centerY + 220

    menuOptions.forEach((option, index) => {
      const button = new Buttons(this, centerX, startY + index * buttonSpacing, option.text, {
        fontSize: '32px',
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
    this.keyboardNav.setOnSelect((selectedItem, selectedIndex) => {
      if (selectedItem && selectedItem.options && selectedItem.options.onClick) {
        selectedItem.options.onClick()
      }
    })

    this.keyboardNav.highlightSelection()

    this.cameras.main.fadeIn(500, 0, 0, 0)
  }

  update() {
    if (this.keyboardNav) {
      this.keyboardNav.update()
    }
  }

  destroy() {
    if (this.gameOverMusic) {
      this.gameOverMusic.stop()
      this.gameOverMusic = null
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
      this.menuButtons = null
    }
    
    super.destroy()
  }
}
