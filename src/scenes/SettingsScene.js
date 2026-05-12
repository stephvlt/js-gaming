import Phaser from "phaser";
import { addBackButton } from "../utils/Buttons.js";
import { Buttons } from "../utils/Buttons.js";
import KeyboardNavigation from "../utils/KeyboardNavigation.js";

export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super("SettingsScene");
    this.menuItems = [];
    this.keyboardNavigation = null;
    this.volumeControls = {};
    this.backButton = null;
  }

  create() {
    this.sound.stopAll()
    
    const mainVolume = Number(localStorage.getItem("mainVolume")) || 100;
    const volumeEnabled = localStorage.getItem("mainVolumeEnabled") !== "false";
    const effectiveVolume = volumeEnabled ? (mainVolume / 100 * 0.5) : 0;
    
    this.titleMusic = this.sound.add('title-screen', { 
      volume: effectiveVolume, 
      loop: true 
    })
    
    if (this.titleMusic) {
      this.titleMusic.play()
    }

    this.initializeAudioSettings()

    this.menuItems = [];
    const centerX = this.scale.width / 2;
    let y = 100;

    this.add
      .text(centerX, y, "⚙️ SETTINGS ⚙️", {
        fontSize: "42px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    y += 70;

    this.createVolumeControl("Main Volume", y, "mainVolume", 0);
    y += 90;

    const fullscreenButton = new Buttons(this, centerX, y, "Fullscreen: OFF", {
      fontSize: "24px",
      color: "#ffffff",
      hoverColor: "#00ffff",
      backgroundColor: "transparent",
      onClick: () => {
        if (!this.scale.isFullscreen) {
          this.scale.startFullscreen();
          fullscreenButton.setText("Fullscreen: ON");
        } else {
          this.scale.stopFullscreen();
          fullscreenButton.setText("Fullscreen: OFF");
        }
      },
    });

    fullscreenButton.on("pointerover", () => {
      if (this.keyboardNavigation) {
        this.keyboardNavigation.setSelectedIndex(1);
      }
    });

    this.menuItems.push(fullscreenButton);
    y += 50;

    const debugEnabled = localStorage.getItem("debugMode") === "true";
    const debugButton = new Buttons(this, centerX, y, `Debug Mode: ${debugEnabled ? "ON" : "OFF"}`, {
      fontSize: "24px",
      color: "#ffffff",
      hoverColor: "#00ffff",
      backgroundColor: "transparent",
      onClick: () => {
        const newValue = localStorage.getItem("debugMode") !== "true";
        localStorage.setItem("debugMode", newValue);
        debugButton.setText(`Debug Mode: ${newValue ? "ON" : "OFF"}`);
        this.scene.restart();
      },
    });

    debugButton.on("pointerover", () => {
      if (this.keyboardNavigation) {
        this.keyboardNavigation.setSelectedIndex(2);
      }
    });

    this.menuItems.push(debugButton);

    this.setupKeyboardNavigation();
    
    this.backButton = addBackButton(this, "MenuScene");
  }

  createVolumeControl(label, y, storageKey, menuIndex) {
    const centerX = this.scale.width / 2;
    const barWidth = 100;
    let volume = Number(localStorage.getItem(storageKey)) || 100;
    let enabled = localStorage.getItem(`${storageKey}Enabled`);
    if (enabled === null) enabled = "true";
    enabled = enabled === "true";

    const leftX = centerX - 260;
    const labelText = this.add
      .text(leftX, y, `${label}: ${enabled ? "ON" : "OFF"}`, {
        fontSize: "20px",
        color: "#ffffff",
      })
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true });

    const bar = this.add.rectangle(centerX, y, barWidth, 6, 0xffffff).setOrigin(0.5);
    const knobX = bar.x - barWidth / 2 + (volume / 100) * barWidth;
    const knob = this.add.rectangle(knobX, y, 10, 20, 0x00ffff).setInteractive({ draggable: true });

    const valueText = this.add
      .text(centerX + 120, y, `${volume}%`, {
        fontSize: "20px",
        color: "#00ffff",
      })
      .setOrigin(0.5);

    const sliderControl = {
      type: "slider",
      storageKey: storageKey,
      label: label,
      labelText: labelText,
      knob: knob,
      bar: bar,
      valueText: valueText,
      volume: volume,
      enabled: enabled,
      setStyle: (style) => labelText.setStyle(style),
      updateVolume: (newVolume) => {
        volume = Math.max(0, Math.min(100, newVolume));
        const knobX = bar.x - barWidth / 2 + (volume / 100) * barWidth;
        knob.x = knobX;
        valueText.setText(`${volume}%`);
        localStorage.setItem(storageKey, volume);
        sliderControl.volume = volume;
        
        if (storageKey === "mainVolume") {
          this.updateMusicVolume(volume / 100);
        }
      },
    };

    if (!this.volumeControls) this.volumeControls = {};
    this.volumeControls[storageKey] = sliderControl;

    labelText.on("pointerdown", () => {
      enabled = !enabled;
      localStorage.setItem(`${storageKey}Enabled`, enabled);
      labelText.setText(`${label}: ${enabled ? "ON" : "OFF"}`);
      sliderControl.enabled = enabled;
      
      if (storageKey === "mainVolume") {
        this.updateMusicVolume(enabled ? (volume / 100) : 0);
      }
    });

    labelText.on("pointerover", () => {
      if (this.keyboardNavigation) {
        this.keyboardNavigation.setSelectedIndex(menuIndex);
      }
    });

    knob.on("drag", (pointer, dragX) => {
      const minX = bar.x - barWidth / 2;
      const maxX = bar.x + barWidth / 2;
      dragX = Phaser.Math.Clamp(dragX, minX, maxX);
      knob.x = dragX;

      volume = Math.round(((dragX - minX) / barWidth) * 100);
      valueText.setText(`${volume}%`);
      localStorage.setItem(storageKey, volume);
      sliderControl.volume = volume;
      
      if (storageKey === "mainVolume") {
        this.updateMusicVolume(volume / 100);
      }
    });

    this.menuItems.push(sliderControl);
  }

  setupKeyboardNavigation() {
    this.keyboardNavigation = new KeyboardNavigation(this, this.menuItems, {
      selectedColor: "#00ffff",
      defaultColor: "#ffffff",
    });

    this.keyboardNavigation.setOnSelect((item, index) => {
      const currentIndex = this.keyboardNavigation.selectedIndex;

      if (item.type === "slider") {
        item.labelText.emit("pointerdown");
      } else if (item.options && item.options.onClick) {
        item.options.onClick();
      } else {
        item.emit("pointerdown");
      }

      this.time.delayedCall(10, () => {
        if (this.keyboardNavigation) {
          this.keyboardNavigation.selectedIndex = currentIndex;
          this.keyboardNavigation.highlightSelection();
        }
      });
    });

    this.keyboardNavigation.highlightSelection();
  }

  update() {
    if (this.keyboardNavigation) {
      this.keyboardNavigation.update();
    }
  }

  getLabel(key) {
    switch (key) {
      case "mainVolume":
        return "Main Volume";
      case "musicVolume":
        return "Music Volume";
      case "sfxVolume":
        return "SFX Volume";
      default:
        return key;
    }
  }

  showMessage(msg) {
    if (!this.messageStack) this.messageStack = [];

    const baseY = this.scale.height - 60;
    const offset = this.messageStack.length * -30;

    const msgText = this.add
      .text(this.scale.width / 2, baseY + offset, msg, {
        fontSize: "18px",
        color: "#aaa",
      })
      .setOrigin(0.5);

    this.messageStack.push(msgText);

    this.time.delayedCall(3000, () => {
      msgText.destroy();
      this.messageStack = this.messageStack.filter((t) => t !== msgText);
      this.realignMessages();
    });
  }

  realignMessages() {
    const baseY = this.scale.height - 60;
    this.messageStack.forEach((text, index) => {
      text.setY(baseY - index * 30);
    });
  }

  updateMusicVolume(volumeLevel) {
    if (this.titleMusic && this.titleMusic.setVolume) {
      this.titleMusic.setVolume(volumeLevel * 0.5);
    }
    
    this.game.sound.volume = volumeLevel;
  }

  initializeAudioSettings() {
    const mainVolume = Number(localStorage.getItem("mainVolume")) || 100;
    const volumeEnabled = localStorage.getItem("mainVolumeEnabled") !== "false";
    const effectiveVolume = volumeEnabled ? (mainVolume / 100) : 0;
    
    this.updateMusicVolume(effectiveVolume);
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

    if (this.backButton) {
      this.backButton.destroy();
      this.backButton = null;
    }

    this.menuItems.forEach((item) => {
      if (item && !item.isDestroyed && item.destroy) {
        item.destroy();
      }
    });
    this.menuItems = [];
  }
}
