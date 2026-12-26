export enum FeedbackKind {
  BUG = 'bug',
  IDEA = 'idea'
}

export enum PickedElementType {
  TAB = 'tab',
  FIELD = 'field',
  BUTTON = 'button',
  LINK = 'link',
  CELL = 'cell',
  HEADING = 'heading',
  SECTION = 'section',
  OTHER = 'other'
}

export type FeedbackDraft = {
  kind: FeedbackKind;
  message: string;
};

/** App copy and where it is defined; never text that came from user data. */
export interface CopyLabel {
  text: string;
  key: string;
}

export interface PickedElement {
  type: PickedElementType;
  selector: string;
  // "x,y widthxheight" in CSS pixels
  position: string;
  label?: CopyLabel;
  section?: CopyLabel;
  // Header of the table column that holds the element
  column?: CopyLabel;
}

export interface PageLocation {
  // Pathname plus a few harmless query values; the rest may be private
  path: string;
  // Shown in the form only, never sent
  title: string;
}

/** An element together with the page it was picked on, as the user may navigate before sending. */
export interface FeedbackTarget {
  element: PickedElement;
  page: PageLocation;
}

export interface FeedbackPayload extends FeedbackDraft {
  pagePath: string;
  viewport: string;
  element?: PickedElement;
}

export interface FeedbackResult {
  issueNumber: number;
}
