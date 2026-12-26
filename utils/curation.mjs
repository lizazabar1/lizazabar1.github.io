export const techniques = ['Oil', 'Mixed technique'];
export const empty = {removed: [], techniques: {}};

export function isSold(art, state) {
  return state.sales?.[art.src] ?? Boolean(art.metadata?.sold);
}

export function classify(art, state) {
  const next = state.techniques[art.src];
  const m = art.metadata;
  const moved = techniques.includes(next) && !m.categories.includes(next);
  const sold = isSold(art,state);
  if (!moved && sold === Boolean(m.sold)) return art;
  const metadata = {...m};
  if (moved) {
    metadata.categories = [...m.categories.filter(k=>!techniques.includes(k)), next];
    metadata.technique = next === 'Oil' ? {en:'Oil', he:'שמן'} : {en:'Mixed technique', he:'טכניקה מעורבת'};
  }
  if (sold) metadata.sold = true;
  else delete metadata.sold;
  return {...art,metadata};
}

export function revise(state, art, change) {
  const {src,metadata} = art;
  const next = {removed:[...state.removed], techniques:{...state.techniques}};
  if (typeof change.removed === 'boolean') {
    const set = new Set(next.removed);
    if (change.removed) set.add(src);
    else set.delete(src);
    next.removed = [...set];
  } else if (techniques.includes(change.technique)) {
    if (metadata.categories.includes(change.technique)) delete next.techniques[src];
    else next.techniques[src] = change.technique;
  } else throw new Error('Invalid selection');
  return next;
}
