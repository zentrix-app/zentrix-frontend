import { describe, expect, it } from 'bun:test';
import {
  isDetailOpen,
  syncNodeDetail,
  type NodeDetailState
} from '@/features/network/components/node-detail-state';
import { createRateDrafts } from '@/features/network/components/rate-drafts';

const STACKED = true;
const WIDE = false;

// The dialog of `a` is open on a narrow screen
const openOnA: NodeDetailState = { node: 'a', openedId: 'a' };

describe('node detail dialog state', () => {
  it('opens when the selection catches up with the picked node', () => {
    const requested: NodeDetailState = { node: 'x', openedId: 'a' };

    // The URL state may land a render later than the request
    const waiting = syncNodeDetail(requested, 'x', STACKED);
    expect(isDetailOpen(waiting)).toBe(false);
    expect(isDetailOpen(syncNodeDetail(waiting, 'a', STACKED))).toBe(true);
  });

  it('stays open, as the same object, while nothing changes', () => {
    expect(syncNodeDetail(openOnA, 'a', STACKED)).toBe(openOnA);
    expect(isDetailOpen(openOnA)).toBe(true);
  });

  it('settles after one sync, so the render-phase update cannot loop', () => {
    const cases: Array<[NodeDetailState, string, boolean]> = [
      [openOnA, 'a', WIDE],
      [openOnA, 'x', STACKED],
      [{ node: 'x', openedId: 'a' }, 'a', STACKED],
      [{ node: 'x', openedId: 'a' }, 'x', WIDE]
    ];
    for (const [state, node, isStacked] of cases) {
      const once = syncNodeDetail(state, node, isStacked);
      expect(syncNodeDetail(once, node, isStacked)).toBe(once);
    }
  });

  it('does not reopen after rotating to a wide screen and back', () => {
    const wide = syncNodeDetail(openOnA, 'a', WIDE);
    expect(isDetailOpen(wide)).toBe(false);
    expect(isDetailOpen(syncNodeDetail(wide, 'a', STACKED))).toBe(false);
  });

  it('closes on browser Back and stays closed on Forward', () => {
    const back = syncNodeDetail(openOnA, 'x', STACKED);
    expect(isDetailOpen(back)).toBe(false);
    expect(isDetailOpen(syncNodeDetail(back, 'a', STACKED))).toBe(false);
  });

  it('is never open with nothing selected', () => {
    expect(isDetailOpen({ node: '', openedId: '' })).toBe(false);
  });
});

describe('rate drafts', () => {
  it('keeps the typed text per F1, including a cleared field', () => {
    const drafts = createRateDrafts();
    drafts.write('f1-a', '72,5', 60);
    drafts.write('f1-b', '', 60);

    expect(drafts.read('f1-a')).toBe('72,5');
    expect(drafts.read('f1-b')).toBe('');
    expect(drafts.read('f1-c')).toBeUndefined();
  });

  it('forgets a draft that is back at the active rate', () => {
    const drafts = createRateDrafts();
    drafts.write('f1-a', '72', 60);
    drafts.write('f1-a', '60', 60);
    expect(drafts.read('f1-a')).toBeUndefined();
  });

  it('forgets only the saved F1', () => {
    const drafts = createRateDrafts();
    drafts.write('f1-a', '72', 60);
    drafts.write('f1-b', '55', 60);
    drafts.clear('f1-a');
    expect(drafts.read('f1-a')).toBeUndefined();
    expect(drafts.read('f1-b')).toBe('55');
  });
});
