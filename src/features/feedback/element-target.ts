import { FEEDBACK_SELECTOR_MAX_LENGTH } from './constants';
import type { CopyMatcher } from './copy-matcher';
import { PickedElementType, type CopyLabel, type PickedElement } from './types';

// First match wins: a switch or a select trigger is also a <button>
const TYPE_SELECTORS: ReadonlyArray<readonly [PickedElementType, string]> = [
  [PickedElementType.TAB, '[role="tab"]'],
  [
    PickedElementType.FIELD,
    'input, textarea, select, [role="switch"], [role="combobox"], [role="radio"], [role="checkbox"]'
  ],
  [PickedElementType.BUTTON, 'button, [role="button"]'],
  [PickedElementType.LINK, 'a'],
  [PickedElementType.CELL, 'td, th'],
  [PickedElementType.HEADING, 'h1, h2, h3, h4'],
  [PickedElementType.SECTION, 'section']
];
const MEANINGFUL_SELECTOR = TYPE_SELECTORS.filter(([type]) => type !== PickedElementType.SECTION)
  .map(([, selector]) => selector)
  .join(', ');
const LANDMARK_SELECTOR = 'section, main, nav, aside, header, [role="region"]';
const HEADING_SELECTOR = 'h1, h2, h3';
const PICKER_LAYER_SELECTOR = '[data-feedback-picker], [data-slot^="dialog"]';
// Generated ids contain digits or underscores and change between renders
const STABLE_ID_REGEX = /^[a-z]+(-[a-z]+)*$/;

/** The element a person means at this point: a whole button rather than the icon inside it. */
export function findElementAt(x: number, y: number): Element | null {
  const hit = document
    .elementsFromPoint(x, y)
    .find((element) => !element.closest(PICKER_LAYER_SELECTOR));
  if (!hit || hit === document.body || hit === document.documentElement) return null;
  return hit.closest(MEANINGFUL_SELECTOR) ?? hit.closest('svg') ?? hit;
}

function labelOf(element: Element, match: CopyMatcher): CopyLabel | undefined {
  const fieldLabel = 'labels' in element ? (element.labels as NodeList | null)?.[0] : undefined;
  return (
    match(element.getAttribute('aria-label')) ??
    match(element.textContent) ??
    match(fieldLabel?.textContent) ??
    match(element.getAttribute('placeholder')) ??
    match(element.getAttribute('title'))
  );
}

const landmarkLabel = (element: Element, match: CopyMatcher) =>
  match(element.getAttribute('aria-label')) ??
  match(element.querySelector(HEADING_SELECTOR)?.textContent);

function sectionOf(element: Element, match: CopyMatcher): CopyLabel | undefined {
  let landmark = element.parentElement?.closest(LANDMARK_SELECTOR);
  while (landmark) {
    const label = landmarkLabel(landmark, match);
    if (label) return label;
    landmark = landmark.parentElement?.closest(LANDMARK_SELECTOR);
  }
  return undefined;
}

function columnOf(element: Element, match: CopyMatcher): CopyLabel | undefined {
  const cell = element.closest<HTMLTableCellElement>('td');
  const header = cell?.closest('table')?.tHead?.rows[0]?.cells[cell.cellIndex];
  return match(header?.textContent);
}

/** `#id` or `tag[aria-label]`, only when the value is fixed in code. */
function stableStep(element: Element, match: CopyMatcher): string | null {
  if (STABLE_ID_REGEX.test(element.id)) return `#${element.id}`;
  const ariaLabel = element.getAttribute('aria-label');
  return ariaLabel && match(ariaLabel)?.text === ariaLabel
    ? `${element.localName}[aria-label=${JSON.stringify(ariaLabel)}]`
    : null;
}

function positionalStep(element: Element): string {
  let index = 1;
  for (let prev = element.previousElementSibling; prev; prev = prev.previousElementSibling) {
    if (prev.localName === element.localName) index += 1;
  }
  return `${element.localName}:nth-of-type(${index})`;
}

function selectorOf(element: Element, match: CopyMatcher): string {
  let selector = '';
  for (
    let node: Element | null = element;
    node && node !== document.body;
    node = node.parentElement
  ) {
    const stable = stableStep(node, match);
    const step = stable ?? positionalStep(node);
    const next = selector ? `${step} > ${selector}` : step;
    if (next.length > FEEDBACK_SELECTOR_MAX_LENGTH) break;
    selector = next;
    if (stable && document.querySelectorAll(selector).length === 1) break;
  }
  return selector;
}

function positionOf(element: Element): string {
  const { x, y, width, height } = element.getBoundingClientRect();
  const [left, top, w, h] = [x, y, width, height].map(Math.round);
  return `${left},${top} ${w}x${h}`;
}

export function describeElement(element: Element, match: CopyMatcher): PickedElement {
  const type =
    TYPE_SELECTORS.find(([, selector]) => element.matches(selector))?.[0] ??
    PickedElementType.OTHER;
  return {
    type,
    selector: selectorOf(element, match),
    position: positionOf(element),
    label:
      type === PickedElementType.SECTION ? landmarkLabel(element, match) : labelOf(element, match),
    section: sectionOf(element, match),
    column: columnOf(element, match)
  };
}
