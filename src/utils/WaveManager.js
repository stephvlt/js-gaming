import Enemy from './Enemy.js'

export default class WaveManager {
  constructor(scene) {
    this.scene = scene
    
    this.currentPart = 1
    this.currentWave = 1
    this.isWaveActive = false
    this.isBossFight = false
    this.waveStartTime = 0
    this.enemiesRemaining = 0
    this.expectedEnemyCount = 0
    this.enemiesSpawned = 0
    
    this.levelStructure = {
      1: { waves: 2, hasBoss: false, bossType: null },
      2: { waves: 1, hasBoss: true, bossType: 'miniboss' },
      3: { waves: 3, hasBoss: false, bossType: null },
      4: { waves: 3, hasBoss: true, bossType: 'boss' }
    }
    
    this.enemyComposition = {
      1: { basic: 0.7, tough: 0.3, miniboss: 0, boss: 0 },
      2: { basic: 0.5, tough: 0.5, miniboss: 0, boss: 0 },
      3: { basic: 0.4, tough: 0.5, miniboss: 0.1, boss: 0 },
      4: { basic: 0.3, tough: 0.5, miniboss: 0.2, boss: 0 }
    }
    
    this.baseWaveSize = {
      1: 4,
      2: 6,
      3: 8,
      4: 10
    }
    
    this.waveDelay = 3000
    this.partDelay = 5000
    
    this.events = new Phaser.Events.EventEmitter()
    
    this.setupWaveUI()
  }
  
  startLevel() {
    this.currentPart = 1
    this.currentWave = 1
    this.updateWaveUI()
    
    this.scene.time.delayedCall(2000, () => {
      this.startWave()
    })
    
    this.events.emit('levelStarted')
  }
  
  startWave() {
    const partConfig = this.levelStructure[this.currentPart]
    
    if (this.currentWave <= partConfig.waves) {
      this.spawnWave()
    } else if (partConfig.hasBoss && !this.isBossFight) {
      this.startBossFight(partConfig.bossType)
    } else {
      this.completePart()
    }
  }
  
  spawnWave() {
    this.isWaveActive = true
    this.waveStartTime = this.scene.time.now
    
    const waveSize = this.baseWaveSize[this.currentPart]
    const composition = this.enemyComposition[this.currentPart]
    
    this.expectedEnemyCount = waveSize
    this.enemiesSpawned = 0
    this.updateWaveUI()
    
    for (let i = 0; i < waveSize; i++) {
      this.scene.time.delayedCall(i * 500, () => {
        const enemyType = this.selectEnemyType(composition)
        const enemy = this.spawnEnemy(enemyType)
        
        this.enemiesSpawned++
        
        if (this.enemiesSpawned === this.expectedEnemyCount) {
          this.enemiesRemaining = this.expectedEnemyCount
          this.updateWaveUI()
        }
      })
    }
    
    this.events.emit('waveStarted', {
      part: this.currentPart,
      wave: this.currentWave,
      enemyCount: waveSize
    })
  }
  
  startBossFight(bossType) {
    this.isBossFight = true
    this.updateWaveUI()
    
    if (this.scene.enemies && this.scene.enemies.children) {
      this.scene.enemies.children.entries.forEach(enemy => {
        if (enemy.active) {
          enemy.destroy()
        }
      })
    }
    
    this.scene.time.delayedCall(2000, () => {
      const boss = this.spawnBoss(bossType)
      this.events.emit('bossFightStarted', { bossType: bossType })
    })
  }
  
  selectEnemyType(composition) {
    const rand = Math.random()
    let cumulative = 0
    
    for (const [type, weight] of Object.entries(composition)) {
      cumulative += weight
      if (rand <= cumulative) {
        return type
      }
    }
    
    return 'basic'
  }
   spawnEnemy(enemyType) {
    const x = Phaser.Math.Between(100, this.scene.scale.width - 100)
    const y = Phaser.Math.Between(50, 200)

    const enemy = new Enemy(this.scene, x, y, enemyType)
    this.scene.enemies.add(enemy)

    enemy.waveManager = this

    return enemy
  }
   spawnBoss(bossType) {
    const centerX = this.scene.scale.width / 2
    const spawnY = 150

    const boss = new Enemy(this.scene, centerX, spawnY, bossType)
    this.scene.enemies.add(boss)

    this.enemiesRemaining = 1
    this.expectedEnemyCount = 1
    this.enemiesSpawned = 1
    this.updateWaveUI()

    boss.waveManager = this
    boss.isBoss = true
    boss.bossType = bossType

    return boss
  }
  
  onEnemyDestroyed() {
    if (this.isWaveActive) {
      if (!this.scene.enemies || !this.scene.enemies.children) {
        this.enemiesRemaining = 0
      } else {
        const livingEnemies = this.scene.enemies.children.entries.filter(enemy => enemy.active && enemy.waveManager === this)
        this.enemiesRemaining = livingEnemies.length
      }
      
      this.updateWaveUI()
      
      if (this.enemiesRemaining <= 0) {
        this.completeWave()
      }
    }
  }
  
  onBossDefeated(bossType) {
    if (!this.isBossFight) {
      console.warn('onBossDefeated called but not in boss fight')
      return
    }
    
    this.isBossFight = false
    
    this.scene.time.delayedCall(100, () => {
      if (!this.scene.enemies || !this.scene.enemies.children) {
        this.enemiesRemaining = 0
      } else {
        const livingEnemies = this.scene.enemies.children.entries.filter(enemy => enemy.active && enemy.waveManager === this)
        this.enemiesRemaining = livingEnemies.length
      }
      
      if (this.enemiesRemaining > 0) {
        console.warn('Boss defeated but enemies still remain after delay:', this.enemiesRemaining)
        return
      }
      
      this.events.emit('bossDefeated', { bossType: bossType })
      
      if (this.currentPart === 4 && bossType === 'boss') {
        this.completeLevel()
      } else {
        this.completePart()
      }
    })
  }
  
  completeWave() {
    if (!this.isWaveActive) {
      console.warn('completeWave called but no active wave')
      return
    }
    
    const livingEnemies = this.getActualEnemyCount()
    if (livingEnemies > 0) {
      console.warn('completeWave called but enemies still remain:', livingEnemies)
      return
    }
    
    this.isWaveActive = false
    this.currentWave++
    
    this.events.emit('waveCompleted', {
      part: this.currentPart,
      wave: this.currentWave - 1
    })
    
    this.scene.time.delayedCall(this.waveDelay, () => {
      this.startWave()
    })
  }
  
  completePart() {
    this.events.emit('partCompleted', { part: this.currentPart })
    
    this.currentPart++
    this.currentWave = 1
    
    if (this.currentPart <= 4) {
      this.updateWaveUI()
      
      this.scene.time.delayedCall(this.partDelay, () => {
        this.startWave()
      })
    } else {
      this.completeLevel()
    }
  }
  
  completeLevel() {
    this.events.emit('levelCompleted')
    
    this.scene.time.delayedCall(3000, () => {
      this.scene.scene.start('EndgameScene')
    })
  }
  
  setupWaveUI() {
    this.partText = this.scene.add.text(this.scene.scale.width - 200, 30, '', {
      fontSize: '24px',
      fontFamily: 'monospace',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2
    }).setScrollFactor(0)
    
    this.waveText = this.scene.add.text(this.scene.scale.width - 200, 60, '', {
      fontSize: '18px',
      fontFamily: 'monospace',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2
    }).setScrollFactor(0)
    
    this.enemiesText = this.scene.add.text(this.scene.scale.width - 200, 90, '', {
      fontSize: '16px',
      fontFamily: 'monospace',
      fill: '#ffff00',
      stroke: '#000000',
      strokeThickness: 2
    }).setScrollFactor(0)
  }
  
  updateWaveUI() {
    try {
      if (!this.partText || !this.partText.active) return
      if (!this.waveText || !this.waveText.active) return
      if (!this.enemiesText || !this.enemiesText.active) return
      
      this.partText.setText(`Part ${this.currentPart}/4`)
      
      if (this.isBossFight) {
        this.waveText.setText('BOSS FIGHT!')
        this.waveText.setFill('#ff0000')
      } else {
        const maxWaves = this.levelStructure[this.currentPart].waves
        this.waveText.setText(`Wave ${this.currentWave}/${maxWaves}`)
        this.waveText.setFill('#ffffff')
      }
      
      if (this.isWaveActive && this.enemiesSpawned < this.expectedEnemyCount) {
        this.enemiesText.setText(`Spawning: ${this.enemiesSpawned}/${this.expectedEnemyCount}`)
      } else {
        const actualEnemyCount = this.getActualEnemyCount()
        this.enemiesText.setText(`Enemies: ${actualEnemyCount}`)
      }
    } catch (error) {
      console.warn('WaveManager updateWaveUI error:', error)
    }
  }
  
  getActualEnemyCount() {
    if (!this.scene.enemies || !this.scene.enemies.children) return 0
    return this.scene.enemies.children.entries.filter(enemy => 
      enemy.active && enemy.waveManager === this
    ).length
  }
  
  getCurrentState() {
    return {
      part: this.currentPart,
      wave: this.currentWave,
      isWaveActive: this.isWaveActive,
      isBossFight: this.isBossFight,
      enemiesRemaining: this.enemiesRemaining
    }
  }
  
  reset() {
    this.currentPart = 1
    this.currentWave = 1
    this.isWaveActive = false
    this.isBossFight = false
    this.enemiesRemaining = 0
    this.expectedEnemyCount = 0
    this.enemiesSpawned = 0
    
    if (this.partText && this.partText.active && 
        this.waveText && this.waveText.active && 
        this.enemiesText && this.enemiesText.active) {
      this.updateWaveUI()
    }
  }
  
  update() {
    if (this.isWaveActive || this.isBossFight) {
      const actualCount = this.getActualEnemyCount()
      
      const canSync = this.isBossFight || (this.enemiesSpawned >= this.expectedEnemyCount)
      
      if (canSync && actualCount !== this.enemiesRemaining) {
        this.enemiesRemaining = actualCount
        this.updateWaveUI()
        
        if (this.enemiesRemaining <= 0) {
          if (this.isBossFight) {
            this.onBossDefeated(this.currentPart === 2 ? 'miniboss' : 'boss')
          } else if (this.isWaveActive) {
            this.completeWave()
          }
        }
      }
    }
  }
  
  destroy() {
    try {
      if (this.partText && this.partText.active && this.partText.destroy) {
        this.partText.destroy()
      }
      if (this.waveText && this.waveText.active && this.waveText.destroy) {
        this.waveText.destroy()
      }
      if (this.enemiesText && this.enemiesText.active && this.enemiesText.destroy) {
        this.enemiesText.destroy()
      }
      
      this.partText = null
      this.waveText = null
      this.enemiesText = null
      
      if (this.events && this.events.destroy) {
        this.events.destroy()
      }
      this.events = null
      
      this.scene = null
      
    } catch (error) {
      console.warn('WaveManager destroy error:', error)
    }
  }
}
