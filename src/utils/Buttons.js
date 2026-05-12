import Phaser from 'phaser'

export class Buttons extends Phaser.GameObjects.Container {
  constructor(scene, x, y, text, options = {}) {
    super(scene, x, y)
    
    this.scene = scene
    this.isDestroyed = false
    
    const defaultOptions = {
      fontSize: '24px',
      color: '#ffffff',
      hoverColor: '#ffff00',
      backgroundColor: '#00000055',
      padding: { x: 10, y: 5 },
      onClick: null,
      onCleanup: null
    }
    
    this.options = { ...defaultOptions, ...options }
  
    this.buttonText = scene.add.text(0, 0, text, {
      fontSize: this.options.fontSize,
      color: this.options.color,
      backgroundColor: this.options.backgroundColor,
      padding: this.options.padding
    }).setOrigin(0.5, 0.5)
    
    this.add(this.buttonText)
    
    this.setSize(this.buttonText.width, this.buttonText.height)
    this.setInteractive({ useHandCursor: true })
    
    this.setupEventHandlers()
    
    scene.add.existing(this)
  }

  setupEventHandlers() {
    this.on('pointerover', () => {
      if (!this.isDestroyed) {
        this.buttonText.setStyle({ color: this.options.hoverColor })
      }
    })
    
    this.on('pointerout', () => {
      if (!this.isDestroyed) {
        this.buttonText.setStyle({ color: this.options.color })
      }
    })
    
    this.on('pointerdown', () => {
      if (!this.isDestroyed && this.options.onClick) {
        this.options.onClick()
      }
    })
  }
  
  setText(newText) {
    if (!this.isDestroyed && this.buttonText) {
      this.buttonText.setText(newText)
      this.setSize(this.buttonText.width, this.buttonText.height)
    }
  }
  
  setColor(color) {
    if (!this.isDestroyed && this.buttonText) {
      this.options.color = color
      this.buttonText.setStyle({ color: color })
    }
  }
  
  destroy() {
    if (this.isDestroyed) return
    
    this.isDestroyed = true
    
    if (this.options.onCleanup) {
      this.options.onCleanup()
    }
    
    this.buttonText = null
    this.options = null
    
    super.destroy()
  }
}

export function addBackButton(scene, targetScene = 'MenuScene', cleanupCallback = null) {
  const backAction = () => {
    if (cleanupCallback) {
      cleanupCallback()
    } else {
      scene.scene.start(targetScene)
    }
  }

  const backButton = new Buttons(scene, 40, 40, '← Back [Press Backspace]', {
    onClick: backAction
  })

  backButton.buttonText.setOrigin(0, 0)
  
  const textBounds = backButton.buttonText.getBounds()
  backButton.setSize(textBounds.width, textBounds.height)
  backButton.setInteractive({ 
    useHandCursor: true,
    hitArea: new Phaser.Geom.Rectangle(0, 0, textBounds.width, textBounds.height),
    hitAreaCallback: Phaser.Geom.Rectangle.Contains
  })

  if (scene.keyboardNavigation && scene.keyboardNavigation.setOnBackspace) {
    scene.keyboardNavigation.setOnBackspace(backAction)
  }

  return backButton
}
