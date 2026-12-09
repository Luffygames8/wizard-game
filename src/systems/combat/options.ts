/** Parameter choices for combat-system actions (UI pickers, bots). */
import { registerActionOptions } from '../../core/registry';
import { find } from '../../core/db';

export function installOptions() {
  registerActionOptions('treat_injury', s => s.injuries.filter(id => find('injury', id)?.cure)
    .map(id => ({ label: find('injury', id)?.name ?? id, params: { injury: id }, hint: find('injury', id)?.desc })));
}
