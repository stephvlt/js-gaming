import Phaser from 'phaser'

export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, enemyType = 'basic') {
    const config = Enemy.getEnemyConfig(enemyType)
    
    super(scene, x, y, config.texture)
    
    scene.add.existing(this)
    scene.physics.add.existing(this)
    
    this.scene = scene
    this.enemyType = enemyType
    this.setImmovable(false)
    this.setScale(config.scale)
    
    this.maxHealth = config.health
    this.currentHealth = this.maxHealth
    
    this.speed = config.speed
    this.movementPattern = config.movementPattern
    
    this.bounceTimer = 0
    this.bounceCooldown = 500
    this.lastBounceDirection = null
    
    this.damage = config.damage
    this.canShoot = config.canShoot
    this.shootRate = config.shootRate
    this.bulletDamage = config.bulletDamage || 1
    this.lastShot = 0
    this.stunTimer = 0

    this.scoreValue = config.scoreValue || 0
    
    this.powerUpDropChance = config.powerUpDropChance || 0.05
    
    this.isFrozen = false
    this.freezeTimer = 0
    this.freezeDuration = 3000
    
    this.moveDirection = 1
    this.verticalDirection = Math.random() < 0.5 ? -1 : 1
    this.initialX = x
    this.initialY = y
    this.moveTimer = 0
    this.verticalOffset = 0
    
    this.body.setCollideWorldBounds(false)
    
    const massMap = {
      'basic': 0.5,
      'tough': 0.8,
      'miniboss': 1.5,
      'boss': 2.0
    }
    this.body.setMass(massMap[enemyType] || 1)
    
    this.spawnTime = this.scene.time.now
    this.spawnProtectionDuration = 500
  }
  
  static getEnemyConfig(type) {
    const configs = {
      basic: {
        texture: 'enemy',
        health: 1,
        speed: 80,
        scale: 0.7,
        damage: 1,
        canShoot: true,
        shootRate: 3000,
        bulletDamage: 1,
        movementPattern: 'static',
        powerUpDropChance: 0.08,
        scoreValue: 10
      },
      tough: {
        texture: 'tough',
        health: 3,
        speed: 60,
        scale: 0.7,
        damage: 1,
        canShoot: true,
        shootRate: 2500,
        bulletDamage: 1,
        movementPattern: 'static',
        powerUpDropChance: 0.2,
        scoreValue: 30
      },
      miniboss: {
        texture: 'miniboss',
        health: 10,
        speed: 100,
        scale: 0.5,
        damage: 2,
        canShoot: true,
        shootRate: 1500,
        bulletDamage: 2,
        movementPattern: 'horizontal',
        powerUpDropChance: 0.3,
        scoreValue: 150
      },
      boss: {
        texture: 'boss',
        health: 25,
        speed: 50,
        scale: 0.6,
        damage: 3,
        canShoot: true,
        shootRate: 1000,
        bulletDamage: 3,
        movementPattern: 'complex',
        powerUpDropChance: 0.50,
        scoreValue: 500
      }
    }
    
    return configs[type] || configs.basic
  }
  
  takeDamage(amount = 1) {
    if (this.scene.time.now - this.spawnTime < this.spawnProtectionDuration) {
      return false
    }
    
    if (this.currentHealth <= 0) return false
    
    this.currentHealth -= amount
    
    this.setTint(0xff0000)
    this.scene.time.delayedCall(100, () => {
      this.clearTint()
    })
    
    if (this.currentHealth <= 0) {
      this.die()
      return true
    }
    
    return false
  }
  
  applyFreeze() {
    if (this.isFrozen) return false
    
    this.isFrozen = true
    this.freezeTimer = this.scene.time.now
    this.setTint(0x88ddff)
    this.body.setVelocity(0, 0)
    
    return true
  }
  
  updateFreeze() {
    if (!this.isFrozen) return
    
    if (this.scene.time.now - this.freezeTimer > this.freezeDuration) {
      this.unfreeze()
    }
  }
  
  unfreeze() {
    if (!this.isFrozen) return
    
    this.isFrozen = false
    this.clearTint()
  }

  die() {
    try {
      if (!this.scene || !this.active) return
      
      try {
        const explosion = this.scene.add.sprite(this.x, this.y, 'explosion')
        explosion.setScale(0.5).setOrigin(0.5)
        
        if (this.scene.anims && this.scene.anims.exists('explode')) {
          const animationKey = explosion.play('explode')
          
          explosion.on('animationcomplete', () => {
            if (explosion && explosion.destroy) {
              explosion.destroy()
            }
          })
          
          this.scene.time.delayedCall(3000, () => {
            if (explosion && explosion.active) {
              explosion.destroy()
            }
          })
          
        } else {
          console.warn('Explode animation not found, creating simple explosion effect')
          explosion.setTint(0xff6600)
          this.scene.tweens.add({
            targets: explosion,
            alpha: 0,
            scale: 1.5,
            duration: 300,
            onComplete: () => {
              if (explosion && explosion.destroy) {
                explosion.destroy()
              }
            }
          })
        }
      } catch (explosionError) {
        console.error('Could not create explosion effect:', explosionError)
        try {
          const flash = this.scene.add.circle(this.x, this.y, 20, 0xff6600)
          this.scene.tweens.add({
            targets: flash,
            alpha: 0,
            scale: 2,
            duration: 200,
            onComplete: () => flash.destroy()
          })
        } catch (flashError) {
          console.error('Could not create flash effect:', flashError)
        }
      }
      
      this.scene.events.emit('enemyDied', this)
      
      const dropRoll = Math.random()
      
      if (dropRoll < this.powerUpDropChance) {
        const rand = Math.random()
        let powerUpType
        if (rand < 0.5) {
          powerUpType = 'health'
        } else if (rand < 0.8) {
          powerUpType = 'fireRate'  
        } else {
          powerUpType = 'freeze'
        }
        
        this.scene.events.emit('powerUpDropped', {
          x: this.x,
          y: this.y,
          enemyType: this.enemyType,
          dropChance: this.powerUpDropChance,
          powerUpType: powerUpType
        })
      }
      
      this.destroy()
    } catch (error) {
      console.error('Enemy death error:', error)
      if (this.destroy) {
        this.destroy()
      }
    }
  }
  
  update(time, delta) {
    try {
      if (!this.active || !this.scene) return
      
      this.updateFreeze()
      
      if (this.isFrozen) {
        return
      }
      
      this.moveTimer += delta
      if (this.stunTimer > 0) {
        this.stunTimer -= delta
        this.handleScreenBounds()
        return
      }
      
      switch (this.movementPattern) {
        case 'static':
          this.handleStaticMovement()
          break
        case 'horizontal':
          this.handleHorizontalMovement()
          break
        case 'complex':
          this.handleComplexMovement(time)
          break
        default:
          this.handleStaticMovement()
      }
      
      this.handleScreenBounds()
      
      const gameAreaWidth = this.scene.gameAreaWidth || this.scene.scale.width * 0.8
      if (this.x < -100 || this.x > gameAreaWidth + 100 || 
          this.y < -100 || this.y > this.scene.scale.height + 100) {
        console.warn('Enemy escaped bounds, destroying:', this.enemyType)
        this.destroy()
      }
    } catch (error) {
      console.error('Enemy update error:', error, 'Enemy type:', this.enemyType)
      if (this.destroy) {
        this.destroy()
      }
    }
  }
  
  handleScreenBounds() {
    try {
      if (this.bounceTimer > 0) {
        this.bounceTimer -= 16
      }
      
      const baseBuffer = 10
      const sizeBuffer = Math.max(this.displayWidth, this.displayHeight) * 0.5
      const buffer = Math.min(baseBuffer + sizeBuffer, 30)
      
      const gameAreaWidth = this.scene.gameAreaWidth || this.scene.scale.width * 0.8
      
      if (this.x <= buffer) {
        this.x = buffer + 2
        this.moveDirection = 1
        if (this.body && this.body.velocity) {
          this.body.velocity.x = Math.abs(this.body.velocity.x)
        }
        this.lastBounceDirection = 'left'
        this.bounceTimer = this.bounceCooldown
        this.scene.time.delayedCall(150, () => {
          if (this.active) this.clearTint()
        })
      } else if (this.x >= gameAreaWidth - buffer) {
        this.x = gameAreaWidth - buffer - 2
        this.moveDirection = -1
        if (this.body && this.body.velocity) {
          this.body.velocity.x = -Math.abs(this.body.velocity.x)
        }
        this.lastBounceDirection = 'right'
        this.bounceTimer = this.bounceCooldown
        this.scene.time.delayedCall(150, () => {
          if (this.active) this.clearTint()
        })
      }
      
      if (this.y <= buffer) {
        this.y = buffer + 5
        if (this.body && this.body.velocity) {
          const downwardForce = Math.max(60, Math.abs(this.body.velocity.y) * 1.2)
          this.body.velocity.y = downwardForce
        }
        this.lastBounceDirection = 'top'
        this.bounceTimer = this.bounceCooldown
        this.setTint(0x0000ff)
        this.scene.time.delayedCall(150, () => {
          if (this.active) this.clearTint()
        })
      }
      
      if (this.y >= this.scene.scale.height - buffer) {
        this.y = this.scene.scale.height - buffer - 5
        if (this.body && this.body.velocity) {
          const bounceForce = Math.max(60, Math.abs(this.body.velocity.y) * 1.2)
          this.body.velocity.y = -bounceForce
        }
        this.lastBounceDirection = 'bottom'
        this.bounceTimer = this.bounceCooldown
        this.setTint(0xffff00)
        this.scene.time.delayedCall(150, () => {
          if (this.active) this.clearTint()
        })
      }
    } catch (error) {
      console.error('Screen bounds error:', error)
    }
  }
  
  handleStaticMovement() {
    try {
      if (this.body && this.body.velocity !== undefined) {
        const driftSpeed = 60
        
        if (this.bounceTimer <= 0) {
          if (Math.random() < 0.05) {
            this.moveDirection = Math.random() < 0.5 ? -1 : 1
          }
          
          if (Math.random() < 0.03) {
            this.verticalDirection = Math.random() < 0.5 ? -1 : 1
          }
        }
        
        if (this.bounceTimer <= 0) {
          this.setVelocityX(driftSpeed * this.moveDirection * 0.8)
          
          const verticalSpeed = driftSpeed * 0.7 * (this.verticalDirection || 1)
          this.setVelocityY(verticalSpeed)
        } else {
          if (this.lastBounceDirection === 'top' && this.body.velocity.y < 0) {
            this.body.velocity.y = Math.abs(this.body.velocity.y)
          } else if (this.lastBounceDirection === 'bottom' && this.body.velocity.y > 0) {
            this.body.velocity.y = -Math.abs(this.body.velocity.y)
          }
        }
      }
    } catch (error) {
      console.error('Static movement error:', error)
    }
  }
  
  handleHorizontalMovement() {
    try {
      const moveRange = 250
      
      if (this.body && this.body.velocity !== undefined) {
        this.setVelocityX(this.speed * this.moveDirection)
        
        const distanceFromStart = Math.abs(this.x - this.initialX)
        
        if (distanceFromStart >= moveRange) {
          this.moveDirection *= -1
          if (this.x < this.initialX) {
            this.x = this.initialX - moveRange + 5
          } else {
            this.x = this.initialX + moveRange - 5
          }
        }
        
        if (this.bounceTimer <= 0) {
          const verticalDrift = Math.sin(Date.now() * 0.001) * 20
          this.setVelocityY(verticalDrift)
        } else {
          if (this.lastBounceDirection === 'top' && this.body.velocity.y < 0) {
            this.body.velocity.y = Math.abs(this.body.velocity.y)
          } else if (this.lastBounceDirection === 'bottom' && this.body.velocity.y > 0) {
            this.body.velocity.y = -Math.abs(this.body.velocity.y)
          }
        }
      }
    } catch (error) {
      console.error('Horizontal movement error:', error)
    }
  }
  
  handleComplexMovement(time) {
    try {
      const amplitude = 150
      const frequency = 0.0015
      
      if (this.body && this.body.velocity !== undefined) {
        this.setVelocityX(this.speed * this.moveDirection)
        
        if (this.bounceTimer <= 0) {
          const sineValue = Math.sin(time * frequency)
          const targetY = this.initialY + (sineValue * amplitude)
          const currentY = this.y
          
          const yDiff = targetY - currentY
          this.setVelocityY(yDiff * 0.12)
        } else {
          if (this.lastBounceDirection === 'top' && this.body.velocity.y < 0) {
            this.body.velocity.y = Math.abs(this.body.velocity.y)
          } else if (this.lastBounceDirection === 'bottom' && this.body.velocity.y > 0) {
            this.body.velocity.y = -Math.abs(this.body.velocity.y)
          }
        }
        
        if (this.moveTimer > 3000) {
          this.moveDirection *= -1
          this.moveTimer = 0
        }
      }
    } catch (error) {
      console.error('Complex movement error:', error)
    }
  }
  
  onPlayerHit() {
    try {
      this.stunTimer = 300
      
      this.setTint(0xffa500)
      this.scene.time.delayedCall(150, () => {
        if (this.active) this.clearTint()
      })
    } catch (error) {
      console.error('Enemy player hit error:', error)
    }
  }
  shoot(time, bulletGroup, player) {
    try {
      if (!this.canShoot || !bulletGroup || time - this.lastShot < this.shootRate) {
        return
      }
      
      if (this.stunTimer > 0) {
        return
      }
      
      this.lastShot = time
      
      switch (this.enemyType) {
        case 'basic':
          this.shootStraight(bulletGroup)
          break
        case 'tough':
          this.shootStraight(bulletGroup)
          break
        case 'miniboss':
          if (Math.random() < 0.7) {
            this.shootStraight(bulletGroup)
          } else {
            this.shootAtPlayer(bulletGroup, player)
          }
          break
        case 'boss':
          this.shootAtPlayer(bulletGroup, player)
          if (Math.random() < 0.3) {
            this.shootSpread(bulletGroup)
          }
          break
        default:
          this.shootStraight(bulletGroup)
      }
    } catch (error) {
      console.error('Enemy shoot error:', error)
    }
  }
  
  shootStraight(bulletGroup) {
    try {
      const bullet = bulletGroup.create(this.x, this.y + 20, 'bullet')
      
      bullet.setSize(16, 32)

      switch (this.enemyType) {
        case 'basic':
          bullet.setDisplaySize(18, 36)
          bullet.setTint(0xff6666)
          bullet.setVelocityY(180)
          break
        case 'tough':
          bullet.setDisplaySize(20, 40)
          bullet.setTint(0xff4444)
          bullet.setVelocityY(200)
          break
        case 'miniboss':
          bullet.setDisplaySize(22, 44)
          bullet.setTint(0xff2222)
          bullet.setVelocityY(220)
          break
        case 'boss':
          bullet.setDisplaySize(26, 52)
          bullet.setTint(0xff0000)
          bullet.setVelocityY(250)
          break
        default:
          bullet.setDisplaySize(20, 40)
          bullet.setTint(0xff4444)
          bullet.setVelocityY(200)
      }
      
      bullet.damage = this.bulletDamage
      
      this.scene.time.delayedCall(5000, () => {
        if (bullet && bullet.active) {
          bullet.destroy()
        }
      })
    } catch (error) {
      console.error('Straight shot error:', error)
    }
  }
  
  shootAtPlayer(bulletGroup, player) {
    try {
      if (!player || !player.active) {
        this.shootStraight(bulletGroup)
        return
      }
      
      const bullet = bulletGroup.create(this.x, this.y + 20, 'bullet')
      
      bullet.setSize(14, 28)
      
      if (this.enemyType === 'boss') {
        bullet.setDisplaySize(26, 52)
        bullet.setTint(0xff0000)
      } else {
        bullet.setDisplaySize(22, 44)
        bullet.setTint(0xff2222)
      }
      
      bullet.damage = this.bulletDamage
      
      const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y)
      const speed = this.enemyType === 'boss' ? 200 : 180
      
      bullet.setVelocity(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed
      )
      
      this.scene.time.delayedCall(5000, () => {
        if (bullet && bullet.active) {
          bullet.destroy()
        }
      })
    } catch (error) {
      console.error('Aimed shot error:', error)
    }
  }
  
  shootSpread(bulletGroup) {
    try {
      const angles = [-0.5, 0, 0.5]
      const speed = 150
      
      angles.forEach(angleOffset => {
        const bullet = bulletGroup.create(this.x, this.y + 20, 'bullet')
        
        bullet.setSize(12, 24)
        bullet.setDisplaySize(18, 36)
        bullet.setTint(0xff6666)
        
        bullet.damage = this.bulletDamage
        
        bullet.setVelocity(
          Math.sin(angleOffset) * speed,
          Math.cos(angleOffset) * speed + 100
        )
        
        this.scene.time.delayedCall(5000, () => {
          if (bullet && bullet.active) {
            bullet.destroy()
          }
        })
      })
    } catch (error) {
      console.error('Spread shot error:', error)
    }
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
}
