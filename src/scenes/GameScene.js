import Phaser from "phaser";
import Player from "../utils/Player.js";
import Enemy from "../utils/Enemy.js";
import WaveManager from "../utils/WaveManager.js";
import PowerUp from "../utils/PowerUp.js";

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  preload() {
    this.load.image("starfield", "assets/images/starfieldgame.jpg");
    this.load.image("player", "assets/images/player.png");
    this.load.image("spaceship", "assets/images/spaceship.png");
    this.load.image("bullet", "assets/images/bullet.png");
    this.load.image("enemy", "assets/images/enemy.png");
    this.load.image("tough", "assets/images/tough.png");
    this.load.image("miniboss", "assets/images/miniboss.png");
    this.load.image("boss", "assets/images/boss.png");
    this.load.image("heart", "assets/images/heart.png");
    this.load.image("fire", "assets/images/fire.png");
    this.load.image("snowflake", "assets/images/snowflake.png");
    this.load.spritesheet("explosion", new URL("../../assets/images/boom3.png", import.meta.url).href, {
      frameWidth: 128,
      frameHeight: 128,
    });
  }

  create() {
    try {
      this.isCleaningUp = false;

      this.sound.stopAll();

      const mainVolume = Number(localStorage.getItem("mainVolume")) || 100;
      const volumeEnabled = localStorage.getItem("mainVolumeEnabled") !== "false";
      const effectiveVolume = volumeEnabled ? (mainVolume / 100) * 0.4 : 0;

      this.gameMusic = this.sound.add("main", {
        volume: effectiveVolume,
        loop: true,
      });

      if (this.gameMusic) {
        this.gameMusic.on("complete", () => {
          if (this.gameMusic && !this.isCleaningUp) {
            this.gameMusic.play();
          }
        });
        this.gameMusic.play();
      }

      this.gameAreaWidth = this.scale.width * 0.8;
      this.scoreboardWidth = this.scale.width * 0.2;
      this.scoreboardX = this.gameAreaWidth;

      this.starfield = this.add.tileSprite(0, 0, this.gameAreaWidth, this.scale.height, "starfield");
      this.starfield.setOrigin(0, 0);
      this.starfield.setScrollFactor(0);

      this.createScoreboard();

      this.gameStartTime = this.time.now;
      this.elapsedTime = 0;

      this.score = 0;

      this.player = new Player(this, this.gameAreaWidth / 2, this.scale.height - 50);

      this.events.removeAllListeners("playerDied");
      this.events.removeAllListeners("enemyDied");
      this.events.removeAllListeners("powerUpDropped");
      this.events.removeAllListeners("powerUpCollected");

      this.events.on("playerDied", this.handlePlayerDeath, this);
      this.events.on("enemyDied", this.handleEnemyDeath, this);
      this.events.on("powerUpDropped", this.handlePowerUpDrop, this);
      this.events.on("powerUpCollected", this.handlePowerUpCollection, this);

      this.activePowerUps = {
        fireRate: 0,
        freeze: 0,
      };

      this.cursors = this.input.keyboard.createCursorKeys();
      this.spacebar = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.escapeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
      this.gKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.G);
      this.vKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.V);
      this.hKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.H);

      this.showHitboxes = false;

      this.isPaused = false;
      this.isCleaningUp = false;

      this.activeMessages = [];
      this.messageYOffset = 0;

      this.waveManager = new WaveManager(this);

      this.waveManager.reset();

      this.waveManager.events.on("levelStarted", this.onLevelStarted, this);
      this.waveManager.events.on("waveStarted", this.onWaveStarted, this);
      this.waveManager.events.on("waveCompleted", this.onWaveCompleted, this);
      this.waveManager.events.on("partCompleted", this.onPartCompleted, this);
      this.waveManager.events.on("bossFightStarted", this.onBossFightStarted, this);
      this.waveManager.events.on("bossDefeated", this.onBossDefeated, this);
      this.waveManager.events.on("levelCompleted", this.onLevelCompleted, this);

      this.bullets = this.physics.add.group({
        classType: Phaser.Physics.Arcade.Image,
        runChildUpdate: true,
      });

      this.enemyBullets = this.physics.add.group({
        classType: Phaser.Physics.Arcade.Image,
        runChildUpdate: true,
      });

      this.powerUps = this.physics.add.group({
        classType: PowerUp,
        runChildUpdate: true,
      });

      this.enemies = this.physics.add.group();

      this.gameAreaWall = this.physics.add.staticGroup();
      const wall = this.add.rectangle(this.gameAreaWidth, this.scale.height / 2, 4, this.scale.height, 0x000000);
      wall.setAlpha(0.3);
      this.physics.add.existing(wall, true);
      this.gameAreaWall.add(wall);

      this.physics.add.overlap(this.bullets, this.enemies, this.hitEnemy, null, this);

      this.physics.add.collider(this.player, this.enemies, this.playerHitByEnemy, null, this);

      this.physics.add.overlap(this.enemyBullets, this.player, this.playerHitByBullet, null, this);

      this.physics.add.overlap(this.bullets, this.enemyBullets, this.bulletClash, null, this);

      this.physics.add.overlap(this.player, this.powerUps, this.collectPowerUp, null, this);

      this.physics.add.collider(this.player, this.gameAreaWall);
      this.physics.add.collider(this.enemies, this.gameAreaWall);
      this.physics.add.collider(this.bullets, this.gameAreaWall, (bullet, wall) => bullet.destroy());
      this.physics.add.collider(this.enemyBullets, this.gameAreaWall, (bullet, wall) => bullet.destroy());

      this.spaceHeld = false;

      try {
        if (!this.anims.exists("explode")) {
          try {
            this.anims.create({
              key: "explode",
              frames: this.anims.generateFrameNumbers("explosion", { start: 0, end: 63 }),
              frameRate: 24,
              hideOnComplete: true,
            });
          } catch (frameError) {
            this.anims.create({
              key: "explode",
              frames: this.anims.generateFrameNumbers("explosion", { start: 0, end: 15 }),
              frameRate: 20,
              hideOnComplete: true,
            });
          }
        }
      } catch (error) {
        try {
          if (!this.anims.exists("explode")) {
            this.anims.create({
              key: "explode",
              frames: this.anims.generateFrameNumbers("explosion", { start: 0, end: 7 }),
              frameRate: 15,
              hideOnComplete: true,
            });
          }
        } catch (fallbackError) {
          console.error("Could not create fallback explosion animation:", fallbackError);
        }
      }

      this.time.delayedCall(1000, () => {
        this.waveManager.startLevel();
      });

      this.anims.resumeAll();
    } catch (error) {
      console.error("GameScene create error:", error);
      this.scene.start("PlayMenuScene");
    }
  }

  createScoreboard() {
    const scoreboardBg = this.add.rectangle(
      this.scoreboardX + this.scoreboardWidth / 2,
      this.scale.height / 2,
      this.scoreboardWidth,
      this.scale.height,
      0x1a0d2e
    );
    scoreboardBg.setScrollFactor(0);
    scoreboardBg.setAlpha(0.9);

    const border = this.add.rectangle(
      this.scoreboardX + this.scoreboardWidth / 2,
      this.scale.height / 2,
      this.scoreboardWidth - 4,
      this.scale.height - 4,
      null
    );
    border.setStrokeStyle(2, 0x4a3b5c);
    border.setScrollFactor(0);

    let yOffset = 10;
    const textStyle = {
      fontSize: "13px",
      fontFamily: "monospace",
      fill: "#ffffff",
      align: "left",
    };

    this.godmodeText = this.add.text(this.scoreboardX + 10, yOffset, "", {
      fontSize: "14px",
      fontFamily: "monospace",
      fill: "#FFD700",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.godmodeText.setScrollFactor(0);
    yOffset += 20;

    this.add.text(this.scoreboardX + 10, yOffset, "Lives", { ...textStyle, fill: "#ff6666", fontSize: "14px" }).setScrollFactor(0);
    yOffset += 18;

    this.heartContainers = [];
    for (let i = 0; i < 3; i++) {
      const heart = this.add
        .text(this.scoreboardX + 15 + i * 35, yOffset + 15, "❤️", { fontSize: "20px", fontFamily: "monospace" })
        .setOrigin(0.5)
        .setScrollFactor(0);

      this.heartContainers.push({ heart: heart });
    }
    yOffset += 45;

    this.add.text(this.scoreboardX + 20, yOffset, "Power-ups", { ...textStyle, fill: "#ffff88", fontSize: "12px" }).setScrollFactor(0);
    yOffset += 30;

    this.fireRatePowerUpDisplay = this.add.container(this.scoreboardX + 35, yOffset);

    this.fireRateIcon = this.add.sprite(0, 0, "bullet");
    this.fireRateIcon.setScale(0.08);
    this.fireRateIcon.setTint(0x00ffff);
    this.fireRateIcon.setVisible(false);
    this.fireRateIconBaseScale = 0.08;

    this.fireRateCountText = this.add
      .text(15, 0, "0", {
        fontSize: "14px",
        fontFamily: "monospace",
        fill: "#00ffff",
        stroke: "#000000",
        strokeThickness: 1,
      })
      .setOrigin(0, 0.5)
      .setVisible(false);

    this.fireRatePowerUpDisplay.add([this.fireRateIcon, this.fireRateCountText]);
    this.fireRatePowerUpDisplay.setScrollFactor(0);

    yOffset += 35;

    this.freezePowerUpDisplay = this.add.container(this.scoreboardX + 35, yOffset);

    this.freezeIcon = this.add.sprite(0, 0, "bullet");
    this.freezeIcon.setScale(0.08);
    this.freezeIcon.setTint(0x88ddff);
    this.freezeIcon.setVisible(false);
    this.freezeIconBaseScale = 0.08;

    this.freezeCountText = this.add
      .text(15, 0, "0", {
        fontSize: "14px",
        fontFamily: "monospace",
        fill: "#88ddff",
        stroke: "#000000",
        strokeThickness: 1,
      })
      .setOrigin(0, 0.5)
      .setVisible(false);

    this.freezePowerUpDisplay.add([this.freezeIcon, this.freezeCountText]);
    this.freezePowerUpDisplay.setScrollFactor(0);

    yOffset += 35;

    this.add.text(this.scoreboardX + 10, yOffset, "Time", { ...textStyle, fill: "#88ffff", fontSize: "14px" }).setScrollFactor(0);
    yOffset += 18;
    this.timeText = this.add.text(this.scoreboardX + 10, yOffset, "00:00", { ...textStyle, fontSize: "16px", fill: "#ffffff" });
    this.timeText.setScrollFactor(0);
    yOffset += 25;

    this.add.text(this.scoreboardX + 10, yOffset, "Score", { ...textStyle, fill: "#ffdd55", fontSize: "14px" }).setScrollFactor(0);
    yOffset += 18;
    this.scoreText = this.add.text(this.scoreboardX + 10, yOffset, "0", { ...textStyle, fontSize: "18px", fill: "#ffffff" });
    this.scoreText.setScrollFactor(0);
    yOffset += 22;

    const savedHighScore = Number(localStorage.getItem("highScore")) || 0;
    this.add.text(this.scoreboardX + 10, yOffset, "Best", { ...textStyle, fill: "#aaaaaa", fontSize: "12px" }).setScrollFactor(0);
    yOffset += 15;
    this.highScoreText = this.add.text(this.scoreboardX + 10, yOffset, savedHighScore.toLocaleString(), { ...textStyle, fontSize: "13px", fill: "#cccccc" });
    this.highScoreText.setScrollFactor(0);
    yOffset += 25;

    this.add.text(this.scoreboardX + 10, yOffset, "FPS", { ...textStyle, fill: "#88ff88", fontSize: "12px" }).setScrollFactor(0);
    yOffset += 15;
    this.fpsText = this.add.text(this.scoreboardX + 10, yOffset, "60", { ...textStyle, fontSize: "13px", fill: "#88ff88" });
    this.fpsText.setScrollFactor(0);
    yOffset += 30;

    this.add.text(this.scoreboardX + 10, yOffset, "Messages", { ...textStyle, fill: "#dddddd", fontSize: "11px" }).setScrollFactor(0);
    yOffset += 15;

    const messagesBg = this.add.rectangle(this.scoreboardX + this.scoreboardWidth / 2, yOffset + 35, this.scoreboardWidth - 20, 70, 0x0f0520);
    messagesBg.setStrokeStyle(1, 0x4a3b5c);
    messagesBg.setScrollFactor(0);

    this.dialogText = this.add.text(
      this.scoreboardX + 15,
      yOffset + 5,
      "Game ready!\nUse arrow keys to move.\nPress SPACE to shoot.\nESC to pause.",
      { fontSize: "10px", fontFamily: "monospace", fill: "#cccccc", wordWrap: { width: this.scoreboardWidth - 30 } }
    );
    this.dialogText.setScrollFactor(0);
  }

  updateScoreboard(time, delta) {
    this.elapsedTime = time - this.gameStartTime;
    const minutes = Math.floor(this.elapsedTime / 60000);
    const seconds = Math.floor((this.elapsedTime % 60000) / 1000);
    if (this.timeText) {
      this.timeText.setText(`${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
    }

    const fps = Math.round(this.game.loop.actualFps);
    if (this.fpsText) {
      this.fpsText.setText(fps.toString());
    }

    if (this.player && this.player.getHealth && this.heartContainers) {
      const health = this.player.getHealth();
      this.heartContainers.forEach((container, index) => {
        if (container && container.heart) {
          if (index < health) {
            container.heart.setText("❤️");
            container.heart.setAlpha(1);
          } else {
            container.heart.setText("🖤");
            container.heart.setAlpha(0.6);
          }
        }
      });
    }

    if (this.godmodeText) {
      if (this.player && this.player.isGodModeActive && this.player.isGodModeActive()) {
        this.godmodeText.setText("🔥 GODMODE ON");
      } else {
        this.godmodeText.setText("");
      }
    }

    if (this.scoreText) {
      this.scoreText.setText(this.score.toLocaleString());
    }

    if (this.highScoreText) {
      const savedHighScore = Number(localStorage.getItem("highScore")) || 0;
      const displayedBest = Math.max(savedHighScore, this.score);
      this.highScoreText.setText(displayedBest.toLocaleString());

      if (this.score > savedHighScore && this.score > 0) {
        this.highScoreText.setFill("#ffdd55");
      } else {
        this.highScoreText.setFill("#cccccc");
      }
    }
  }

  update(time, delta) {
    try {
      if (Phaser.Input.Keyboard.JustDown(this.escapeKey) && !this.isPaused) {
        this.pauseGame();
        return;
      }

      if (this.isPaused) {
        return;
      }

      if (!this.player || !this.player.active) {
        return;
      }

      this.player.handleMovement(this.cursors);
      this.player.handleShooting(this.spacebar, time, this.bullets);
      this.player.handleDebugMode(this.gKey);

      if (Phaser.Input.Keyboard.JustDown(this.vKey)) {
        this.triggerDebugVictory();
        return;
      }

      if (Phaser.Input.Keyboard.JustDown(this.hKey)) {
        this.toggleHitboxes();
      }

      if (this.waveManager) {
        this.waveManager.update();
      }

      if (this.enemies && this.enemies.children) {
        this.enemies.children.entries.forEach((enemy) => {
          if (enemy && enemy.active && enemy.update) {
            try {
              enemy.update(time, delta);

              if (enemy.canShoot && enemy.shoot) {
                enemy.shoot(time, this.enemyBullets, this.player);
              }
            } catch (error) {
              console.error("Enemy update error:", error, "Enemy type:", enemy.enemyType);
              if (enemy && enemy.destroy) {
                enemy.destroy();
              }
            }
          }
        });
      }

      this.cleanupBullets();
      this.cleanupEnemyBullets();

      this.updateScoreboard(time, delta);

      if (this.starfield) {
        this.starfield.tilePositionY -= 1;
      }
    } catch (error) {
      console.error("GameScene update error:", error);
    }
  }

  displayMessage(text, config = {}) {
    const defaultConfig = {
      fontSize: "24px",
      fontFamily: "monospace",
      fill: "#ffffff",
      stroke: "#000000",
      strokeThickness: 2,
      duration: 2000,
      fadeOutDuration: 500,
    };

    const finalConfig = { ...defaultConfig, ...config };

    const gameAreaCenterX = this.gameAreaWidth / 2;
    const baseY = this.scale.height / 2;
    const currentY = baseY + this.messageYOffset;

    const messageText = this.add
      .text(gameAreaCenterX, currentY, text, {
        fontSize: finalConfig.fontSize,
        fontFamily: finalConfig.fontFamily,
        fill: finalConfig.fill,
        stroke: finalConfig.stroke,
        strokeThickness: finalConfig.strokeThickness,
        align: "center",
      })
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.activeMessages.push(messageText);

    const fontSize = parseInt(finalConfig.fontSize.replace("px", ""));
    this.messageYOffset += fontSize + 20;

    this.time.delayedCall(finalConfig.duration, () => {
      this.tweens.add({
        targets: messageText,
        alpha: 0,
        duration: finalConfig.fadeOutDuration,
        onComplete: () => {
          messageText.destroy();

          const index = this.activeMessages.indexOf(messageText);
          if (index > -1) {
            this.activeMessages.splice(index, 1);
          }

          if (this.activeMessages.length === 0) {
            this.messageYOffset = 0;
          } else {
            this.messageYOffset = this.activeMessages.length * (fontSize + 20);
          }
        },
      });
    });

    return messageText;
  }

  cleanupBullets() {
    try {
      if (this.bullets && this.bullets.children) {
        const bulletsToCheck = [...this.bullets.children.entries];

        bulletsToCheck.forEach((bullet) => {
          if (bullet && bullet.active) {
            if (bullet.y < -50 || bullet.y > this.scale.height + 50 || bullet.x < -50 || bullet.x > this.gameAreaWidth + 50) {
              bullet.destroy();
            }
          }
        });
      }
    } catch (error) {
      console.error("Bullet cleanup error:", error);
      if (this.bullets) {
        this.bullets.clear(true, true);
      }
    }
  }

  cleanupEnemyBullets() {
    try {
      if (this.enemyBullets && this.enemyBullets.children) {
        const bulletsToCheck = [...this.enemyBullets.children.entries];

        bulletsToCheck.forEach((bullet) => {
          if (bullet && bullet.active) {
            if (bullet.y < -50 || bullet.y > this.scale.height + 50 || bullet.x < -50 || bullet.x > this.gameAreaWidth + 50) {
              bullet.destroy();
            }
          }
        });
      }
    } catch (error) {
      console.error("Enemy bullet cleanup error:", error);
      if (this.enemyBullets) {
        this.enemyBullets.clear(true, true);
      }
    }
  }

  playerHitByBullet(obj1, obj2) {
    try {
      let player, enemyBullet;

      if (
        obj1.isPlayer === true ||
        obj1.playerType === "Player" ||
        (obj1.takeDamage && obj1.currentHealth !== undefined && obj1.maxHealth !== undefined)
      ) {
        player = obj1;
        enemyBullet = obj2;
      } else if (
        obj2.isPlayer === true ||
        obj2.playerType === "Player" ||
        (obj2.takeDamage && obj2.currentHealth !== undefined && obj2.maxHealth !== undefined)
      ) {
        player = obj2;
        enemyBullet = obj1;
      } else {
        console.error("playerHitByBullet: Could not identify player and bullet objects");
        return;
      }

      const bulletDamage = enemyBullet.damage || 1;

      const bulletVelX = enemyBullet.body ? enemyBullet.body.velocity.x : 0;
      const bulletVelY = enemyBullet.body ? enemyBullet.body.velocity.y : 0;

      enemyBullet.destroy();

      if (!player.isInvulnerable) {
        if (typeof player.takeDamage !== "function") {
          console.error("CRITICAL ERROR: player.takeDamage is not a function!");
          if (this.player && typeof this.player.takeDamage === "function") {
            player = this.player;
          } else {
            return;
          }
        }

        const killed = player.takeDamage(bulletDamage);

        if (killed) {
          this.events.emit("playerDied");
        } else {
          const knockbackForce = 150 + bulletDamage * 30;

          const knockbackX = bulletVelX > 0 ? knockbackForce : -knockbackForce;
          const knockbackY = bulletVelY > 0 ? knockbackForce : -knockbackForce;

          player.setVelocity(knockbackX * 0.5, knockbackY * 0.3);

          this.cameras.main.shake(100, 0.01);

          player.setTint(0xff0000);
          this.time.delayedCall(100, () => {
            if (player.active) player.clearTint();
          });
        }
      }
    } catch (error) {
      console.error("Player hit by bullet error:", error);
      if (enemyBullet && enemyBullet.destroy) {
        enemyBullet.destroy();
      }
    }
  }

  bulletClash(playerBullet, enemyBullet) {
    try {
      const clashX = (playerBullet.x + enemyBullet.x) / 2;
      const clashY = (playerBullet.y + enemyBullet.y) / 2;

      const flash = this.add.circle(clashX, clashY, 8, 0xffff00);
      flash.setAlpha(0.8);

      this.tweens.add({
        targets: flash,
        alpha: 0,
        scale: 2,
        duration: 150,
        onComplete: () => flash.destroy(),
      });

      playerBullet.destroy();
      enemyBullet.destroy();
    } catch (error) {
      console.error("Bullet clash error:", error);
      if (playerBullet && playerBullet.destroy) {
        playerBullet.destroy();
      }
      if (enemyBullet && enemyBullet.destroy) {
        enemyBullet.destroy();
      }
    }
  }

  onLevelStarted() {
    this.displayMessage("LEVEL START!", {
      fontSize: "36px",
      fill: "#00ff00",
      strokeThickness: 3,
      duration: 2000,
    });
  }

  onWaveStarted(data) {
    this.displayMessage(`Part ${data.part} - Wave ${data.wave}`, {
      fontSize: "24px",
      fill: "#ffffff",
      strokeThickness: 2,
      duration: 1500,
    });
  }

  onWaveCompleted(data) {
    this.displayMessage("WAVE COMPLETE!", {
      fontSize: "20px",
      fill: "#ffff00",
      strokeThickness: 2,
      duration: 1000,
      fadeOutDuration: 300,
    });
  }

  onPartCompleted(data) {
    this.displayMessage(`PART ${data.part} COMPLETE!`, {
      fontSize: "28px",
      fill: "#00ffff",
      strokeThickness: 3,
      duration: 2000,
    });

    this.cameras.main.flash(500, 255, 255, 255, false);
  }

  onBossFightStarted(data) {
    this.displayMessage(data.bossType === "boss" ? "FINAL BOSS!" : "BOSS FIGHT!", {
      fontSize: "36px",
      fill: "#ff0000",
      strokeThickness: 4,
      duration: 3000,
      fadeOutDuration: 1000,
    });

    this.cameras.main.shake(1000, 0.02);
    this.cameras.main.flash(1000, 255, 0, 0, false);
  }

  onBossDefeated(data) {
    this.displayMessage(data.bossType === "boss" ? "VICTORY!" : "BOSS DEFEATED!", {
      fontSize: "36px",
      fill: "#00ff00",
      strokeThickness: 4,
      duration: 4000,
      fadeOutDuration: 1000,
    });

    this.cameras.main.flash(1000, 255, 255, 255, false);
  }

  onLevelCompleted() {
    this.saveHighScore();

    this.displayMessage("LEVEL COMPLETE!\nYOU ARE VICTORIOUS!", {
      fontSize: "32px",
      fill: "#ffff00",
      strokeThickness: 4,
      duration: 5000,
      fadeOutDuration: 1000,
    });

    this.cameras.main.flash(2000, 255, 255, 0, false);
    this.cameras.main.shake(500, 0.01);
  }

  triggerDebugVictory() {
    this.saveHighScore();

    this.time.removeAllEvents();

    if (this.waveManager) {
      this.waveManager.isWaveActive = false;
      this.waveManager.isBossFight = false;
      this.waveManager.enemiesSpawned = this.waveManager.expectedEnemyCount;
    }

    if (this.enemies && this.enemies.children) {
      const enemiesToDestroy = [...this.enemies.children.entries];
      enemiesToDestroy.forEach((enemy) => {
        if (enemy && enemy.active) {
          if (enemy.destroy) {
            enemy.destroy();
          }
        }
      });

      this.enemies.clear(true, true);
    }

    if (this.bullets) {
      this.bullets.clear(true, true);
    }
    if (this.enemyBullets) {
      this.enemyBullets.clear(true, true);
    }

    this.displayMessage("[DEBUG] Instant Victory!", {
      fontSize: "32px",
      fill: "#ff00ff",
      strokeThickness: 4,
      duration: 1500,
      fadeOutDuration: 300,
    });

    this.time.delayedCall(800, () => {
      this.onBossDefeated({ bossType: "boss" });

      this.time.delayedCall(1500, () => {
        this.onLevelCompleted();

        this.time.delayedCall(3000, () => {
          this.scene.start("EndgameScene");
        });
      });
    });
  }

  spawnEnemy(enemyType = "basic") {
    try {
      let x, y;

      const gameAreaWidth = this.gameAreaWidth;

      switch (enemyType) {
        case "basic":
          x = Phaser.Math.Between(50, gameAreaWidth - 50);
          y = Phaser.Math.Between(50, this.scale.height * 0.6);
          break;
        case "tough":
          x = Phaser.Math.Between(gameAreaWidth * 0.2, gameAreaWidth * 0.8);
          y = Phaser.Math.Between(50, this.scale.height * 0.5);
          break;
        case "miniboss":
          x = Phaser.Math.Between(gameAreaWidth * 0.3, gameAreaWidth * 0.7);
          y = Phaser.Math.Between(80, this.scale.height * 0.4);
          break;
        case "boss":
          x = Phaser.Math.Between(gameAreaWidth * 0.4, gameAreaWidth * 0.6);
          y = Phaser.Math.Between(100, this.scale.height * 0.3);
          break;
        default:
          x = Phaser.Math.Between(100, gameAreaWidth - 100);
          y = Phaser.Math.Between(50, this.scale.height * 0.5);
      }

      const enemy = new Enemy(this, x, y, enemyType);
      this.enemies.add(enemy);
    } catch (error) {
      console.error("Enemy spawn error:", error, "Enemy type:", enemyType);
    }
  }

  hitEnemy(bullet, enemy) {
    try {
      const bulletDamage = bullet.damage || 1;
      const isFreezeShot = bullet.isFreezeShot || false;

      bullet?.destroy();

      if (enemy?.active && enemy.takeDamage) {
        if (isFreezeShot && enemy.applyFreeze) {
          enemy.applyFreeze();
        }

        enemy.takeDamage(bulletDamage);
      }
    } catch (error) {
      console.error("Hit enemy error:", error);
      bullet?.destroy();
      enemy?.destroy();
    }
  }

  playerHitByEnemy(player, enemy) {
    try {
      if (player && player.active && enemy && enemy.active && enemy.damage) {
        const playerDied = player.takeDamage(enemy.damage);

        if (!playerDied) {
          if (enemy.onPlayerHit) {
            enemy.onPlayerHit();
          }

          const extraPushForce = 150;
          const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, player.x, player.y);

          player.body.velocity.x += Math.cos(angle) * extraPushForce;
          player.body.velocity.y += Math.sin(angle) * extraPushForce;

          enemy.body.velocity.x += -Math.cos(angle) * (extraPushForce * 0.5);
          enemy.body.velocity.y += -Math.sin(angle) * (extraPushForce * 0.5);
        }
      }
    } catch (error) {
      console.error("Player hit by enemy error:", error);
    }
  }

  handleEnemyDeath(enemy) {
    if (enemy && enemy.scoreValue) {
      this.score += enemy.scoreValue;
    }

    if (this.waveManager && enemy.waveManager === this.waveManager) {
      if (enemy.isBoss) {
        this.waveManager.onBossDefeated(enemy.enemyType);
      } else {
        this.waveManager.onEnemyDestroyed();
      }
    }
  }

  saveHighScore() {
    const finalScore = this.score || 0;
    localStorage.setItem("lastScore", finalScore);

    const previousBest = Number(localStorage.getItem("highScore")) || 0;
    const isNewRecord = finalScore > previousBest;
    localStorage.setItem("lastScoreIsNewRecord", isNewRecord ? "true" : "false");

    if (isNewRecord) {
      localStorage.setItem("highScore", finalScore);
    }
  }

  handlePowerUpDrop(dropData) {
    const powerUpType = dropData.powerUpType || "health";
    const powerUp = new PowerUp(this, dropData.x, dropData.y, powerUpType);
    this.powerUps.add(powerUp);

    const powerUpName = powerUpType === "fireRate" ? "Fire Rate boost" : "Health boost";
  }

  collectPowerUp(player, powerUp) {
    try {
      powerUp.collect(player);
    } catch (error) {
      console.error("collectPowerUp error:", error);

      if (powerUp && powerUp.destroy) {
        powerUp.destroy();
      }
    }
  }

  handlePowerUpCollection(data) {
    if (data.wasEffective) {
      if (data.type === "fireRate" || data.type === "freeze") {
        this.activePowerUps[data.type]++;
        this.updatePowerUpDisplay();
      }
    }
  }

  updatePowerUpDisplay() {
    const fireRateCount = this.activePowerUps.fireRate;
    const freezeCount = this.activePowerUps.freeze;

    if (fireRateCount > 0) {
      this.fireRateIcon.setVisible(true);
      this.fireRateCountText.setVisible(true);
      this.fireRateCountText.setText(`${fireRateCount}`);

      this.tweens.killTweensOf([this.fireRateIcon, this.fireRateCountText]);

      this.fireRateIcon.setScale(this.fireRateIconBaseScale);
      this.fireRateCountText.setScale(1);

      this.tweens.add({
        targets: [this.fireRateIcon, this.fireRateCountText],
        scaleX: this.fireRateIconBaseScale * 1.2,
        scaleY: this.fireRateIconBaseScale * 1.2,
        duration: 150,
        yoyo: true,
        ease: "Power2",
        onComplete: () => {
          this.fireRateIcon.setScale(this.fireRateIconBaseScale);
          this.fireRateCountText.setScale(1);
        },
      });
    }

    if (freezeCount > 0) {
      this.freezeIcon.setVisible(true);
      this.freezeCountText.setVisible(true);
      this.freezeCountText.setText(`${freezeCount}`);

      this.tweens.killTweensOf([this.freezeIcon, this.freezeCountText]);

      this.freezeIcon.setScale(this.freezeIconBaseScale);
      this.freezeCountText.setScale(1);

      this.tweens.add({
        targets: [this.freezeIcon, this.freezeCountText],
        scaleX: this.freezeIconBaseScale * 1.2,
        scaleY: this.freezeIconBaseScale * 1.2,
        duration: 150,
        yoyo: true,
        ease: "Power2",
        onComplete: () => {
          this.freezeIcon.setScale(this.freezeIconBaseScale);
          this.freezeCountText.setScale(1);
        },
      });
    }
  }

  handlePlayerDeath() {
    this.saveHighScore();

    this.player.setVelocity(0);

    this.physics.pause();

    if (this.activeMessages) {
      this.activeMessages.forEach((message) => {
        if (message && message.destroy) {
          message.destroy();
        }
      });
      this.activeMessages = [];
      this.messageYOffset = 0;
    }

    if (this.enemies) {
      this.enemies.clear(true, true);
    }

    if (this.bullets) {
      this.bullets.clear(true, true);
    }
    if (this.enemyBullets) {
      this.enemyBullets.clear(true, true);
    }

    if (this.waveManager) {
      this.waveManager.reset();
    }

    this.scene.start("GameOverScene");
  }

  pauseGame() {
    if (this.isPaused) return;

    this.isPaused = true;

    this.scene.launch("PauseScene");

    const pauseScene = this.scene.get("PauseScene");
    if (pauseScene) {
      pauseScene.events.off("resumeGame", this.resumeGame, this);
      pauseScene.events.off("returnToMainMenu", this.returnToMainMenu, this);
      pauseScene.events.off("retryLevel", this.retryLevel, this);

      pauseScene.events.once("resumeGame", this.resumeGame, this);
      pauseScene.events.once("returnToMainMenu", this.returnToMainMenu, this);
      pauseScene.events.once("retryLevel", this.retryLevel, this);

      pauseScene.events.once("create", () => {
        pauseScene.events.off("resumeGame", this.resumeGame, this);
        pauseScene.events.off("returnToMainMenu", this.returnToMainMenu, this);
        pauseScene.events.off("retryLevel", this.retryLevel, this);
        pauseScene.events.once("resumeGame", this.resumeGame, this);
        pauseScene.events.once("returnToMainMenu", this.returnToMainMenu, this);
        pauseScene.events.once("retryLevel", this.retryLevel, this);
      });
    }

    this.physics.pause();

    this.anims.pauseAll();

    this.time.paused = true;
  }
  resumeGame() {
    if (!this.isPaused) return;

    this.isPaused = false;

    this.physics.resume();

    this.anims.resumeAll();

    this.time.paused = false;

    this.scene.stop("PauseScene");
  }

  returnToMainMenu() {
    if (this.isCleaningUp) {
      return;
    }
    this.isCleaningUp = true;

    this.isPaused = false;

    this.time.paused = false;

    this.physics.resume();

    this.cleanupGameObjects();

    this.scene.stop("PauseScene");

    this.scene.start("MenuScene");
  }

  retryLevel() {
    if (this.isCleaningUp) {
      return;
    }
    this.isCleaningUp = true;
    this.isPaused = false;
    this.time.paused = false;
    this.physics.resume();
    this.cleanupGameObjects();
    this.scene.stop("PauseScene");
    this.scene.restart();
  }

  cleanupGameObjects() {
    try {
      if (this.player && this.player.active && this.player.body) {
        try {
          this.player.setVelocity(0, 0);
        } catch (error) {
          console.warn("Could not set player velocity:", error);
        }

        try {
          if (this.player.destroy) {
            this.player.destroy();
          }
        } catch (error) {
          console.warn("Could not destroy player:", error);
        }
      }

      if (this.enemies) {
        this.enemies.clear(true, true);
      }

      if (this.bullets) {
        this.bullets.clear(true, true);
      }
      if (this.enemyBullets) {
        this.enemyBullets.clear(true, true);
      }
      if (this.powerUps) {
        this.powerUps.clear(true, true);
      }

      if (this.activeMessages) {
        this.activeMessages.forEach((message) => {
          if (message && message.destroy) {
            message.destroy();
          }
        });
        this.activeMessages = [];
        this.messageYOffset = 0;
      }

      if (this.waveManager) {
        try {
          this.waveManager.events.off("levelStarted", this.onLevelStarted, this);
          this.waveManager.events.off("waveStarted", this.onWaveStarted, this);
          this.waveManager.events.off("waveCompleted", this.onWaveCompleted, this);
          this.waveManager.events.off("partCompleted", this.onPartCompleted, this);
          this.waveManager.events.off("bossFightStarted", this.onBossFightStarted, this);
          this.waveManager.events.off("bossDefeated", this.onBossDefeated, this);
          this.waveManager.events.off("levelCompleted", this.onLevelCompleted, this);

          this.waveManager.currentPart = 1;
          this.waveManager.currentWave = 1;
          this.waveManager.isWaveActive = false;
          this.waveManager.isBossFight = false;
          this.waveManager.enemiesRemaining = 0;
          this.waveManager.expectedEnemyCount = 0;
          this.waveManager.enemiesSpawned = 0;

          this.waveManager.destroy();
          this.waveManager = null;
        } catch (error) {
          console.warn("Could not cleanup wave manager:", error);
        }
      }

      try {
        this.events.off("playerDied", this.handlePlayerDeath, this);
        this.events.off("enemyDied", this.handleEnemyDeath, this);
        this.events.off("powerUpDropped", this.handlePowerUpDrop, this);
        this.events.off("powerUpCollected", this.handlePowerUpCollection, this);
      } catch (error) {
        console.warn("Could not cleanup scene events:", error);
      }

      try {
        this.time.removeAllEvents();
        this.tweens.killAll();
      } catch (error) {
        console.warn("Could not cleanup timers/tweens:", error);
      }

      if (this.starfield) {
        this.starfield.destroy();
        this.starfield = null;
      }
    } catch (error) {
      console.error("GameScene cleanup error:", error);
    }
  }

  shutdown() {
    try {
      if (this.isCleaningUp) {
        return;
      }

      if (this.gameMusic) {
        this.gameMusic.stop();
        this.gameMusic = null;
      }

      this.cleanupGameObjects();

      this.isCleaningUp = false;
    } catch (error) {
      console.error("GameScene shutdown error:", error);
      this.isCleaningUp = false;
    }
  }

  toggleHitboxes() {
    this.showHitboxes = !this.showHitboxes;
    this.physics.world.drawDebug = this.showHitboxes;

    if (this.showHitboxes) {
      this.physics.world.debugGraphic.clear();
      this.displayMessage("Hitboxes: ON", {
        fontSize: "18px",
        fill: "#ffff00",
        strokeThickness: 2,
        duration: 1000,
        fadeOutDuration: 200,
      });
    } else {
      if (this.physics.world.debugGraphic) {
        this.physics.world.debugGraphic.clear();
      }
      this.displayMessage("Hitboxes: OFF", {
        fontSize: "18px",
        fill: "#888888",
        strokeThickness: 2,
        duration: 1000,
        fadeOutDuration: 200,
      });
    }
  }
}
