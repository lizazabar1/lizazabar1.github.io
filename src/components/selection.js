'use client'

import { useContext, useEffect, useState, useRef } from "react";
import { empty, isSold } from "../../utils/curation.mjs";
import { ImagePreview } from "../../utils/ImagePreview";
import { Check, Plus } from "lucide-react";
import { usePathname } from "next/navigation";
import publishedSeries from "../../lib/oil-series.json";
import { STRINGS } from "../../utils/STRINGS";

const listUrl = '/additional-paintings.json';
export const seriesKeys = Object.keys(publishedSeries);

export function useSelection() {
  const pathname = usePathname();
  const [oilSeries, setOilSeries] = useState(publishedSeries);
  const [seriesEditor, setSeriesEditor] = useState(false);
  const [choosing, setChoosing] = useState(true);
  const canChoose = seriesEditor && pathname === '/oil';
  const [selected, setSelected] = useState(new Set());
  const [curation, setCuration] = useState(empty);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [ready, setReady] = useState(false);
  const revision = useRef(0);
  const writing = useRef(false);
  function apply(data) {
    const state = Array.isArray(data) ? {...empty,selected:data} : data;
    setCuration({removed:state.removed, techniques:state.techniques, sales:state.sales || {}});
    setSelected(new Set(state.selected));
    setOilSeries(state.oilSeries || publishedSeries);
    setReady(true);
  }
  const [canEdit, setCanEdit] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (writing.current) return;
      const version = ++revision.current;
      try {
        const r = await fetch(listUrl, {cache:'no-store'});
        if (!r.ok) throw new Error();
        const data = await r.json();
        if (!active || version !== revision.current) return;
        apply(data);
        const local = location.hostname === '127.0.0.1' && r.headers.get('X-Local-Selection') === '1';
        setCanEdit(local && !data.oilSeries);
        setSeriesEditor(local && !!data.oilSeries);
        setFailed(false);
      } catch {
        if (active) { setFailed(true); setReady(true); }
      }
    }
    load();
    window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, []);

  async function update(src,change) {
    if (!(change.series ? canChoose : canEdit) || writing.current) return;
    writing.current=true;
    ++revision.current;
    setSaving(true);
    try {
      const r = await fetch(listUrl, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({src,...change})
      });
      if (!r.ok) throw new Error();
      apply(await r.json());
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      writing.current=false;
      setSaving(false);
    }
  }
  return { selected, canEdit, editing, setEditing, saving, failed, update, curation, ready, availableOnly, setAvailableOnly,
    oilSeries, canChoose, choosing:canChoose && choosing, setChoosing };
}

export function SelectionButton({art, large=false}) {
  const { language, selection:s } = useContext(ImagePreview);
  const he = language === 'he';
  if (s.choosing && art?.metadata) {
    return <div dir={he?'rtl':'ltr'} role="group" aria-label={he?'שיוך לקבוצות':'Choose series'}
      className={'flex flex-wrap gap-1.5 text-sm '+(large?'justify-center p-2':'mt-2')}>
      {seriesKeys.map(key=>{
        const checked = s.oilSeries[key].includes(art.src);
        return <label key={key} className={'flex items-center justify-center gap-2 rounded border px-2 py-2 cursor-pointer '+
          (large?'':'grow ')+(checked?'bg-teal-900 border-teal-900 text-white':'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100')}>
          <input type="checkbox" checked={checked} disabled={s.saving} className="w-4 h-4 cursor-pointer accent-teal-700"
            onChange={e=>s.update(art.src,{series:key,selected:e.target.checked})}/>
          {STRINGS.titles[key][language]}
        </label>
      })}
      {large && s.failed && <span role="alert" className="text-white">{he?'השמירה נכשלה':'Save failed'}</span>}
    </div>
  }
  if (!s.canEdit || !s.editing || !art?.metadata) return null;
  const marked = s.selected.has(art.src);
  const sold = isSold(art,s.curation);
  const text = marked ? (he ? 'החזרה לגלריה' : 'Return to gallery')
                      : (he ? 'לציורים נוספים' : 'Move to additional');
  const hidden = s.curation.removed.includes(art.src);
  const oil = (s.curation.techniques[art.src] || art.metadata.categories.find(k=>k==='Oil'||k==='Mixed technique'))==='Oil';
  const move = oil ? (he?'העברה לטכניקה מעורבת':'Move to mixed technique') : (he?'העברה לציורי שמן':'Move to oil paintings');
  const button = "inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded border cursor-pointer disabled:opacity-60 ";
  return <div dir={he?'rtl':'ltr'} className={'pointer-events-auto gap-1 text-sm '+(large?'grid grid-cols-2 md:flex md:flex-wrap mx-1 md:mx-3':'flex flex-col mt-2')}>
    <button type="button" aria-pressed={sold} disabled={s.saving}
      onClick={()=>s.update(art.src,{sold:!sold})}
      className={button+(sold?'bg-amber-50 text-amber-950 border-amber-700':'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100')}>
      {sold ? (he?'ביטול סימון מכירה':'Undo sold status') : (he?'סימון כנמכר':'Mark as sold')}
    </button>
    {!hidden && <>
      <button type="button" aria-pressed={marked} disabled={s.saving}
        onClick={()=>s.update(art.src,{selected:!marked})}
        className={button+(marked?'bg-teal-900 border-teal-900 text-white':'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100')}>
        {marked ? <Check size={16}/> : <Plus size={16}/>}{text}
      </button>
      <button type="button" disabled={s.saving}
        onClick={()=>s.update(art.src,{technique:oil?'Mixed technique':'Oil'})}
        className={button+'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100'}>{move}</button>
    </>}
    <button type="button" disabled={s.saving} onClick={()=>s.update(art.src,{removed:!hidden})}
      className={button+(hidden?'bg-teal-900 text-white border-teal-900':'bg-white border-red-200 text-red-900 hover:bg-red-50')}>
      {hidden ? (he?'החזרה לאתר':'Restore to site') : (he?'הסרה מהאתר':'Remove from site')}
    </button>
    {large && s.failed && <span role="alert" className="text-white">{he?'השמירה נכשלה':'Save failed'}</span>}
  </div>
}
