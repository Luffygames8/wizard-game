/**
 * The art integration test area: a small walled-in corner of Millbrook (mill, inn, cottage, market square, river, garden) used to evaluate the
 * processed artwork inside the real game. It is a STANDALONE map reached only by the dedicated "art test" start, so the ordinary Millbrook map,
 * its collision, its NPC routines and every existing flow are untouched. Collision comes from the characters here; the artwork is a separate
 * presentation layer (src/ui/world/art) that never decides what is walkable.
 */
import { content } from '../schemas';

export default [
  content('tileset', [{
    id: 'outdoor_art', name: 'Outdoor (art test; placeholder colours are the fallback when the art cannot load)', base: 'g',
    tiles: {
      g: { kind: 'grass', color: '#5a9a45', detail: 'dots' },
      p: { kind: 'path', color: '#c2a56a', detail: 'dots' },
      s: { kind: 'paving', color: '#a8a8a0', detail: 'bricks' },
      t: { kind: 'tree', solid: true, color: '#2a6a35', detail: 'tree' },
      w: { kind: 'water', solid: true, color: '#3f78c0', detail: 'water' },
      b: { kind: 'bridge', color: '#8a6a3a', detail: 'plank' },
      f: { kind: 'fence', solid: true, color: '#8a6a3a', detail: 'fence' },
      h: { kind: 'hedge', solid: true, color: '#2f7a3a', detail: 'hedge' },
      W: { kind: 'wall', solid: true, color: '#e0d2a8', detail: 'wall' },
      o: { kind: 'object', solid: true, color: '#7a5a30', detail: 'fence' },
      c: { kind: 'crops', color: '#6fae3f', detail: 'crops' },
    },
  }]),
  content('map', [
    {
      id: 'millbrook_mill', name: 'The mill quarter', kind: 'settlement', location: 'millbrook', tileset: 'outdoor_art', standalone: true,
      rows: [
        'tttttttttttttttttttttttttttttttt',
        'tggggggggggggggggggggggwwwtggggt',
        'tgtggggggggWWWWWggggggwwwwgggggt',
        'tggWWWWWWWgWWWWWoggggowwwwtgggtt',
        'tggWWWWWWWgWWWWWggggggwwwogggggt',
        'tggWWWWWWWgWWWWWgWWWWWwwwggggggt',
        'ttgWWWWWWWgWWWWWgWWWWWwwwwggtggt',
        'tggWWWWWWWgccpccgWWWWWwwwggggggt',
        'tggWWWDWWWgggpgggWWWWWwwwogggggt',
        'thhgogpgogggtpgogWWWWWwwwggtgggt',
        'tgggggPgNppppppggoppgowwwggggggt',
        'tpppppppppppppppppppppbbbppppppt',
        'tpppppppppgggggpppppppbbbppppppt',
        'tggggggggosssssoggggggwwwwghgggt',
        'tgggggggsssoMWsssffgffwwwggggtgt',
        'tgtgggggsssssssogfcccfwwwwtggggt',
        'tggggggggsJsssosofcocfgwwwoggggt',
        'tgggtggghhgsssgggfffffgwwwtgtggt',
        'tgggggggggtggggtgggggggwwwgggggt',
        'tggggggggggggggggggggggwwwwggggt',
        'tgggtggggggggggggggggggwwwogtggt',
        'tgggggggghhhgggggggggggwwwwggggt',
        'tggggggggggggggggtgggggwwwgggggt',
        'tttttttttttttttttttttttttttttttt',
      ],
      marks: {
        D: { type: 'door', id: 'inn_door', to: { map: 'millbrook_mill_inn', door: 'exit' }, arrive: 's' },
        M: { type: 'facility', id: 'stall', facility: 'market', label: 'Crossroads General' },
        J: { type: 'facility', id: 'bench', facility: 'bench', label: 'Bench' },
        N: { type: 'sign', id: 'sign', text: 'MILLBROOK. The mill quarter: the inn, the mill by the river, the market square. (Art integration test area.)' },
        P: { type: 'spawn', id: 'spawn' },
      },
    },
    {
      id: 'millbrook_mill_inn', name: 'The Millbrook inn', location: 'millbrook', template: 'inn_small', standalone: true,
      params: { facilities: [{ facility: 'inn', label: 'Rent the bed' }], exitTo: { map: 'millbrook_mill', door: 'inn_door' } },
    },
  ]),
];
