import { useEffect } from 'react';
import { useBlocker } from 'react-router';

let unsaved = false;

/** Asks first when there are unsaved changes. */
export const mayLeave = () => !unsaved || window.confirm('Leave without saving your changes?');

/** The changes were saved, or may be lost. */
export const forgetChanges = () => {
  unsaved = false;
};

/** While something is changed, asks before a link, the back button or a reload throws it away. */
export function useUnsaved(changed: boolean) {
  useEffect(() => {
    if (!changed) return;
    unsaved = true;
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      unsaved = false;
      window.removeEventListener('beforeunload', warn);
    };
  }, [changed]);
  useBlocker(
    ({ currentLocation, nextLocation }) =>
      currentLocation.pathname !== nextLocation.pathname && !mayLeave(),
  );
}
