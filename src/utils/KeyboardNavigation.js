import Phaser from "phaser";

export default class KeyboardNavigation {
  constructor(scene, menuItems = null, options = {}) {
    this.scene = scene;
    this.menuItems = menuItems;
    this.selectedIndex = 0;
    this.cursors = null;
    this.enterKey = null;
    this.backspaceKey = null;
    this.anyKey = null;
    this.onSelectCallback = null;
    this.onSelectionChangeCallback = null;
    this.onAnyKeyCallback = null;
    this.onBackspaceCallback = null;
    this.isDestroyed = false;
    
    this.lastSliderUpdate = 0;
    this.sliderUpdateDelay = 50;
    
    this.selectedColor = options.selectedColor || "#ffff00";
    this.defaultColor = options.defaultColor || "#ffffff";

    this.setupKeyboard();
  }

  getSelectedIndex() {
    return this.selectedIndex;
  }

  getSelectedItem() {
    return this.menuItems[this.selectedIndex];
  }

  setOnSelectionChange(callback) {
    this.onSelectionChangeCallback = callback;
  }

  setOnSelect(callback) {
    this.onSelectCallback = callback;
  }

  setOnAnyKey(callback) {
    this.onAnyKeyCallback = callback;
  }

  setOnBackspace(callback) {
    this.onBackspaceCallback = callback;
  }

  setupKeyboard() {
    this.cursors = this.scene.input.keyboard.createCursorKeys();
    this.enterKey = this.scene.input.keyboard.addKey("ENTER");
    this.backspaceKey = this.scene.input.keyboard.addKey("BACKSPACE");
    
    if (!this.menuItems) {
      this.anyKey = this.scene.input.keyboard.addKey('');
      this.scene.input.keyboard.on('keydown', this.handleAnyKey.bind(this));
    }
  }

  handleAnyKey(event) {
    if (this.onAnyKeyCallback) {
      this.onAnyKeyCallback(event);
    }
  }

  handleBackspace() {
    if (this.onBackspaceCallback) {
      this.onBackspaceCallback();
    }
  }

  handleSliderControl() {
    if (this.selectedIndex >= 0 && this.selectedIndex < this.menuItems.length) {
      const selectedItem = this.menuItems[this.selectedIndex];
      
      if (selectedItem && selectedItem.type === 'slider' && selectedItem.updateVolume) {
        const currentTime = this.scene.time.now;
        
        if (currentTime - this.lastSliderUpdate < this.sliderUpdateDelay) {
          return;
        }
        
        const isLeftPressed = this.cursors.left.isDown;
        const isRightPressed = this.cursors.right.isDown;
        
        if (isLeftPressed || isRightPressed) {
          const volumeChange = isRightPressed ? 1 : -1;
          const newVolume = selectedItem.volume + volumeChange;
          
          selectedItem.updateVolume(newVolume);
          this.lastSliderUpdate = currentTime;
        }
      }
    }
  }

  update() {
    if (this.isDestroyed) return;
    
    if (this.menuItems && this.menuItems.length > 0) {
      if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
        this.navigateUp();
      } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
        this.navigateDown();
      } else if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
        this.selectCurrentItem();
      } else if (Phaser.Input.Keyboard.JustDown(this.backspaceKey)) {
        this.handleBackspace();
      } else if (this.cursors.left.isDown || this.cursors.right.isDown) {
        this.handleSliderControl();
      }
    }
    else if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
      this.selectCurrentItem();
    } else if (Phaser.Input.Keyboard.JustDown(this.backspaceKey)) {
      this.handleBackspace();
    }
  }

  navigateUp() {
    this.selectedIndex = (this.selectedIndex - 1 + this.menuItems.length) % this.menuItems.length;
    this.highlightSelection();
  }

  navigateDown() {
    this.selectedIndex = (this.selectedIndex + 1) % this.menuItems.length;
    this.highlightSelection();
  }

  selectCurrentItem() {
    if (this.onSelectCallback) {
      if (this.menuItems && this.menuItems.length > 0 && this.selectedIndex >= 0 && this.selectedIndex < this.menuItems.length) {
        const selectedItem = this.menuItems[this.selectedIndex];
        this.onSelectCallback(selectedItem, this.selectedIndex);
      } else if (!this.menuItems) {
        this.onSelectCallback(null, -1);
      }
    }
  }

  highlightSelection() {
    if (this.isDestroyed || !this.menuItems || this.menuItems.length === 0) return;
    
    const validItems = this.menuItems.filter(item => {
      return item && 
             !item.isDestroyed &&
             (item.setStyle || item.setColor) &&
             !item.destroyed;
    });
    
    if (validItems.length !== this.menuItems.length) {
      this.menuItems = validItems;
    }
    
    if (this.selectedIndex >= this.menuItems.length) {
      this.selectedIndex = 0;
    }
    
    if (this.menuItems.length === 0) {
      console.warn('Aucun élément de menu valide trouvé');
      return;
    }
    
    this.menuItems.forEach((item) => {
      try {
        if (item.setColor) {
          item.setColor(this.defaultColor);
        } else if (item.setStyle) {
          item.setStyle({ color: this.defaultColor });
        }
      } catch (error) {
        console.warn('Item styling failed:', error.message);
      }
    });

    if (this.menuItems[this.selectedIndex]) {
      try {
        if (this.menuItems[this.selectedIndex].setColor) {
          this.menuItems[this.selectedIndex].setColor(this.selectedColor);
        } else if (this.menuItems[this.selectedIndex].setStyle) {
          this.menuItems[this.selectedIndex].setStyle({ color: this.selectedColor });
        }
      } catch (error) {
        console.warn('Selected item styling failed:', error.message);
      }
    }

    if (this.onSelectionChangeCallback) {
      this.onSelectionChangeCallback(this.selectedIndex);
    }
  }

  setSelectedIndex(index) {
    if (index >= 0 && index < this.menuItems.length) {
      this.selectedIndex = index;
      this.highlightSelection();
    }
  }

  destroy() {
    if (this.isDestroyed) return;
    
    this.isDestroyed = true;
    
    if (this.scene && this.scene.input && this.scene.input.keyboard) {
      this.scene.input.keyboard.off('keydown', this.handleAnyKey, this);
    }
    
    this.cursors = null;
    this.enterKey = null;
    this.backspaceKey = null;
    this.anyKey = null;
    this.menuItems = null;
    this.scene = null;
    this.onSelectCallback = null;
    this.onSelectionChangeCallback = null;
    this.onAnyKeyCallback = null;
    this.onBackspaceCallback = null;
    this.lastSliderUpdate = 0;
    this.sliderUpdateDelay = null;
  }
}
