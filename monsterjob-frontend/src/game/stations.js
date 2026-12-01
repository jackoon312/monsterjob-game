// Workstations for the five job-category rooms (ART_PLAN.md, Phase 2).
//
// Every seeded job (monsterjob-backend/seed/seedJobs.js) belongs to exactly
// one station; similar jobs share one. Jobs are matched by name, which is
// unique in the Job schema. A job that is not listed here (jobs can be
// created through the API) is not an error: its workers stand on an "open
// floor" cell instead.
//
// Room layout (option B): the visible canvas is 480x320, a room is wider and
// the camera pans sideways. Below a 64px back wall the floor is a grid of
// cells, two rows high, 320x128 each, so a room with six stations is three
// columns = 960px wide. Each cell holds one station prop (96x64, i.e. 48x32
// art pixels at 2x) on its left, with up to three workers standing beside it.

export const WALL_HEIGHT = 64;
export const CELL_WIDTH = 320;
export const CELL_HEIGHT = 128;
export const ROWS = 2;
export const PROP_WIDTH = 96;
export const PROP_HEIGHT = 64;

export const STATIONS = {
  Labor: [
    { key: 'quarry', label: 'Quarry & mine cart', jobs: ['Coal Miner', 'Quarry Driller', 'Stone Cutter'] },
    { key: 'field', label: 'Field & paddock', jobs: ['Farmer', 'Ranch Hand'] },
    { key: 'pond', label: 'Pond & well', jobs: ['Fisherman', 'Well Digger'] },
    { key: 'sawmill', label: 'Sawmill', jobs: ['Lumberjack'] },
    { key: 'scaffold', label: 'Scaffold', jobs: ['Construction Worker'] },
    { key: 'loading', label: 'Loading yard', jobs: ['Warehouse Loader', 'Delivery Runner', 'Street Sweeper'] }
  ],
  Service: [
    { key: 'frontdesk', label: 'Front desk', jobs: ['Receptionist', 'Concierge', 'Postal Carrier'] },
    { key: 'cafe', label: 'Café table', jobs: ['Waiter', 'Event Planner'] },
    { key: 'tourstop', label: 'Tour stop & bus', jobs: ['Tour Guide', 'Tour Bus Driver'] },
    { key: 'study', label: 'Study corner', jobs: ['Teacher', 'Tutor', 'Librarian'] },
    { key: 'radio', label: 'Radio booth', jobs: ['Radio Host'] },
    { key: 'flagtable', label: 'Flag table', jobs: ['Diplomat'] }
  ],
  Creative: [
    { key: 'easel', label: 'Easel & plinth', jobs: ['Painter', 'Sculptor'] },
    { key: 'stage', label: 'Stage', jobs: ['Musician', 'Composer'] },
    { key: 'filmset', label: 'Film set', jobs: ['Photographer', 'Film Director'] },
    { key: 'drafting', label: 'Drafting desks', jobs: ['Architect', 'Game Designer'] },
    { key: 'typewriter', label: 'Typewriter nook', jobs: ['Novelist'] },
    { key: 'dressform', label: 'Dress form', jobs: ['Fashion Designer'] }
  ],
  Craft: [
    { key: 'kitchen', label: 'Kitchen counter', jobs: ['Baker', 'Head Chef'] },
    { key: 'brewing', label: 'Vat & lab bench', jobs: ['Brewer', 'Alchemist'] },
    { key: 'forge', label: 'Forge & kiln', jobs: ['Blacksmith', 'Potter'] },
    { key: 'workbench', label: 'Workbench', jobs: ['Carpenter', 'Engineer'] },
    { key: 'loom', label: 'Loom', jobs: ['Tailor'] },
    { key: 'finework', label: 'Fine-work bench', jobs: ['Jeweler', 'Watchmaker'] }
  ],
  Combat: [
    { key: 'dummies', label: 'Training dummies', jobs: ['Duelist', 'Knight'] },
    { key: 'arena', label: 'Arena ring', jobs: ['Arena Fighter', 'Boss Battle Champion'] },
    { key: 'guardpost', label: 'Guard post', jobs: ['Guard'] },
    { key: 'bounty', label: 'Bounty board', jobs: ['Bounty Hunter', 'Mercenary'] },
    { key: 'beastpen', label: 'Beast pen', jobs: ['Monster Tamer'] }
  ]
};

// Standing spots, relative to a cell's top-left corner. Positions are the
// centre of a 2x creature sprite: the prop sits at the cell's left, the
// workers stand in a row beside it, and each worker's name label still fits
// inside the cell. A floor cell has no prop, so it fits four.
const PROP_POS = { x: 16 + PROP_WIDTH / 2, y: 20 + PROP_HEIGHT / 2 };
const STATION_SPOTS = [146, 216, 286].map((x) => ({ x, y: 62 })); // 70px apart, as in the Main Office
const FLOOR_SPOTS = [55, 125, 195, 265].map((x) => ({ x, y: 62 }));

const FLOOR = { key: 'floor', label: 'Open floor', jobs: [] };

export function stationForJob(category, jobName) {
  return (STATIONS[category] || []).find((station) => station.jobs.includes(jobName)) || null;
}

// Works out where everything in one room goes. `creatures` are the working
// creatures in that category, each carrying `currentJobName` (attached by
// OfficePage). Returns the room's width, one entry per used cell:
//   { station, isFloor, x, y, prop: {x, y} | null, workers: [{creature, x, y}], overflow }
// where overflow is how many workers did not fit on the cell's spots, and
// `freeCells` - grid cells left over (e.g. Combat has five stations in a
// six-cell room) as { x, y, prop: {x, y} }, where a room may put decoration.
export function layoutRoom(category, creatures) {
  const stations = STATIONS[category] || [];
  const byStation = new Map(stations.map((station) => [station.key, []]));
  const onFloor = [];

  creatures.forEach((creature) => {
    const station = stationForJob(category, creature.currentJobName);
    if (station) byStation.get(station.key).push(creature);
    else onFloor.push(creature);
  });

  // A floor cell exists only when some worker needs it, so a normal room
  // stays exactly 960px wide; an unknown job widens it by one column.
  const cellDefs = stations.map((station) => ({ station, isFloor: false, creatures: byStation.get(station.key) }));
  if (onFloor.length > 0) cellDefs.push({ station: FLOOR, isFloor: true, creatures: onFloor });

  const columns = Math.max(Math.ceil(cellDefs.length / ROWS), 1);
  const width = Math.max(columns * CELL_WIDTH, 480);

  const cells = cellDefs.map((def, index) => {
    const x = Math.floor(index / ROWS) * CELL_WIDTH;
    const y = WALL_HEIGHT + (index % ROWS) * CELL_HEIGHT;
    const spots = def.isFloor ? FLOOR_SPOTS : STATION_SPOTS;
    return {
      station: def.station,
      isFloor: def.isFloor,
      x,
      y,
      prop: def.isFloor ? null : { x: x + PROP_POS.x, y: y + PROP_POS.y },
      workers: def.creatures.slice(0, spots.length).map((creature, i) => ({
        creature,
        x: x + spots[i].x,
        y: y + spots[i].y
      })),
      overflow: Math.max(def.creatures.length - spots.length, 0)
    };
  });

  const freeCells = [];
  for (let index = cells.length; index < columns * ROWS; index++) {
    const x = Math.floor(index / ROWS) * CELL_WIDTH;
    const y = WALL_HEIGHT + (index % ROWS) * CELL_HEIGHT;
    freeCells.push({ x, y, prop: { x: x + PROP_POS.x, y: y + PROP_POS.y } });
  }

  return { width, cells, freeCells };
}
