import { content } from '../schemas';

/** Past-life unlocks for hidden classes (roadmap §6.8): they make the class possible; they grant nothing by themselves. */
export default content('metaUnlock', [
  { id: 'adv_starborn_seer', name: 'Hidden class: Starborn Seer', kind: 'advancedClass', target: 'starborn_seer', cost: 120,
    desc: 'A future life born with a great mark may become a Starborn Seer. The mark, and its awakening, must still happen.' },
  { id: 'adv_ashen_pilgrim', name: 'Hidden class: Ashen Pilgrim', kind: 'advancedClass', target: 'ashen_pilgrim', cost: 120,
    desc: 'A future life that completes the Ashen Rite may walk on as a Pilgrim. The Rite itself must still be walked.' },
]);
