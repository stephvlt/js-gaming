import Phaser from 'phaser'

export default class SplashScene extends Phaser.Scene {
  constructor() {
    super('SplashScene')
  }

  preload() {
    this.load.audio('title-screen', 'assets/sounds/title-screen.mp3')
    this.load.audio('main', 'assets/sounds/main.mp3')
    this.load.audio('game-over', 'assets/sounds/game-over.mp3')
  }

  create() {
    this.createStarfield()
    
    const title = this.add.text(this.scale.width / 2, this.scale.height / 2 - 100, 'ZETA EXPEDITION', {
      fontSize: '56px',
      fill: '#00ffff',
      fontFamily: 'Courier New, monospace',
      stroke: '#ffffff',
      strokeThickness: 1,
      shadow: {
        offsetX: 0,
        offsetY: 0,
        color: '#00ffff',
        blur: 10,
        fill: true
      }
    }).setOrigin(0.5)
    
    const subtitle = this.add.text(this.scale.width / 2, this.scale.height / 2 - 50, 'BEYOND INFINITY', {
      fontSize: '32px',
      fill: '#ffaa00',
      fontFamily: 'Courier New, monospace',
      stroke: '#ffffff',
      strokeThickness: 1,
      shadow: {
        offsetX: 0,
        offsetY: 0,
        color: '#ffaa00',
        blur: 8,
        fill: true
      }
    }).setOrigin(0.5)
    
    this.createTitleBorder()
    
    const continueText = this.add.text(this.scale.width / 2, this.scale.height / 2 + 80, '[ PRESS ANY KEY TO INITIATE ]', {
      fontSize: '24px',
      fill: '#00ff00',
      fontFamily: 'Courier New, monospace',
      stroke: '#004400',
      strokeThickness: 2
    }).setOrigin(0.5)
    
    this.tweens.add({
      targets: title,
      alpha: 0.7,
      duration: 1500,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    })
    
    this.tweens.add({
      targets: continueText,
      alpha: 0.5,
      duration: 800,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    })
    
    this.tweens.add({
      targets: subtitle,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 2000,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    })

    this.input.keyboard.once('keydown', () => {
      this.scene.start('MenuScene')
    })

    this.input.once('pointerdown', () => {
      this.scene.start('MenuScene')
    })
  }
  
  createStarfield() {
    for (let i = 0; i < 100; i++) {
      const x = Phaser.Math.Between(0, this.scale.width)
      const y = Phaser.Math.Between(0, this.scale.height)
      const star = this.add.circle(x, y, Phaser.Math.Between(1, 3), 0xffffff, Phaser.Math.FloatBetween(0.3, 1))
      
      this.tweens.add({
        targets: star,
        alpha: 0.2,
        duration: Phaser.Math.Between(1000, 3000),
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 2000)
      })
    }
  }
  
  createTitleBorder() {
    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2 - 75
    const width = 600
    const height = 120
    
    const borderColor = 0x00ffff
    const borderThickness = 3
    
    const topBorder = this.add.rectangle(centerX, centerY - height/2, width, borderThickness, borderColor, 0.8)
    const bottomBorder = this.add.rectangle(centerX, centerY + height/2, width, borderThickness, borderColor, 0.8)
    const leftBorder = this.add.rectangle(centerX - width/2, centerY, borderThickness, height, borderColor, 0.8)
    const rightBorder = this.add.rectangle(centerX + width/2, centerY, borderThickness, height, borderColor, 0.8)
    
    const borders = [topBorder, bottomBorder, leftBorder, rightBorder]
    borders.forEach((border, index) => {
      this.tweens.add({
        targets: border,
        alpha: 0.3,
        duration: 1200,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        delay: index * 300
      })
    })
  }
}
