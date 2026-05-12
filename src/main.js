import Phaser from 'phaser'
import GameScene from './scenes/GameScene.js'
import GameOverScene from './scenes/GameOverScene.js'
import EndgameScene from './scenes/EndgameScene.js'
import SplashScene from './scenes/SplashScene.js'
import MenuScene from './scenes/MenuScene.js'
import PlayMenuScene from './scenes/PlayMenuScene.js'
import SettingsScene from './scenes/SettingsScene.js'
import PauseScene from './scenes/PauseScene.js'
import LeaderboardScene from './scenes/LeaderboardScene.js'

const debugEnabled = localStorage.getItem('debugMode') === 'true'

const config = {
  type: Phaser.AUTO,
  width: 1600,
  height: 800,
  backgroundColor: '#000000',
  physics: {
    default: 'arcade',
    arcade: {
      debug: false
    }
  },
  scene: [
    SplashScene,
    MenuScene,
    PlayMenuScene,
    SettingsScene,
    LeaderboardScene,
    GameScene,
    PauseScene,
    GameOverScene,
    EndgameScene
  ],
  
}

new Phaser.Game(config)
