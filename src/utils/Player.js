import Phaser from 'phaser'

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'spaceship')
    
    scene.add.existing(this)
    scene.physics.add.existing(this)
    
    this.scene = scene
    this.setScale(1)

    this.body.setMass(1)
    
    this.maxHealth = 3
    this.currentHealth = this.maxHealth
    this.isInvulnerable = false
    this.invulnerabilityDuration = 1000
    
    this.speed = 400
    
    this.fireRate = 150
    this.lastFired = 0
    this.bulletDamage = 1
    this.bulletSpeed = 400
    this.bulletRange = this.scene.scale.height
    this.spaceHeld = false
    this.freezeShotChance = 0
    
    this.debugMode = false
    this.godMode = false
    this.gKeyPressed = false
    this.debugIndicator = null
    
    this.isPlayer = true
    this.playerType = 'Player'
    
    this.takeDamage = this.takeDamage.bind(this)
    this.heal = this.heal.bind(this)
  }
  
  takeDamage(amount = 1) {
    if (this.godMode || this.isInvulnerable || this.currentHealth <= 0) return false
    
    this.currentHealth -= amount
    
    if (this.currentHealth <= 0) {
      this.die()
      return true
    }
    
    this.startInvulnerability()
    return false
  }
  
  heal(amount = 1) {
    if (this.currentHealth >= this.maxHealth) return false
    
    this.currentHealth = Math.min(this.currentHealth + amount, this.maxHealth)
    return true
  }
  
  startInvulnerability() {
    this.isInvulnerable = true
    this.setTint(0xff0000)

    this.scene.tweens.add({
      targets: this,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: Math.floor(this.invulnerabilityDuration / 200)
    })
    
    this.scene.time.delayedCall(this.invulnerabilityDuration, () => {
      this.isInvulnerable = false
      this.setAlpha(1)
      
      if (this.godMode) {
        this.setTint(0xffd700)
      } else {
        this.clearTint()
      }
    })
  }
  
  handleMovement(cursors) {
    this.setVelocity(0)
    
    const gameAreaWidth = this.scene.gameAreaWidth || this.scene.scale.width * 0.8
    const playerWidth = this.displayWidth
    const playerHeight = this.displayHeight
    
    if (cursors.left.isDown) {
      this.setVelocityX(-this.speed)
    } else if (cursors.right.isDown) {
      this.setVelocityX(this.speed)
    }
    
    if (cursors.up.isDown) {
      this.setVelocityY(-this.speed)
    } else if (cursors.down.isDown) {
      this.setVelocityY(this.speed)
    }
    
    this.x = Phaser.Math.Clamp(this.x, playerWidth / 2, gameAreaWidth - playerWidth / 2)
    this.y = Phaser.Math.Clamp(this.y, playerHeight / 2, this.scene.scale.height - playerHeight / 2)
  }
  
  handleShooting(spacebar, time, bulletsGroup) {
    if (spacebar.isDown) {
      if (!this.spaceHeld) {
        this.fireBullet(time, bulletsGroup)
        this.spaceHeld = true
      } else if (time > this.lastFired + this.fireRate) {
        this.fireBullet(time, bulletsGroup)
      }
    } else {
      this.spaceHeld = false
    }
  }
  
  fireBullet(time, bulletsGroup) {
    if (time < this.lastFired + this.fireRate) return
    
    const bullet = bulletsGroup.create(this.x, this.y - 20, 'bullet')
    bullet.setVelocityY(-this.bulletSpeed)

    bullet.setSize(18, 36)

    bullet.setDisplaySize(20, 40)

    bullet.damage = this.godMode ? 999999 : this.bulletDamage
    bullet.maxRange = this.bulletRange
    bullet.startY = this.y
    
    const isFreezeShot = this.freezeShotChance > 0 && Math.random() < this.freezeShotChance
    bullet.isFreezeShot = isFreezeShot
    
    if (this.godMode) {
      bullet.setTint(0xffd700)
      bullet.setDisplaySize(20, 40)
    } else if (isFreezeShot) {
      bullet.setTint(0xff88dd)
      bullet.setDisplaySize(20, 40)
    }
    
    this.lastFired = time
  }
  
  handleDebugMode(gKey) {
    this.debugMode = localStorage.getItem('debugMode') === 'true'
    
    if (!this.debugMode) return
    
    if (gKey.isDown && !this.gKeyPressed) {
      this.gKeyPressed = true
      this.toggleGodMode()
    } else if (!gKey.isDown) {
      this.gKeyPressed = false
    }
  }
  
  toggleGodMode() {
    this.godMode = !this.godMode
    
    if (this.godMode) {
      this.setTint(0xffd700)

      this.currentHealth = this.maxHealth
      
    } else {
      this.clearTint()
      this.setScale(0.25)
    }
  }
  
  die() {
    this.setActive(false)
    this.setVisible(false)
    
    this.scene.events.emit('playerDied')
  }
  
  reset() {
    this.currentHealth = this.maxHealth
    this.isInvulnerable = false
    this.clearTint()
    this.setAlpha(1)
    this.setActive(true)
    this.setVisible(true)
    }
  
  getHealth() {
    return this.currentHealth
  }
  
  getMaxHealth() {
    return this.maxHealth
  }
  
  isAlive() {
    return this.currentHealth > 0
  }
  
  isInvulnerableStatus() {
    return this.isInvulnerable || this.godMode
  }
  
  isGodModeActive() {
    return this.godMode
  }

  destroy() {
    super.destroy()
  }
}