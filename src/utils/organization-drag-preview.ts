import type {LayoutRectangle} from 'react-native';

export function getOrganizationPreviewOffsets(
  locations: ReadonlyMap<string, LayoutRectangle>,
  movingIds: ReadonlySet<string>,
  insertionY: number,
) {
  const movingRects = Array.from(movingIds, id => locations.get(id)).filter(
    (rect): rect is LayoutRectangle => rect !== undefined,
  );
  const offsets = new Map<string, number>();
  if (!movingRects.length) return offsets;
  const top = Math.min(...movingRects.map(rect => rect.y));
  const bottom = Math.max(...movingRects.map(rect => rect.y + rect.height));
  const height = bottom - top;
  for (const [id, rect] of locations) {
    if (movingIds.has(id)) continue;
    if (rect.y >= insertionY && rect.y < top) offsets.set(id, height);
    if (rect.y >= bottom && rect.y < insertionY) offsets.set(id, -height);
  }
  return offsets;
}
