import Phaser from 'phaser'
import { Buttons } from '../utils/Buttons.js'

export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene')
    this.selectedOption = 0
    this.showConfirmation = false
    this.confirmationType = null
    this.randomPhrase = ''
  }

  preload() {
    this.load.json('phrases', 'src/data/phrases.json')
  }  
  create() {
    this.selectedOption = 0
    this.showConfirmation = false
    this.confirmationType = null
    this.keyPressed = false
    
    this.children.removeAll()
    const phrasesData = this.cache.json.get('phrases')
    const pauseMessages = phrasesData.pauseMessages

    this.randomPhrase = pauseMessages[Math.floor(Math.random() * pauseMessages.length)]

    this.add.rectangle(this.scale.width / 2, this.scale.height / 2, this.scale.width, this.scale.height, 0x000000, 0.7)
    this.titleText = this.add.text(this.scale.width / 2, this.scale.height / 2 - 150, 'PAUSE', {
      fontSize: '64px',
      fontFamily: 'monospace',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5)

    this.phraseText = this.add.text(this.scale.width / 2, this.scale.height / 2 - 80, this.randomPhrase, {
      fontSize: '24px',
      fontFamily: 'monospace',
      fill: '#cccccc',
      fontStyle: 'italic',
      align: 'center',
      wordWrap: { width: 600 }
    }).setOrigin(0.5)

    this.tweens.add({
      targets: this.phraseText,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 2000,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    })

    this.mainMenuOptions = [
      { text: 'Continue', action: () => this.resumeGame() },
      { text: 'Retry Level', action: () => this.showRetryConfirmation() },
      { text: 'Return to Main Menu', action: () => this.showReturnConfirmation() }
    ]

    this.confirmationOptions = [
      { text: 'Yes', action: () => this.returnToMainMenu() },
      { text: 'No', action: () => this.hideConfirmation() }
    ]

    this.retryConfirmationOptions = [
      { text: 'Yes', action: () => this.retryLevel() },
      { text: 'No', action: () => this.hideConfirmation() }
    ]

    this.createPauseMenu()


    if (this.cursors) {
      this.input.keyboard.removeKey(this.cursors.up)
      this.input.keyboard.removeKey(this.cursors.down)
      this.input.keyboard.removeKey(this.cursors.left)
      this.input.keyboard.removeKey(this.cursors.right)
    }
    if (this.escapeKey) {
      this.input.keyboard.removeKey(this.escapeKey)
    }
    if (this.enterKey) {
      this.input.keyboard.removeKey(this.enterKey)
    }
    
    this.cursors = this.input.keyboard.createCursorKeys()
    this.escapeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER)
  }

  update() {
    if (this.showConfirmation) {
      const currentOptions = this.confirmationType === 'retry' ? this.retryConfirmationOptions : this.confirmationOptions
      if (this.cursors.left.isDown && !this.keyPressed) {
        this.keyPressed = true
        this.selectedOption = Math.max(0, this.selectedOption - 1)
        this.updateMenuHighlight()
      } else if (this.cursors.right.isDown && !this.keyPressed) {
        this.keyPressed = true
        this.selectedOption = Math.min(currentOptions.length - 1, this.selectedOption + 1)
        this.updateMenuHighlight()
      }
    } else {
      if (this.cursors.up.isDown && !this.keyPressed) {
        this.keyPressed = true
        this.selectedOption = Math.max(0, this.selectedOption - 1)
        this.updateMenuHighlight()
      } else if (this.cursors.down.isDown && !this.keyPressed) {
        this.keyPressed = true
        this.selectedOption = Math.min(this.mainMenuOptions.length - 1, this.selectedOption + 1)
        this.updateMenuHighlight()
      }
    }
    
    if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
      this.selectCurrentOption()
    } 
    
    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      if (this.showConfirmation) {
        this.hideConfirmation()
      } else {
        this.resumeGame()
      }
    }

    if (!this.cursors.up.isDown && !this.cursors.down.isDown && 
        !this.cursors.left.isDown && !this.cursors.right.isDown) {
      this.keyPressed = false
    }
  }

  createPauseMenu() {
    this.menuButtons = []
    
    this.mainMenuOptions.forEach((option, index) => {
      const y = this.scale.height / 2 + (index * 60)
      
      const button = new Buttons(this, this.scale.width / 2, y, option.text, {
        fontSize: '32px',
        color: '#ffffff',
        hoverColor: '#00ff00',
        backgroundColor: 'transparent',
        onClick: option.action
      })

      button.on('pointerover', () => {
        this.selectedOption = index
        this.updateMenuHighlight()
      })

      this.menuButtons.push(button)
    })

    this.updateMenuHighlight()
  }

  createConfirmationMenu() {
    this.menuButtons.forEach(button => button.setVisible(false))

    this.confirmationText = this.add.text(this.scale.width / 2, this.scale.height / 2 - 20, 
      'Are you sure you want to\nreturn to the main menu?', {
      fontSize: '28px',
      fontFamily: 'monospace',
      fill: '#ffff00',
      stroke: '#000000',
      strokeThickness: 2,
      align: 'center'
    }).setOrigin(0.5)

    this.confirmationButtons = []
    this.confirmationOptions.forEach((option, index) => {
      const x = this.scale.width / 2 + ((index === 0 ? -1 : 1) * 120)
      const y = this.scale.height / 2 + 80
      
      const button = new Buttons(this, x, y, option.text, {
        fontSize: '32px',
        color: '#ffffff',
        hoverColor: '#00ff00',
        backgroundColor: 'transparent',
        onClick: option.action
      })

      button.on('pointerover', () => {
        this.selectedOption = index
        this.updateMenuHighlight()
      })

      this.confirmationButtons.push(button)
    })

    this.selectedOption = 1
    this.updateMenuHighlight()
  }

  createRetryConfirmationMenu() {
    this.menuButtons.forEach(button => button.setVisible(false))

    this.confirmationText = this.add.text(this.scale.width / 2, this.scale.height / 2 - 20, 
      'Are you sure you want to\nrestart the current level?', {
      fontSize: '28px',
      fontFamily: 'monospace',
      fill: '#ffff00',
      stroke: '#000000',
      strokeThickness: 2,
      align: 'center'
    }).setOrigin(0.5)

    this.confirmationButtons = []
    this.retryConfirmationOptions.forEach((option, index) => {
      const x = this.scale.width / 2 + ((index === 0 ? -1 : 1) * 120)
      const y = this.scale.height / 2 + 80
      
      const button = new Buttons(this, x, y, option.text, {
        fontSize: '32px',
        color: '#ffffff',
        hoverColor: '#00ff00',
        backgroundColor: 'transparent',
        onClick: option.action
      })

      button.on('pointerover', () => {
        this.selectedOption = index
        this.updateMenuHighlight()
      })

      this.confirmationButtons.push(button)
    })

    this.selectedOption = 1
    this.updateMenuHighlight()
  }
  
  updateMenuHighlight() {
    if (this.showConfirmation) {
      this.confirmationButtons.forEach((button, index) => {
        if (index === this.selectedOption) {
          button.setColor('#00ff00')
          button.setScale(1.1)
        } else {
          button.setColor('#ffffff')
          button.setScale(1)
        }
      })
    } else {
      this.menuButtons.forEach((button, index) => {
        if (index === this.selectedOption) {
          button.setColor('#00ff00')
          button.setScale(1.1)
        } else {
          button.setColor('#ffffff')
          button.setScale(1)
        }
      })
    }
  }

  selectCurrentOption() {
    if (this.showConfirmation) {
      const currentOptions = this.confirmationType === 'retry' ? this.retryConfirmationOptions : this.confirmationOptions
      currentOptions[this.selectedOption].action()
    } else {
      this.mainMenuOptions[this.selectedOption].action()
    }
  }

  showReturnConfirmation() {
    this.showConfirmation = true
    this.confirmationType = 'return'
    this.createConfirmationMenu()
  }

  showRetryConfirmation() {
    this.showConfirmation = true
    this.confirmationType = 'retry'
    this.createRetryConfirmationMenu()
  }

  hideConfirmation() {
    this.showConfirmation = false
    this.confirmationType = null
    this.selectedOption = 0

    if (this.confirmationText) {
      this.confirmationText.destroy()
    }
    if (this.confirmationButtons) {
      this.confirmationButtons.forEach(button => button.destroy())
      this.confirmationButtons = []
    }

    this.menuButtons.forEach(button => button.setVisible(true))
    this.updateMenuHighlight()
  }

  resumeGame() {
    this.events.emit('resumeGame')
  }

  returnToMainMenu() {
    this.events.emit('returnToMainMenu')
  }

  retryLevel() {
    this.events.emit('retryLevel')
  }

  shutdown() {
    try {
      
      this.selectedOption = 0
      this.showConfirmation = false
      this.keyPressed = false
      
      if (this.cursors) {
        this.input.keyboard.removeKey(this.cursors.up)
        this.input.keyboard.removeKey(this.cursors.down) 
        this.input.keyboard.removeKey(this.cursors.left)
        this.input.keyboard.removeKey(this.cursors.right)
        this.cursors = null
      }
      
      if (this.escapeKey) {
        this.input.keyboard.removeKey(this.escapeKey)
        this.escapeKey = null
      }
      
      if (this.enterKey) {
        this.input.keyboard.removeKey(this.enterKey)
        this.enterKey = null
      }
      
      this.titleText = null
      this.phraseText = null
      
      if (this.menuButtons) {
        this.menuButtons.forEach(button => button.destroy())
        this.menuButtons = null
      }
      
      if (this.confirmationButtons) {
        this.confirmationButtons.forEach(button => button.destroy())
        this.confirmationButtons = null
      }
      
      this.confirmationText = null
      this.mainMenuOptions = null
      this.confirmationOptions = null
      
    } catch (error) {
    }
  }
}
