// Annotation IDs must also work on local-network HTTP exam URLs.
export function annotationId() {
 if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
 const bytes = new Uint8Array(16);
 globalThis.crypto.getRandomValues(bytes);
 return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink'];
export function validHighlight(item) {
 return item && typeof item.id === 'string' && Number.isInteger(item.part) && ['passage','questions'].includes(item.area) && Number.isInteger(item.start) && Number.isInteger(item.end) && item.start >= 0 && item.end > item.start && typeof item.text === 'string' && HIGHLIGHT_COLORS.includes(item.color);
}
// Ignore form options and review feedback so offsets remain stable in the read-only review.
export function textNodes(root) {
 const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: node => node.parentElement?.closest('select,input,textarea,button,[data-review-feedback],[data-reading-ui],[data-listening-ui]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
 const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode); return nodes;
}
export function selectionSnapshot(root, range, part, area) {
 if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
 const nodes = textNodes(root);
 function offset(container, point) {
  const prefix = document.createRange(); prefix.setStart(root,0); prefix.setEnd(container,point);
  return nodes.reduce((sum,node) => sum + (prefix.intersectsNode(node) ? (node === container ? point : node.textContent.length) : 0),0);
 }
 const start = offset(range.startContainer,range.startOffset), end = offset(range.endContainer,range.endOffset);
 const text = nodes.map(n=>n.textContent).join('').slice(start,end);
 return text.trim() && end > start ? {part,area,start,end,text} : null;
}
export function highlightRange(root, item) {
 const nodes = textNodes(root); const text = nodes.map(n=>n.textContent).join('');
 if (text.slice(item.start,item.end) !== item.text) return null;
 let offset = 0, start, end;
 for (const node of nodes) { const next = offset + node.textContent.length;
  if (!start && item.start >= offset && item.start < next) start = [node,item.start-offset];
  if (item.end > offset && item.end <= next) { end = [node,item.end-offset]; break; } offset = next;
 }
 if (!start || !end) return null;
 const range = document.createRange(); range.setStart(...start); range.setEnd(...end); return range;
}

// Preserve existing colours: only return the uncovered portions of a selection.
export function uncoveredHighlights(selection, highlights) {
 let segments = [[selection.start, selection.end]];
 for (const h of highlights.filter(h=>h.part===selection.part && h.area===selection.area)) {
  segments = segments.flatMap(([start,end]) => h.end<=start || h.start>=end ? [[start,end]] : [[start,Math.min(end,h.start)],[Math.max(start,h.end),end]].filter(([a,b])=>b>a));
 }
 return segments.map(([start,end])=>({...selection,start,end,text:selection.text.slice(start-selection.start,end-selection.start)})).filter(s=>s.text.trim());
}

// Replace colour only inside the new selection, retaining the outside fragments.
export function recolorHighlights(selection, highlights, color, makeId = annotationId) {
 const retained = highlights.flatMap(item => {
  if (item.part !== selection.part || item.area !== selection.area || item.end <= selection.start || item.start >= selection.end) return [item];
  const pieces = [];
  if (item.start < selection.start) pieces.push({...item, end: selection.start, text: item.text.slice(0, selection.start - item.start)});
  if (item.end > selection.end) pieces.push({...item, id: pieces.length ? makeId() : item.id, start: selection.end, text: item.text.slice(selection.end - item.start)});
  return pieces;
 });
 return [...retained, {id: makeId(), part: selection.part, area: selection.area, start: selection.start, end: selection.end, text: selection.text, color}];
}

export function withoutSelectedHighlights(highlights, selection) {
 return highlights.filter(h=>h.part!==selection.part||h.area!==selection.area||h.end<=selection.start||h.start>=selection.end);
}

export function highlightAtPoint(root, highlights, part, area, x, y) {
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 return highlights.find(item=>item.part===part&&item.area===area&&[...(highlightRange(root,item)?.getClientRects()||[])].some(rect=>x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom))||null;
}
