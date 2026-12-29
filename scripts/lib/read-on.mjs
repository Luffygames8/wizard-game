/**
 * What follows a choice: the reply's page with Continue or, for a reply already read with nothing to report, a passing line (Settings,
 * Conversations). One of the two must be there, so a reply that vanishes without either still fails.
 */
export const readOn = async p => {
  const next = p.getByRole('menuitem', { name: 'Continue', exact: true }).or(p.getByRole('button', { name: 'Continue', exact: true }));
  await new Promise(r => setTimeout(r, 400));
  if (await next.count()) await next.first().click();
  else if (!(await p.locator('.toast').count())) throw new Error('after the choice there is neither a reply page nor a passing line');
  await new Promise(r => setTimeout(r, 400));
};
