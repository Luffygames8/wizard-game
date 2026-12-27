/**
 * Millbrook: the spatial technical prototype's one settlement (tileset, template, maps, facilities, presence).
 * ASCII maps: one character per tile; letters in `marks` are doors, gates, spawns, anchors, facilities and signs.
 * Tiles are PLACEHOLDERS (colours and a 'detail' hint for a procedural drawer): no art has been authorised.
 */
import { content } from '../schemas';

export default [
  content('tileset', [
    {
      id: 'outdoor', name: 'Outdoor (placeholder)', base: 'g',
      tiles: {
        g: { kind: 'grass', color: '#5a9a45', detail: 'dots' },
        p: { kind: 'path', color: '#c2a56a', detail: 'dots' },
        s: { kind: 'paving', color: '#a8a8a0', detail: 'bricks' },
        t: { kind: 'tree', solid: true, color: '#2a6a35', detail: 'tree' },
        w: { kind: 'water', solid: true, color: '#3f78c0', detail: 'water' },
        f: { kind: 'fence', solid: true, color: '#8a6a3a', detail: 'fence' },
        R: { kind: 'roof', solid: true, color: '#b5543f', detail: 'roof' },
        r: { kind: 'roof', solid: true, color: '#46659a', detail: 'roof' },
        W: { kind: 'wall', solid: true, color: '#e0d2a8', detail: 'wall' },
        c: { kind: 'crops', color: '#6fae3f', detail: 'crops' },
        h: { kind: 'hedge', solid: true, color: '#2f7a3a', detail: 'hedge' },
        // an old cobbled road. Its kind is not 'paving': standing by it must never count as being at the town square's ceremony
        o: { kind: 'oldroad', color: '#8f8b7c', detail: 'bricks' },
      },
    },
    {
      id: 'interior', name: 'Interior (placeholder)', base: '_',
      tiles: {
        _: { kind: 'floor', color: '#9b7a47', detail: 'plank' },
        W: { kind: 'wall', solid: true, color: '#5b3d26', detail: 'wall' },
        c: { kind: 'counter', solid: true, color: '#6e4a2a', detail: 'counter' },
        t: { kind: 'table', solid: true, color: '#7a5530', detail: 'table' },
        h: { kind: 'hearth', solid: true, color: '#403028', detail: 'hearth' },
        r: { kind: 'rug', color: '#a8423c', detail: 'rug' },
      },
    },
  ]),

  // A small inn: one bed (facility slot 0), a counter, two tables, three seats (anchors 1-3), a keeper's place (K) and an exit door (O).
  content('mapTemplate', [{
    id: 'inn_small', name: 'Small inn', kind: 'interior', tileset: 'interior',
    rows: [
      'WWWWWWWWWWWW',
      'WhhhcccccKBW',
      'W__________W',
      'W_tt____tt_W',
      'W_12____3__W',
      'W__________W',
      'W____rr____W',
      'WWWWWWOWWWWW',
    ],
    marks: {
      K: { type: 'anchor', id: 'keeper', tags: ['keeper'] },
      B: { type: 'facility', id: 'bed', facility: 'slot:0' },
      '1': { type: 'anchor', id: 'seat1', tags: ['seat'] },
      '2': { type: 'anchor', id: 'seat2', tags: ['seat'] },
      '3': { type: 'anchor', id: 'seat3', tags: ['seat'] },
      O: { type: 'door', id: 'exit', arrive: 'n', to: { map: 'param:exit_map', door: 'param:exit_door' } },
    },
    slots: { facilities: ['B'], exit: 'O' },
  }]),

  content('map', [
    {
      id: 'millbrook', name: 'Millbrook', kind: 'settlement', location: 'millbrook', entry: true, tileset: 'outdoor',
      // the temple is scenery in the prototype; its service stays in the menu
      menuOnly: ['temple:solenne'],
      rows: [
    'tttttttttttttttttttttttttttttttt',
    'tggtgggggggggtggggtggggggggggggt',
    'tgtgggggggggggggggggtgrrrrrrgggt',
    'tgggRRRRRRggRRRRgrrrggrrrrrrgtgt',
    'tgggRRRRRRggRRRRgrrrggrrrrrrgggt',
    'ttggWWDWWWggWLWWgWWWggWWWWWWgggt',
    'tgVgggpggggNgpgQggggggggpgggggtt',
    'tGpppppggggssssssssssgggpggggggt',
    'tgtgggpggggssssMsssssgggpggggggt',
    'tgggggpggggs2ss1sssssgggpggggggt',
    'XppppppppppppppPpppppppppppppppE',
    'tppppppppppppppppppppppppppppppt',
    'tghhgpgggggssssssssssgJggggggggt',
    'tgggrrrrg4gssssssssssgggRRRRggtt',
    'ttggrrrrgggggggppgffffffRRRRgggt',
    'tgggWWWWgggggggppggcccccWWWWgggt',
    'tggggggggggggggppggcccccgggggggt',
    'tgtgggggwwwwwggppggcc3ccgggggggt',
    'tgggggggwwwwwggppggcccccgggggtgt',
    'tggkgtggwwwwwggppggfffffggtggggt',
    'tggggggggtgggggppggggggggggggggt',
    'tttttttttttttttStttttttttttttttt',
      ],
      marks: {
        D: { type: 'door', id: 'inn_door', to: { map: 'millbrook_inn', door: 'exit' }, arrive: 's' },
        M: { type: 'facility', id: 'stall', facility: 'market', label: 'Crossroads General' },
        J: { type: 'facility', id: 'bench', facility: 'bench', label: 'Bench' },
        N: { type: 'facility', id: 'sign', facility: 'notice_board', label: 'Notice board' },
        P: { type: 'spawn', id: 'spawn' },
        L: { type: 'door', id: 'school_door', to: { map: 'millbrook_school', door: 'exit' }, arrive: 's' },
        Q: { type: 'sign', id: 'school_sign', text: 'SCHOOLROOM.' },
        G: { type: 'door', id: 'orchard_gate', to: { map: 'millbrook_orchard', door: 'orchard_gate' }, arrive: 'e' },
        V: { type: 'sign', id: 'orchard_sign', text: 'THE OLD ORCHARD.' },
        '1': { type: 'anchor', id: 'stall_front', tags: ['market'] },
        '2': { type: 'anchor', id: 'square', tags: ['square'] },
        '3': { type: 'anchor', id: 'garden', tags: ['garden'] },
        '4': { type: 'anchor', id: 'green', tags: ['green'] },
        // S1: a low stone the curious classmate asks about
        k: { type: 'look', id: 'marked_stone', text: 'A low grey stone with something cut into it.' },
        X: { type: 'exit', id: 'to_thornvale', travel: 'thornvale', arrive: 'e' },
        E: { type: 'exit', id: 'to_aldermere', travel: 'aldermere', arrive: 'w' },
        S: { type: 'exit', id: 'to_coralreach', travel: 'coralreach', arrive: 'n' },
      },
    },
    {
      id: 'millbrook_inn', name: 'The Millbrook inn', location: 'millbrook', template: 'inn_small',
      params: { facilities: [{ facility: 'inn', label: 'Rent the bed' }], exitTo: { map: 'millbrook', door: 'inn_door' } },
    },
    {
      // P2A-2: a small schoolroom (existing interior tiles). S is the hero's seat; T and 1-4 are where the teacher and classmates stand.
      id: 'millbrook_school', name: 'The schoolroom', kind: 'interior', location: 'millbrook', tileset: 'interior',
      rows: [
        'WWWWWWWWWW',
        'W__cccc__W',
        'W____T___W',
        'W________W',
        'W_1t__t2_W',
        'W___S____W',
        'W_3t__t4_W',
        'W________W',
        'WWWWOWWWWW',
      ],
      marks: {
        T: { type: 'anchor', id: 'teacher', tags: ['teacher'] },
        '1': { type: 'anchor', id: 'pupil1', tags: ['pupil'] },
        '2': { type: 'anchor', id: 'pupil2', tags: ['pupil'] },
        '3': { type: 'anchor', id: 'pupil3', tags: ['pupil'] },
        '4': { type: 'anchor', id: 'pupil4', tags: ['pupil'] },
        S: { type: 'facility', id: 'school_seat', facility: 'school_seat', label: 'Your seat' },
        O: { type: 'door', id: 'exit', arrive: 'n', to: { map: 'millbrook', door: 'school_door' } },
      },
    },
    {
      // P2B-1: the old orchard (existing outdoor tiles). O is the gate back to town; A, S and K are the three things to look at.
      id: 'millbrook_orchard', name: 'The old orchard', kind: 'wild', location: 'millbrook', tileset: 'outdoor',
      rows: [
        'tttttttttttttttttt',
        'tggggggggggggggggt',
        'tgtggtggtggtggtggt',
        'tggggggggggggggggt',
        'tgtggtggtggtggtggt',
        'tggggggggggggggggt',
        'tgtAoooooooooooooO',
        'tggggggggSgggggggt',
        'tgtgggggggggggtggt',
        'tggggggggggggggggt',
        'tgtgggKggggggtgggt',
        'tggggggggggggggggt',
        'tgtggtggtggtggtggt',
        'tttttttttttttttttt',
      ],
      marks: {
        O: { type: 'door', id: 'orchard_gate', arrive: 'w', to: { map: 'millbrook', door: 'orchard_gate' } },
        A: { type: 'look', id: 'road_end', text: 'The old road stops here, among the trees.' },
        S: { type: 'look', id: 'old_steps', text: 'Worn stone steps go down from the side of the road.' },
        K: { type: 'look', id: 'forked_rock', text: 'A tall grey rock, split near the top into two prongs.' },
      },
    },
  ]),

  // Facilities only NARROW the existing action menu; the engine still decides what is allowed.
  content('facility', [
    { id: 'inn', name: 'The inn', actions: ['sleep'], fee: 3 },
    { id: 'bench', name: 'A bench', actions: ['spatial_wait'] },
    { id: 'school_seat', name: 'The schoolroom', actions: ['child_lessons', 'assessment_sit'], grownActions: ['study', 'take_examination', 'write_treatise'] },
    { id: 'notice_board', name: 'Notice board', grownActions: ['contract_board', 'contract_take', 'contract_accept', 'contract_work', 'contract_abandon'], plain: 'MILLBROOK. A market town of mills and gossip. East: Aldermere. West: Thornvale. South: Coralreach.' },
    { id: 'market', name: 'Market stall', actions: ['merchant_buy', 'sell_to_merchant'] },
  ]),

  content('presence', [
    {
      id: 'hl_miller_odo',
      routine: [{ hours: [8, 18], map: 'millbrook', anchor: 'stall_front' }, { hours: [18, 22], map: 'millbrook_inn', anchor: 'seat1' }],
      barks: ['Prices are what they are. The mill does not care about my feelings.', 'Flour, rope, rumours. Two of those are free.', 'Weighed fair, always. Ask anyone. Ask the scales.'],
    },
    {
      id: 'hl_reeve_hollis',
      routine: [{ hours: [9, 17], map: 'millbrook', anchor: 'square' }, { hours: [17, 21], map: 'millbrook_inn', anchor: 'seat2' }],
      barks: ['The crown wants its tithe. The town wants a new bridge. Guess which I hear more about.', 'Keep your nose clean and your boots dry, and we will get along.'],
    },
    {
      id: 'hl_herbalist_wren',
      routine: [{ hours: [7, 17], map: 'millbrook', anchor: 'garden' }],
      barks: ['Do not step on the sage. I will know.', 'Willow bark for fever, yarrow for cuts. Mind which is which.'],
    },
    {
      id: 'hl_tamer_bramble',
      routine: [{ hours: [6, 19], map: 'millbrook', anchor: 'green' }, { hours: [19, 23], map: 'millbrook_inn', anchor: 'seat3' }],
      barks: ['Hush. You will frighten her. Hold still and let her decide.', 'Beasts are honest. People could learn something.'],
    },
  ]),
];
