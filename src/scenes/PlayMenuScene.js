import Phaser from 'phaser'
import { addBackButton, Buttons } from '../utils/Buttons.js'
import KeyboardNavigation from '../utils/KeyboardNavigation.js'

export default class PlayMenuScene extends Phaser.Scene {
  constructor() {
    super('PlayMenuScene')
    this.menuButtons = []
    this.keyboardNavigation = null
    this.backButton = null
  }

  create() {
    this.sound.stopAll()
    
    const mainVolume = Number(localStorage.getItem("mainVolume")) || 100;
    const volumeEnabled = localStorage.getItem("mainVolumeEnabled") !== "false";
    const effectiveVolume = volumeEnabled ? (mainVolume / 100 * 0.5) : 0;
    
    this.titleMusic = this.sound.add('title-screen', { 
      volume: effectiveVolume, 
      loop: true 
    })
    
    if (this.titleMusic) {
      this.titleMusic.play()
    }

    this.menuButtons = []
    
    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2

    this.add.text(centerX, 100, 'PLAY', {
      fontSize: '42px',
      color: '#ffffff'
    }).setOrigin(0.5)

    const options = [
      { text: 'New Game', action: () => this.handleMenuSelection('New Game') }
    ]
    const spacing = 60

    options.forEach((option, index) => {
      const button = new Buttons(this, centerX, centerY + index * spacing, option.text, {
        fontSize: '28px',
        color: '#ffffff',
        hoverColor: '#00ffff',
        backgroundColor: 'transparent',
        onClick: option.action
      })

      this.menuButtons.push(button)

      button.on('pointerover', () => {
        if (this.keyboardNavigation) {
          this.keyboardNavigation.setSelectedIndex(index)
        }
      })
    })

    this.setupKeyboardNavigation()
    
    this.backButton = addBackButton(this, 'MenuScene', () => this.cleanupAndGoToMenu())
  }

  setupKeyboardNavigation() {
    this.keyboardNavigation = new KeyboardNavigation(this, this.menuButtons, {
      selectedColor: "#00ffff",
      defaultColor: "#ffffff"
    })
  
    this.keyboardNavigation.setOnSelect((item, index) => {
      if (item && item.options && item.options.onClick) {
        item.options.onClick()
      }
    })

    this.keyboardNavigation.highlightSelection()
  }

  cleanupAndGoToMenu() {
    if (this.keyboardNavigation) {
      this.keyboardNavigation.destroy()
      this.keyboardNavigation = null
    }
    
    if (this.backButton) {
      this.backButton.destroy()
      this.backButton = null
    }
    
    if (this.menuButtons) {
      this.menuButtons.forEach(button => {
        if (button && !button.isDestroyed) {
          button.destroy()
        }
      })
      this.menuButtons = []
    }
    
    if (this.messageStack) {
      this.messageStack.forEach(msg => {
        if (msg && msg.destroy) {
          msg.destroy()
        }
      })
      this.messageStack = []
    }
    
    this.scene.start('MenuScene')
  }

  handleMenuSelection(option) {
    switch (option) {
      case 'New Game':
        this.scene.start('GameScene')
        break
    }
  }

  update() {
    if (this.keyboardNavigation) {
      this.keyboardNavigation.update()
    }
  }

  showMessage(msg) {
  if (!this.messageStack) this.messageStack = []

  const baseY = this.scale.height - 60
  const offset = this.messageStack.length * -30

  const msgText = this.add.text(this.scale.width / 2, baseY + offset, msg, {
    fontSize: '18px',
    color: '#aaa'
  }).setOrigin(0.5)

  this.messageStack.push(msgText)

  this.time.delayedCall(3000, () => {
    msgText.destroy()
    this.messageStack = this.messageStack.filter(t => t !== msgText)
    this.realignMessages()
  })
}

realignMessages() {
  const baseY = this.scale.height - 60
  this.messageStack.forEach((text, index) => {
    text.setY(baseY - index * 30)
  })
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
    
    this.menuTexts = []
    
    if (this.messageStack) {
      this.messageStack.forEach(msg => {
        if (msg && msg.destroy) {
          msg.destroy()
        }
      })
      this.messageStack = []
    }
  }}
