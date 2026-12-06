/** Parameter choices for alchemy actions (UI pickers, bots). Behaviour lives in index.ts / craft.ts / market.ts. */
import { find, registerActionOptions, type ActionOption, type RunState } from '../../core';
import { alc, potionQty } from './state';
import { buyPrice, marketStock, sellPrice, type TradeParams } from './market';

const held = (rec: Record<string, number>) => Object.entries(rec).filter(([, q]) => q > 0);
const ingName = (id: string) => find('ingredient', id)?.name ?? id;
const potName = (id: string) => find('potion', id)?.name ?? id;
const potionOpts = (s: RunState) => held(alc(s).potions).map(([id, q]) => ({ label: `${potName(id)} (x${q})`, params: { potion: id }, hint: find('potion', id)?.desc }));

export function installOptions() {
  registerActionOptions('alchemy_gather', () => [{ label: 'Forage a while', params: {} as { season?: boolean } }, { label: 'Forage all season', params: { season: true } }]);
  registerActionOptions<TradeParams>('alchemy_buy', s => {
    const st = marketStock(s);
    return [
      ...st.ingredients.map(id => ({ label: ingName(id), params: { kind: 'ingredient' as const, id, qty: 1 }, hint: `${buyPrice(s, 'ingredient', id)} gold`, group: 'Ingredients' })),
      ...st.potions.map(id => ({ label: potName(id), params: { kind: 'potion' as const, id, qty: 1 }, hint: `${buyPrice(s, 'potion', id)} gold`, group: 'Potions' })),
    ];
  });
  registerActionOptions<TradeParams>('alchemy_sell', s => [
    ...held(alc(s).potions).flatMap(([id, q]) => [...new Set([1, q])].map(qty => ({ label: `${potName(id)} x${qty}`, params: { kind: 'potion' as const, id, qty }, hint: `about ${Math.round(sellPrice(s, 'potion', id))} gold each`, group: 'Potions' }))),
    ...held(alc(s).ingredients).flatMap(([id, q]) => [...new Set([1, q])].map(qty => ({ label: `${ingName(id)} x${qty}`, params: { kind: 'ingredient' as const, id, qty }, hint: `about ${Math.round(sellPrice(s, 'ingredient', id))} gold each`, group: 'Ingredients' }))),
  ]);
  registerActionOptions('alchemy_brew', s => alc(s).recipes.map(id => find('recipe', id)).filter(r => !!r).flatMap(r => {
    const o: ActionOption<{ recipe: string; batches?: number }>[] = [{ label: `${r!.name}`, params: { recipe: r!.id }, hint: `makes ${potName(r!.product)} · ${r!.slots} slot(s)` }];
    if (r!.slots * 2 <= 4) o.push({ label: `${r!.name} (2 batches)`, params: { recipe: r!.id, batches: 2 }, hint: `${r!.slots * 2} slots` });
    return o;
  }));
  registerActionOptions('alchemy_experiment', s => {
    const ids = held(alc(s).ingredients).map(([id]) => id).slice(0, 12);
    const out: ActionOption<{ ingredients: string[] }>[] = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) out.push({ label: `${ingName(ids[i])} + ${ingName(ids[j])}`, params: { ingredients: [ids[i], ids[j]] }, group: 'Two ingredients' });
    for (let i = 0; i < ids.length && out.length < 120; i++) for (let j = i + 1; j < ids.length; j++) for (let k = j + 1; k < ids.length && out.length < 120; k++)
      out.push({ label: `${ingName(ids[i])} + ${ingName(ids[j])} + ${ingName(ids[k])}`, params: { ingredients: [ids[i], ids[j], ids[k]] }, group: 'Three ingredients' });
    return out;
  });
  registerActionOptions('alchemy_drink', potionOpts);
  registerActionOptions('alchemy_transmute', s => held(alc(s).potions).filter(([id]) => find('potion', id)?.kind === 'transmutation').map(([id]) => ({ label: potName(id), params: { potion: id } })));
  registerActionOptions('alchemy_breakthrough', () => [{ label: 'Stake your best materials', params: {} }]);
  registerActionOptions('alchemy_stock_shop', s => held(alc(s).potions).flatMap(([id, q]) => [...new Set([1, q])].map(qty => ({ label: `${potName(id)} x${qty}`, params: { potion: id, qty } }))));
  void potionQty;
}
