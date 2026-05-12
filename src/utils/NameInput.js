import Phaser from 'phaser'

const ALLOWED_CHAR_REGEX = /^[a-zA-Z0-9 _-]$/

export default class NameInput {
  constructor(scene, x, y, options = {}) {
    this.scene = scene
    this.maxLength = options.maxLength || 12
    this.value = (options.initialValue || '').slice(0, this.maxLength)
    this.onSubmit = options.onSubmit || (() => {})
    this.onCancel = options.onCancel || (() => {})
    this.allowEmpty = options.allowEmpty === true

    this.isDestroyed = false

    const width = options.width || 320
    const height = options.height || 56

    this.background = scene.add.rectangle(x, y, width, height, 0x1a0d2e)
      .setStrokeStyle(2, 0xffd700)
      .setAlpha(0.95)

    this.placeholderText = scene.add.text(x - width / 2 + 16, y, 'Type your name...', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#666666'
    }).setOrigin(0, 0.5)

    this.textObject = scene.add.text(x - width / 2 + 16, y, this.value, {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#ffffff'
    }).setOrigin(0, 0.5)

    this.cursor = scene.add.rectangle(x, y, 2, 26, 0xffffff)

    this.hintText = scene.add.text(x, y + height / 2 + 18, '[ ENTER to save  •  ESC to skip ]', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#888888'
    }).setOrigin(0.5)

    this.updateDisplay()

    this.cursorBlink = scene.tweens.add({
      targets: this.cursor,
      alpha: { from: 1, to: 0 },
      duration: 500,
      yoyo: true,
      repeat: -1
    })

    this.keyHandler = this.handleKey.bind(this)
    scene.input.keyboard.on('keydown', this.keyHandler)
  }

  handleKey(event) {
    if (this.isDestroyed) return

    if (event.key === 'Enter') {
      const trimmed = this.value.trim()
      if (trimmed.length > 0 || this.allowEmpty) {
        event.preventDefault && event.preventDefault()
        this.onSubmit(trimmed)
      }
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault && event.preventDefault()
      this.onCancel()
      return
    }

    if (event.key === 'Backspace') {
      event.preventDefault && event.preventDefault()
      if (this.value.length > 0) {
        this.value = this.value.slice(0, -1)
        this.updateDisplay()
      }
      return
    }

    if (event.key && event.key.length === 1 && ALLOWED_CHAR_REGEX.test(event.key)) {
      if (this.value.length < this.maxLength) {
        this.value += event.key
        this.updateDisplay()
      }
    }
  }

  updateDisplay() {
    if (this.isDestroyed) return

    this.textObject.setText(this.value)
    this.placeholderText.setVisible(this.value.length === 0)

    const baseX = this.textObject.x
    const textWidth = this.textObject.width
    this.cursor.x = baseX + textWidth + 2
  }

  setVisible(visible) {
    if (this.isDestroyed) return
    this.background.setVisible(visible)
    this.textObject.setVisible(visible)
    this.placeholderText.setVisible(visible && this.value.length === 0)
    this.cursor.setVisible(visible)
    this.hintText.setVisible(visible)
  }

  destroy() {
    if (this.isDestroyed) return
    this.isDestroyed = true

    if (this.scene && this.scene.input && this.scene.input.keyboard) {
      this.scene.input.keyboard.off('keydown', this.keyHandler)
    }

    if (this.cursorBlink) {
      this.cursorBlink.stop()
      this.cursorBlink = null
    }

    if (this.background) this.background.destroy()
    if (this.textObject) this.textObject.destroy()
    if (this.placeholderText) this.placeholderText.destroy()
    if (this.cursor) this.cursor.destroy()
    if (this.hintText) this.hintText.destroy()

    this.background = null
    this.textObject = null
    this.placeholderText = null
    this.cursor = null
    this.hintText = null
    this.scene = null
  }
}
