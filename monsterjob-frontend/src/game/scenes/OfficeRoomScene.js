import Phaser from 'phaser';
import { preloadCreatureSprites } from '../creatureSprites';
import { ensureSparkTexture, createDetailPanel, renderCreature } from '../creatureRenderer';
import { layoutRoom, CELL_WIDTH, CELL_HEIGHT, WALL_HEIGHT, PROP_WIDTH, PROP_HEIGHT } from '../stations';
import { preloadRoomArt, hasRoomArt, drawRoomTiles, hasStationProp, addStationProp, decorKeys } from '../roomArt';

// One reusable scene for all 5 job-category rooms (Labor, Service, Creative,
// Craft, Combat) - which category to show is passed in via init(data) when
// the scene starts, e.g. this.scene.start('OfficeRoomScene', { category: 'Labor' }).
//
// The room is wider than the 480x320 canvas (see stations.js) and the camera
// pans sideways: drag the floor, or use the arrow buttons. Each working
// creature (from the registry's officeByCategory, kept up to date by
// PhaserGame.jsx) stands at the station of the job it is doing and plays its
// work animation. Rooms with code-drawn art (roomArt.js) show their tiles
// and station props; the others keep grey placeholder stations.
//
// PhaserGame.jsx restarts this scene on every data change, so the pan
// position is kept in the registry per category and restored in create().

const CATEGORY_THEME = {
  Labor: { wall: 0x3a2f1f, floor: [0x4a3a26, 0x52422c], accent: 0x8f7a5a, label: 'Labor Yard' },
  Service: { wall: 0x1f2a3a, floor: [0x263349, 0x2c3b52], accent: 0x4d8fe8, label: 'Service Floor' },
  Creative: { wall: 0x2f1f3a, floor: [0x3a2649, 0x422c52], accent: 0xb06be8, label: 'Creative Studio' },
  Craft: { wall: 0x3a2f1a, floor: [0x4a3a20, 0x524228], accent: 0xe8a33d, label: 'Craft Workshop' },
  Combat: { wall: 0x3a1f1f, floor: [0x492626, 0x522c2c], accent: 0xe8643d, label: 'Combat Arena' }
};

const TEXT = { fontFamily: 'monospace', color: '#f4ecd8' };
// Labels drawn straight onto the floor get a dark outline so they stay
// readable on every room's floor, light or dark.
const FLOOR_TEXT = { ...TEXT, stroke: '#1a1410', strokeThickness: 3 };
const PAN_STEP = CELL_WIDTH; // one column of stations per arrow click
const DRAG_THRESHOLD = 4; // px of pointer travel before a press counts as a drag

export default class OfficeRoomScene extends Phaser.Scene {
  constructor() {
    super('OfficeRoomScene');
  }

  init(data) {
    this.category = data?.category || 'Labor';
  }

  preload() {
    preloadCreatureSprites(this);
    preloadRoomArt(this);
  }

  create() {
    const { width: viewWidth, height } = this.cameras.main;
    const theme = CATEGORY_THEME[this.category] || CATEGORY_THEME.Labor;
    const creatures = (this.registry.get('officeByCategory') || {})[this.category] || [];
    const jobs = (this.registry.get('officeJobsByCategory') || {})[this.category] || [];
    const jobsByName = new Map(jobs.map((job) => [job.name, job]));

    const room = layoutRoom(this.category, creatures);
    this.roomWidth = room.width;
    this.viewWidth = viewWidth;

    this.hasArt = hasRoomArt(this, this.category);
    if (this.hasArt) drawRoomTiles(this, this.category, room.width, height);
    else this.drawRoomBackground(room.width, height, theme);

    ensureSparkTexture(this);
    const { showDetail } = createDetailPanel(this, viewWidth, height);

    room.cells.forEach((cell) => this.drawCell(cell, theme, jobsByName, showDetail));

    // Decoration in any grid cell no station uses (only rooms with art).
    if (this.hasArt) {
      decorKeys(this.category).forEach((key, i) => {
        const cell = room.freeCells[i];
        if (!cell) return;
        const bottom = cell.prop.y + PROP_HEIGHT / 2;
        this.add.ellipse(cell.prop.x, bottom - 2, 92, 14, 0x1a1410, 0.3);
        addStationProp(this, this.category, key, cell.prop.x, bottom);
      });
    }

    // Workers are drawn after every station so a creature is never hidden
    // behind the next cell's prop.
    let index = 0;
    room.cells.forEach((cell) => {
      cell.workers.forEach(({ creature, x, y }) => {
        renderCreature(this, creature, x, y, index++, showDetail, { showWorkingBadge: false });
      });
      if (cell.overflow > 0) this.drawOverflow(cell);
    });

    if (creatures.length === 0) {
      this.add
        .text(viewWidth / 2, height / 2 + 20, `No creatures working in\n${theme.label} right now`, {
          ...TEXT,
          fontSize: '11px',
          align: 'center',
          backgroundColor: '#1a1410cc',
          padding: { x: 8, y: 6 }
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(900);
    }

    this.setUpCamera(theme);
    this.drawFixedUI(theme);
  }

  // ---- room ---------------------------------------------------------------

  drawRoomBackground(roomWidth, height, theme) {
    this.add.rectangle(roomWidth / 2, WALL_HEIGHT / 2, roomWidth, WALL_HEIGHT, theme.wall);

    const plankHeight = 32; // one floor tile at 2x
    for (let y = WALL_HEIGHT; y < height; y += plankHeight) {
      const shade = theme.floor[Math.floor((y - WALL_HEIGHT) / plankHeight) % 2];
      const bandHeight = Math.min(plankHeight, height - y);
      this.add
        .rectangle(roomWidth / 2, y + bandHeight / 2, roomWidth, bandHeight, shade)
        .setStrokeStyle(1, theme.wall, 0.3);
    }
  }

  // One grid cell: a grey placeholder prop with the station's name under it,
  // clickable to list the jobs worked there. A floor cell has only a label.
  drawCell(cell, theme, jobsByName, showDetail) {
    const { station } = cell;

    if (cell.isFloor) {
      this.add
        .rectangle(cell.x + CELL_WIDTH / 2, cell.y + CELL_HEIGHT / 2, CELL_WIDTH - 12, CELL_HEIGHT - 12)
        .setStrokeStyle(1, theme.accent, 0.5);
      this.add.text(cell.x + 12, cell.y + 8, station.label, { ...FLOOR_TEXT, fontSize: '8px' }).setAlpha(0.8);
      return;
    }

    const bottom = cell.prop.y + PROP_HEIGHT / 2;
    let prop;
    if (this.hasArt && hasStationProp(this.category, station.key)) {
      // Ground shadow under the prop, then the prop itself; only its drawn
      // pixels are clickable, not the transparent corners of its frame.
      this.add.ellipse(cell.prop.x, bottom - 2, 92, 14, 0x1a1410, 0.3);
      prop = addStationProp(this, this.category, station.key, cell.prop.x, bottom).setInteractive({
        pixelPerfect: true,
        useHandCursor: true
      });
    } else {
      prop = this.add
        .rectangle(cell.prop.x, cell.prop.y, PROP_WIDTH, PROP_HEIGHT, 0x6e6862)
        .setStrokeStyle(2, 0x1a1410)
        .setInteractive({ useHandCursor: true });
      // A strip of the room's accent colour on top, so placeholders read as
      // belonging to this room until the real props are drawn.
      this.add.rectangle(cell.prop.x, cell.prop.y - PROP_HEIGHT / 2 + 4, PROP_WIDTH - 4, 6, theme.accent);
    }

    const label = this.add
      .text(cell.prop.x, bottom + 4, station.label, { ...FLOOR_TEXT, fontSize: '8px', align: 'center' })
      .setOrigin(0.5, 0);

    prop.on('pointerover', () => label.setColor('#e8a33d'));
    prop.on('pointerout', () => label.setColor('#f4ecd8'));
    prop.on('pointerup', () => {
      if (this.dragged) return;
      showDetail(stationSummaryText(station, jobsByName, cell));
    });
  }

  // "+N" bubble on the last standing spot when more creatures work at a
  // station than it has spots for. Gold in every room, so it stands out on
  // any floor.
  drawOverflow(cell) {
    const last = cell.workers[cell.workers.length - 1];
    this.add
      .text(last.x + 24, last.y - 30, `+${cell.overflow}`, {
        ...TEXT,
        fontSize: '9px',
        color: '#1a1410',
        backgroundColor: '#e8a33d',
        padding: { x: 3, y: 1 }
      })
      .setOrigin(0.5)
      .setDepth(50);
  }

  // ---- panning ------------------------------------------------------------

  setUpCamera() {
    const camera = this.cameras.main;
    camera.setBounds(0, 0, this.roomWidth, camera.height);
    this.maxScroll = Math.max(this.roomWidth - this.viewWidth, 0);
    this.scrollKey = `roomScroll:${this.category}`;
    camera.scrollX = Phaser.Math.Clamp(this.registry.get(this.scrollKey) || 0, 0, this.maxScroll);

    // Drag anywhere to pan. A press that travels more than a few pixels is a
    // drag, and then the release does not count as a click on a station.
    this.dragged = false;
    let pressX = 0;
    this.input.on('pointerdown', (pointer) => {
      pressX = pointer.x;
      this.dragged = false;
      this.panTween?.stop();
    });
    this.input.on('pointermove', (pointer) => {
      if (!pointer.isDown || this.maxScroll === 0) return;
      if (Math.abs(pointer.x - pressX) > DRAG_THRESHOLD) this.dragged = true;
      if (this.dragged) this.scrollTo(camera.scrollX - (pointer.x - pointer.prevPosition.x));
    });
  }

  scrollTo(x) {
    const camera = this.cameras.main;
    camera.scrollX = Phaser.Math.Clamp(x, 0, this.maxScroll);
    this.registry.set(this.scrollKey, camera.scrollX);
    this.updateArrows();
  }

  panBy(dx) {
    const camera = this.cameras.main;
    const target = Phaser.Math.Clamp(Math.round((camera.scrollX + dx) / PAN_STEP) * PAN_STEP, 0, this.maxScroll);
    this.panTween?.stop();
    this.panTween = this.tweens.addCounter({
      from: camera.scrollX,
      to: target,
      duration: 250,
      ease: 'Sine.easeInOut',
      onUpdate: (tween) => this.scrollTo(Math.round(tween.getValue()))
    });
  }

  // ---- fixed UI (does not scroll with the room) --------------------------

  drawFixedUI(theme) {
    const { height } = this.cameras.main;
    const fixed = (obj, depth = 800) => obj.setScrollFactor(0).setDepth(depth);

    // Dark plate behind the title so it stays readable over the wall art.
    fixed(
      this.add
        .text(this.viewWidth / 2, 7, theme.label, {
          ...TEXT,
          fontSize: '13px',
          color: '#e8a33d',
          backgroundColor: '#1a1410d9',
          padding: { x: 8, y: 3 }
        })
        .setOrigin(0.5, 0)
    );

    const backButton = fixed(
      this.add
        .rectangle(40, 20, 60, 22, 0x1a1410, 0.85)
        .setStrokeStyle(2, theme.accent)
        .setInteractive({ useHandCursor: true })
    );
    fixed(this.add.text(40, 20, '< Office', { ...TEXT, fontSize: '9px' }).setOrigin(0.5), 801);
    backButton.on('pointerover', () => backButton.setAlpha(1));
    backButton.on('pointerout', () => backButton.setAlpha(0.85));
    backButton.on('pointerup', () => this.scene.start('BootScene'));

    // Arrow buttons at the screen edges, centred on the floor. Hidden at the
    // end of the room they would scroll towards.
    const arrowY = WALL_HEIGHT + (height - WALL_HEIGHT) / 2;
    const makeArrow = (x, glyph, dx) => {
      const button = fixed(
        this.add
          .rectangle(x, arrowY, 22, 40, 0x1a1410, 0.8)
          .setStrokeStyle(2, theme.accent)
          .setInteractive({ useHandCursor: true })
      );
      const label = fixed(this.add.text(x, arrowY, glyph, { ...TEXT, fontSize: '14px' }).setOrigin(0.5), 801);
      button.on('pointerover', () => button.setAlpha(1));
      button.on('pointerout', () => button.setAlpha(0.8));
      button.on('pointerup', () => this.panBy(dx));
      return [button, label];
    };
    this.leftArrow = makeArrow(14, '<', -PAN_STEP);
    this.rightArrow = makeArrow(this.viewWidth - 14, '>', PAN_STEP);
    this.updateArrows();
  }

  updateArrows() {
    if (!this.leftArrow) return;
    const scroll = this.cameras.main.scrollX;
    this.leftArrow.forEach((obj) => obj.setVisible(scroll > 0));
    this.rightArrow.forEach((obj) => obj.setVisible(scroll < this.maxScroll));
  }
}

// Detail-panel text for a station: its name and how many work there, then
// its jobs with level, pay and duration, two per line - the panel fits three
// lines and a station has at most three jobs.
function stationSummaryText(station, jobsByName, cell) {
  const working = cell.workers.length + cell.overflow;
  const jobs = station.jobs.map((name) => {
    const job = jobsByName.get(name);
    if (!job) return name;
    return `${name} Lv.${job.requiredStats?.minimumLevel ?? 1}+ 💰${job.baseSalary} ${job.durationMinutes}m`;
  });
  const lines = [`${station.label} - ${working} working`];
  for (let i = 0; i < jobs.length; i += 2) lines.push(jobs.slice(i, i + 2).join('  ·  '));
  return lines.join('\n');
}
