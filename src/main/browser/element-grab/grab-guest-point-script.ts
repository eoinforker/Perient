import { COMPOSED_TREE_SCRIPT } from '../../../shared/browser/element-grab/browser-composed-tree-script'
import { BROWSER_PICKER_FRAME_DOM_SCRIPT } from '../../../shared/browser/element-grab/browser-picker-frame-dom'
import { GRAB_GUEST_CONTENT_SCRIPT } from './grab-guest-content-script'
import { GRAB_GUEST_ELEMENT_CONTEXT_SCRIPT } from './grab-guest-element-context-script'
import { GRAB_GUEST_FOUNDATION_SCRIPT } from './grab-guest-foundation-script'
import { GRAB_GUEST_REACT_SCRIPT } from './grab-guest-react-script'

const CONTROL_SELECTOR =
  'a[href],button,input,select,textarea,label,summary,[role="button"],[role="link"],[role="tab"],[role="menuitem"],[role="checkbox"],[role="switch"],[role="option"]'

const DESCRIBE_SCRIPT = `${GRAB_GUEST_FOUNDATION_SCRIPT}${COMPOSED_TREE_SCRIPT}${BROWSER_PICKER_FRAME_DOM_SCRIPT}${GRAB_GUEST_CONTENT_SCRIPT}${GRAB_GUEST_ELEMENT_CONTEXT_SCRIPT}${GRAB_GUEST_REACT_SCRIPT}`

/** Describes the first element a selector matches, or null when the page has none. */
export function grabGuestSelectorScript(selector: string): string {
  return `${DESCRIBE_SCRIPT}
  try {
    var found = document.querySelector(${JSON.stringify(selector)});
    return found ? extractPayload(found) : null;
  } catch (e) { return null; }
})()`
}

/** Describes the element at a point without arming a picker, so the page keeps its own clicks. */
export function grabGuestPointScript(x: number, y: number): string {
  return `${DESCRIBE_SCRIPT}
  var hit = pickerFrameDom.hit(document, ${Number(x)}, ${Number(y)});
  if (!hit) return null;
  // An icon or label inside a control stands for the control.
  var control = hit.closest(${JSON.stringify(CONTROL_SELECTOR)});
  return extractPayload(control || hit);
})()`
}
