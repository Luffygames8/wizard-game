/** Said above the choices, before the tap, where a scene's answer cannot be taken back. Known by the scene's id (world: folk and custom content). */
export function stakes(scene: string): string | undefined {
  if (/^ou_lesson_.+_offer$/.test(scene)) return 'Pick one way and the other closes for good. “Not today” keeps both open.';
  if (/^ou_custom_.+_handon$/.test(scene)) return 'Handing it on is final: it carries on without you. “Not today” decides nothing.';
  return undefined;
}
