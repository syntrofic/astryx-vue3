import {sharedWeakMap} from '../../utils/sharedRealm';
import './spinnerRotor.css';

export const SPINNER_ARC_FRACTION = 0.375;
export const spinnerRotorStyles = {turn: 'astryx-spinner__rotor'} as const;
const pendingByDocument = sharedWeakMap<Document, Set<Element>>('spinner/spinner-rotor/state', 2);

export function syncRotationPhase(rotor: Element | null): (() => void) | undefined {
  const document = rotor?.ownerDocument;
  const view = document?.defaultView;
  if (!rotor || !document || !view?.requestAnimationFrame || typeof rotor.getAnimations !== 'function') {
    return undefined;
  }

  let pending = pendingByDocument.get(document);
  if (!pending) {
    const batch = new Set<Element>();
    pending = batch;
    pendingByDocument.set(document, batch);
    view.requestAnimationFrame(() => {
      pendingByDocument.delete(document);
      const animations = Array.from(batch, element => element.getAnimations()).flat();
      for (const animation of animations) {
        animation.startTime = 0;
      }
    });
  }
  pending.add(rotor);
  return () => { pending.delete(rotor); };
}
