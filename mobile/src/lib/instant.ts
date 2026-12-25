/**
 * An on and off switch that changes right away and is saved behind the scenes. Quick taps are saved
 * one after another, so the last one always wins. When saving fails, it goes back to what was saved.
 */
export function instantSwitch(
  saved: boolean,
  save: (on: boolean) => Promise<void>,
  show: (on: boolean, problem: string) => void,
) {
  let wanted = saved;
  let saving = false;

  return async function toggle() {
    wanted = !wanted;
    show(wanted, '');
    if (saving) return;
    saving = true;
    try {
      while (saved !== wanted) {
        const next = wanted;
        await save(next);
        saved = next;
      }
    } catch (error) {
      wanted = saved;
      show(saved, (error as Error).message);
    }
    saving = false;
  };
}
