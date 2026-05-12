import Phaser from 'phaser'

export default class PowerUp extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, powerUpType) {
    if (!powerUpType || !['health', 'fireRate', 'freeze'].includes(powerUpType)) {
      console.warn(`Invalid powerUpType: ${powerUpType}, defaulting to 'health'`)
      powerUpType = 'health'
    }
    
    let texture
    if (powerUpType === 'fireRate') {
      texture = 'fire'
    } else if (powerUpType === 'freeze') {
      texture = 'snowflake'
    } else {
      texture = 'heart'
    }
    
    super(scene, x, y, texture)
    
    scene.add.existing(this)
    scene.physics.add.existing(this)
    
    this.scene = scene
    this.powerUpType = powerUpType
    this.collected = false
    
    if (powerUpType === 'fireRate') {
      this.setScale(0.08).setTint(0xffffff)
    } else if (powerUpType === 'freeze') {
      this.setScale(0.08).setTint(0xffffff)
    } else {
      this.setScale(0.004)
    }
    
    this.body.setSize(8, 8)
    this.body.setCollideWorldBounds(false)
    this.body.setVelocity(0, 20)
    
    this.spawnTime = this.scene.time.now
    this.lifetime = 8000
    
    this.startVisualEffects()
  }
  
  startVisualEffects() {
    if (!this.scene || !this.scene.tweens) return
    
    this.scene.tweens.add({
      targets: this,
      y: this.y - 10,
      duration: 1500,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    })
    
    const baseScale = this.powerUpType === 'fireRate' ? 0.08 : 0.004
    this.scene.tweens.add({
      targets: this,
      scaleX: baseScale * 1.3,
      scaleY: baseScale * 1.3,
      duration: 1000,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    })
  }
  
  update(time, delta) {
    if (!this.scene || !this.scene.scale) return
    
    if (time - this.spawnTime > this.lifetime) {
      this.destroy()
      return
    }
    
    if (this.y > this.scene.scale.height + 50) {
      this.destroy()
    }
  }
  
  collect(player) {
    if (this.collected) {
      return false
    }
    this.collected = true
    
    let wasEffective = false
    
    if (this.powerUpType === 'health') {
      wasEffective = this.applyHealthEffect(player)
    } else if (this.powerUpType === 'fireRate') {
      wasEffective = this.applyFireRateEffect(player)
    } else if (this.powerUpType === 'freeze') {
      wasEffective = this.applyFreezeEffect(player)
    }
    
    this.createCollectionEffect()
    
    if (this.scene && this.scene.events) {
      this.scene.events.emit('powerUpCollected', {
        type: this.powerUpType,
        player: player,
        wasEffective: wasEffective
      })
    }
    
    this.destroy()
    return true
  }
  
  applyHealthEffect(player) {
    const needsHealing = player.currentHealth < player.maxHealth
    
    if (needsHealing) {
      const oldHealth = player.currentHealth
      const healResult = player.heal(1)
      const actualHealing = player.currentHealth - oldHealth
      
      if (this.scene && this.scene.displayMessage) {
        this.scene.displayMessage(`+${actualHealing} Health!`, {
          fontSize: '18px',
          fill: '#00ff00',
          duration: 2000
        })
      }
      
      return true
    } else {
      if (this.scene && this.scene.displayMessage) {
        this.scene.displayMessage('Health Full!', {
          fontSize: '16px',
          fill: '#ffaa00',
          duration: 1500
        })
      }
      
      return false
    }
  }
  
  applyFreezeEffect(player) {
    player.freezeShotChance = player.freezeShotChance || 0
    
    const MAX_FREEZE_CHANCE = 1
    const FREEZE_INCREMENT = 0.25
    
    if (player.freezeShotChance < MAX_FREEZE_CHANCE) {
      player.freezeShotChance = Math.min(player.freezeShotChance + FREEZE_INCREMENT, MAX_FREEZE_CHANCE)
      const percentChance = Math.round(player.freezeShotChance * 100)
      
      if (this.scene && this.scene.displayMessage) {
        this.scene.displayMessage(`Freeze Shots! (${percentChance}%)`, {
          fontSize: '18px',
          fill: '#88ddff',
          duration: 2000
        })
      }
      
      return true
    } else {
      if (this.scene && this.scene.displayMessage) {
        this.scene.displayMessage('Max Freeze Power!', {
          fontSize: '16px',
          fill: '#ffaa00',
          duration: 1500
        })
      }
      
      return false
    }
  }

  applyFireRateEffect(player) {
    const MIN_FIRE_RATE = 40
    
    if (player.fireRate > MIN_FIRE_RATE) {
      player.fireRate = Math.max(player.fireRate - 25, MIN_FIRE_RATE)
      
      if (this.scene && this.scene.displayMessage) {
        this.scene.displayMessage('Faster Fire!', {
          fontSize: '18px',
          fill: '#00ffff',
          duration: 2000
        })
      }
      
      return true
    } else {
      if (this.scene && this.scene.displayMessage) {
        this.scene.displayMessage('Max Fire Rate!', {
          fontSize: '16px',
          fill: '#ffaa00',
          duration: 1500
        })
      }
      
      return false
    }
  }
  
  createCollectionEffect() {
    if (!this.scene || !this.scene.add || !this.scene.tweens) return
    
    const colors = {
      fireRate: 0x00ffff,
      freeze: 0x88ddff,
      health: 0xffff00
    }
    
    const sparkleColor = colors[this.powerUpType] || colors.health
    const sparkle = this.scene.add.circle(this.x, this.y, 15, sparkleColor, 0.8)
    
    this.scene.tweens.add({
      targets: sparkle,
      alpha: 0,
      scale: 2,
      duration: 300,
      ease: 'Power2',
      onComplete: () => sparkle.destroy()
    })
    
    const textConfig = {
      fireRate: { text: '⚡', fill: '#00ffff', fontSize: '20px' },
      freeze: { text: '❄️', fill: '#88ddff', fontSize: '20px' },
      health: { text: '+1 ❤️', fill: '#ff6b6b', fontSize: '16px' }
    }
    
    const config = textConfig[this.powerUpType] || textConfig.health
    const floatingText = this.scene.add.text(this.x, this.y, config.text, {
      fontSize: config.fontSize,
      fill: config.fill,
      fontFamily: 'monospace',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5)
    
    this.scene.tweens.add({
      targets: floatingText,
      y: floatingText.y - 30,
      alpha: 0,
      duration: 1000,
      ease: 'Power2',
      onComplete: () => floatingText.destroy()
    })
  }
  
  destroy() {
    if (this.scene?.tweens?.killTweensOf) {
      this.scene.tweens.killTweensOf(this)
    }
    
    super.destroy()
  }
}
