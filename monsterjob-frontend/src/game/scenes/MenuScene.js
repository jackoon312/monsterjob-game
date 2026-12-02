import Phaser from 'phaser';
import { preloadCreatureSprites, createCreatureSprite } from '../creatureSprites';
import { preloadRoomArt, hasRoomArt, drawRoomTiles } from '../roomArt';
import { preloadPixelFont, addLabel } from '../pixelText';
import { preloadUiFrames, addFrame } from '../uiFrames';
import { preloadUiIcons } from '../uiIcons';

// Title screen, and the first scene to run, so it also starts loading all
// the game's art. Shows the Main Office's wall and floor, the code-drawn
// logo, a row of creatures idling (taking turns to do their happy work
// hop) and a wooden Start button that hands off to BootScene (the office).
// Every piece falls back to plain shapes or text if its art is missing.

const LOGO_KEY = 'ui-logo';

// The creatures on parade: one from each type family and rarity.
const PARADE = ['flamicore', 'aquorb', 'voltix', 'crystalsprite', 'infernodrake', 'sylphant'].map((name) => ({
  spriteAssetPath: `/assets/creatures/${name}.png`
}));

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  preload() {
    preloadCreatureSprites(this);
    preloadRoomArt(this); // start early, so the first room visit has it
    preloadPixelFont(this);
    preloadUiFrames(this);
    preloadUiIcons(this);
    if (!this.textures.exists(LOGO_KEY)) this.load.image(LOGO_KEY, `${import.meta.env.BASE_URL}assets/ui/logo.png`);
  }

  create() {
    const { width, height } = this.cameras.main;

    // backdrop: the office's panelled wall and plank floor
    if (hasRoomArt(this, 'Office')) drawRoomTiles(this, 'Office', width, height);
    else this.add.rectangle(width / 2, height / 2, width, height, 0x2b2118);

    // a gold-trimmed sign board on the wall, holding the logo and tagline
    // (without the frame art, the tagline gets its own plate instead)
    const sign = addFrame(this, 'panel', width / 2, 54, 256, 70);
    if (this.textures.exists(LOGO_KEY)) this.add.image(width / 2, 44, LOGO_KEY).setScale(2);
    else addLabel(this, width / 2, 44, 'MonsterJob', { color: '#e8a33d', scale: 4, origin: [0.5, 0.5] });
    addLabel(this, width / 2, 74, 'Clock in your creatures', { origin: [0.5, 0.5], plate: sign ? null : { padX: 8, padY: 3 } });

    this.drawParade(width);

    // Start button: a wooden frame that lightens on hover; its label
    // blinks gold and cream so it reads as the thing to press
    const buttonY = 272;
    const face = addFrame(this, 'button', width / 2, buttonY, 132, 34);
    const hover = addFrame(this, 'buttonHover', width / 2, buttonY, 132, 34);
    const start = () => this.scene.start('BootScene');
    let button;
    if (face && hover) {
      hover.setVisible(false);
      button = face;
      face.on('pointerover', () => hover.setVisible(true));
      face.on('pointerout', () => hover.setVisible(false));
    } else {
      button = this.add.rectangle(width / 2, buttonY, 132, 34, 0xe8a33d).setStrokeStyle(2, 0x8a5a1a);
      button.on('pointerover', () => button.setFillStyle(0xc8842a));
      button.on('pointerout', () => button.setFillStyle(0xe8a33d));
    }
    button.setInteractive({ useHandCursor: true }).on('pointerdown', start);
    const label = addLabel(this, width / 2, buttonY, 'Start', { scale: 2, origin: [0.5, 0.5], depth: 1 });
    let lit = false;
    this.time.addEvent({
      delay: 600,
      loop: true,
      callback: () => {
        lit = !lit;
        label.setLabelColor(lit ? '#e8a33d' : '#f4ecd8');
      }
    });
  }

  // Six creatures standing on the floor, each on a soft shadow, idling;
  // every so often the next one in line does its work hop.
  drawParade(width) {
    const y = 186;
    const spacing = 66;
    const startX = width / 2 - (spacing * (PARADE.length - 1)) / 2;
    const sprites = PARADE.map((species, i) => {
      const x = startX + i * spacing;
      this.add.ellipse(x, y + 25, 44, 10, 0x1a1410, 0.4);
      const sprite = createCreatureSprite(this, species, false);
      return sprite ? sprite.setPosition(x, y).setScale(2) : null;
    }).filter(Boolean);
    if (sprites.length === 0) return;

    let turn = 0;
    this.time.addEvent({
      delay: 1400,
      loop: true,
      callback: () => {
        const sprite = sprites[turn % sprites.length];
        const idle = sprite.anims.currentAnim.key;
        sprite.play(idle.replace(/:idle$/, ':work'));
        this.time.delayedCall(750, () => sprite.play(idle));
        turn++;
      }
    });
  }
}
