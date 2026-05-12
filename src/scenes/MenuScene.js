import Phaser from "phaser";
import KeyboardNavigation from "../utils/KeyboardNavigation.js";
import { Buttons } from "../utils/Buttons.js";

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
    this.menuButtons = [];
    this.keyboardNavigation = null;
    this.starParticles = null;
    this.starfield = null;
  }

  _phaserAtLeast(major, minor) {
    if (!Phaser || !Phaser.VERSION) return false;
    const parts = Phaser.VERSION.split(".").map((n) => parseInt(n, 10));
    if (parts[0] > major) return true;
    if (parts[0] < major) return false;
    return parts[1] >= minor;
  }

  preload() {
  this.load.image("starfield", "assets/images/starfieldgame.jpg")
  this.load.image("star", "assets/images/star.png")
}

  create() {
    this.menuButtons = []

    this.starfield = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "starfield").setOrigin(0, 0);

    const particleConfig = {
      x: { min: 0, max: this.scale.width },
      y: { min: 0, max: this.scale.height },
      lifespan: 3000,
      speed: { min: 10, max: 30 },
      scale: { start: 0.3, end: 0 },
      alpha: { start: 1, end: 0 },
      frequency: 200,
      blendMode: "ADD",
    };

    if (this._phaserAtLeast(3, 60)) {
      this.starParticles = this.add.particles(0, 0, "star", particleConfig);
    } else {
      const manager = this.add.particles("star");
      this.starParticles = manager.createEmitter(particleConfig);
    }
    
    this.sound.stopAll()
    
    const mainVolume = Number(localStorage.getItem("mainVolume")) || 100;
    const volumeEnabled = localStorage.getItem("mainVolumeEnabled") !== "false";
    const effectiveVolume = volumeEnabled ? (mainVolume / 100 * 0.5) : 0;
    
    this.titleMusic = this.sound.add('title-screen', { 
      volume: effectiveVolume, 
      loop: true 
    })
    
    if (this.titleMusic) {
      this.titleMusic.on('complete', () => {
        if (this.titleMusic && this.scene.isActive()) {
          this.titleMusic.play()
        }
      })
      this.titleMusic.play()
    }
    
    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2

    this.add.text(centerX, 100, '🚀 Welcome Aboard, Spacetronaut! 🚀', {
      fontSize: '48px',
      color: '#ffffff'
    }).setOrigin(0.5)

    const menuOptions = ['Play', 'Leaderboard', 'Settings']
    const spacing = 60

    menuOptions.forEach((option, index) => {
      const button = new Buttons(this, centerX, centerY + index * spacing, option, {
        fontSize: "32px",
        color: "#ffffff",
        hoverColor: "#ffff00",
        backgroundColor: "transparent",
        onClick: () => this.handleMenuSelection(option),
      });

      this.menuButtons.push(button);

      button.on("pointerover", () => {
        if (this.keyboardNavigation) {
          this.keyboardNavigation.setSelectedIndex(index);
        }
      });
    });

    this.setupKeyboardNavigation();
  }

  setupKeyboardNavigation() {
    this.keyboardNavigation = new KeyboardNavigation(this, this.menuButtons);

    this.keyboardNavigation.setOnSelect((item, index) => {
      const selectedOption = item.buttonText.text;
      this.handleMenuSelection(selectedOption);
    });

    this.keyboardNavigation.highlightSelection();
  }

  handleMenuSelection(option) {
    switch (option) {
      case 'Play':
        this.scene.start('PlayMenuScene')
        break
      case 'Leaderboard':
        this.scene.start('LeaderboardScene')
        break
      case 'Settings':
        this.scene.start('SettingsScene')
        break
    }
  }

  update() {
    if (this.keyboardNavigation) {
      this.keyboardNavigation.update();
    }

    if (this.starfield) {
      this.starfield.tilePositionY -= 0.5;
    }
  }

  shutdown() {
    if (this.titleMusic) {
      this.titleMusic.stop()
      this.titleMusic = null
    }
    
    if (this.keyboardNavigation) {
      this.keyboardNavigation.destroy();
      this.keyboardNavigation = null;
    }

    this.menuButtons.forEach((button) => {
      if (button && !button.isDestroyed) {
        button.destroy();
      }
    });
    this.menuButtons = [];

    if (this.starParticles) {
      if (this.starParticles.manager && typeof this.starParticles.manager.destroy === "function") {
        this.starParticles.manager.destroy();
      } else if (typeof this.starParticles.destroy === "function") {
        this.starParticles.destroy();
      }
      this.starParticles = null;
    }

    if (this.starfield) {
      this.starfield.destroy();
      this.starfield = null;
    }
  }

  showInfo(message) {
    if (!this.messageStack) this.messageStack = [];

    const baseY = this.scale.height - 60
    const offset = this.messageStack.length * -30

    const infoText = this.add
      .text(this.scale.width / 2, baseY + offset, message, {
        fontSize: "20px",
        color: "#aaa",
      })
      .setOrigin(0.5);

    this.messageStack.push(infoText);

    this.time.delayedCall(3000, () => {
      infoText.destroy();
      this.messageStack = this.messageStack.filter((t) => t !== infoText);
      this.realignMessages();
    });
  }

  realignMessages() {
    const baseY = this.scale.height - 60;
    this.messageStack.forEach((text, index) => {
      text.setY(baseY - index * 30);
    });
  }
}
