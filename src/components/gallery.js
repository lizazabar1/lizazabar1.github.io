'use client'
import {PaintingThumbnail} from './Painting'
import {jerusalemImage, JerusalemThumbnail} from './Jerusalem'

import { useState, useEffect, useContext, useLayoutEffect, useRef } from "react";
import { ImagePreview } from "../../utils/ImagePreview";
import { formats } from "../../utils/formats";
import { STRINGS } from "../../utils/STRINGS";
import original from "../../lib/initial-order.json";
import { SelectionButton, seriesKeys } from "./selection";
import { underpaintings } from "./usePaintingVersion";
import {artistName} from '../../utils/artist'
import Link from "next/link";
import { classify } from "../../utils/curation.mjs";

// The ink stages are derived from available images, not a manually edited series.
const oilTabs = ['all', ...seriesKeys, 'underpaint'];

function WorkCount({count}) {
  return <span dir="ltr" className="shrink-0 text-sm text-zinc-600 tabular-nums">({count})</span>;
}

// Keep the first visible member in place, including its column group.
function gatherSeries(groups, sources) {
  const members = new Set(sources);
  const series = groups.flat().filter(art => members.has(art.src));
  if (series.length < 2) return groups;
  return groups.map(group => group.flatMap(art => {
    if (art === series[0]) return series;
    return members.has(art.src) ? [] : [art];
  }));
}

// Keep both sets in their existing reading order. On desktop, start each
// continuation just below the last caption in its own column.
function useOilColumns(enabled, firstCount, laterCount) {
  const firstGroup = useRef(null);
  const laterGroup = useRef(null);
  useLayoutEffect(() => {
    const upper = firstGroup.current;
    const lower = laterGroup.current;
    if (!enabled || !upper || !lower) return;

    function align() {
      const bottoms = new Map();
      if (getComputedStyle(upper).columnCount === '3') {
        const gap = parseFloat(getComputedStyle(upper.firstElementChild).marginBottom);
        const start = lower.getBoundingClientRect().top;
        for (const card of upper.children) {
          bottoms.set(card.offsetLeft, card.getBoundingClientRect().bottom + gap - start);
        }
      }
      // Read all positions before writing. Translation doesn't change the
      // browser's column balancing or trigger another resize.
      const offsets = Array.from(lower.children, card => [card, bottoms.get(card.offsetLeft)]);
      for (const [card, offset] of offsets) {
        card.style.translate = offset ? `0 ${offset}px` : '';
      }
    }

    const observer = new ResizeObserver(align);
    observer.observe(upper);
    observer.observe(lower);
    for (const card of upper.children) observer.observe(card);
    align();
    return () => {
      observer.disconnect();
      for (const card of lower.children) card.style.translate = '';
    };
  }, [enabled, firstCount, laterCount]);
  return [firstGroup, laterGroup];
}

export default function Gallery({category, heading, collection}) {
  const { language, open, isOpen, selection:s } = useContext(ImagePreview);
  const additional = heading === 'additional';
  const [items, setItems] = useState([]);
  const [error, setError] = useState(false);
  const oil = heading === 'oil';
  const [subset, setSubset] = useState('all');
  const [review, setReview] = useState([]);
  const tabs = oil ? [...oilTabs, ...(s.canChoose && review.length ? ['review'] : [])]
                   : collection ? ['all', collection] : ['all'];
  const [archive, setArchive] = useState(false);
  const showRemoved = s.canEdit && s.editing && archive;
  const hidden = new Set(s.curation.removed);
  const additionalCount = [...s.selected].filter(src=>!hidden.has(src)).length;
  const he = language === 'he';
  const text = key => STRINGS.titles[key][language];

  useEffect(() => {
    // A local review link can group an import batch without changing its
    // gallery order, series membership, or the public navigation.
    const refs = s.canChoose ? new URLSearchParams(location.search).get('review') : null;
    const batch = refs ? refs.split(',').filter(id=>/^[OM]\d+$/.test(id)) : [];
    setReview(batch);
    const readHash = () => {
      const key = location.hash.slice(1);
      const valid = (oil && oilTabs.includes(key)) || key === collection || (key === 'review' && batch.length);
      setSubset(valid ? key : 'all');
    };
    readHash();
    window.addEventListener('hashchange', readHash);
    return () => window.removeEventListener('hashchange', readHash);
  }, [oil, collection, s.canChoose]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/artworks.json', {signal:controller.signal})
      .then(res => res.json())
      .then(setItems)
      .catch(e => { if (e.name !== 'AbortError') setError(true) });
    return () => controller.abort();
  }, [category, collection, additional]);

  const loaded = s.ready && items.length > 0;
  const gallery = !loaded ? [] : items.map(a=>classify(a,s.curation)).filter(({src,metadata:m}) => {
    if (showRemoved) return hidden.has(src);
    if (hidden.has(src)) return false;
    if (additional) return s.selected.has(src);
    return m.categories.includes(category) && (s.editing || !s.selected.has(src));
  });
  function groupWorks(list, key) {
    if (showRemoved || key === 'all') return list;
    if (key === 'review') return list.filter(a=>s.canChoose && review.includes(a.metadata.reference));
    if (oil && key === 'underpaint') return list.filter(a=>underpaintings[a.src]);
    if (oil) return list.filter(a=>s.oilSeries[key]?.includes(a.src));
    return list.filter(({metadata:m})=>m.series === key || m.collection === key);
  }
  // Every tab counts the same filtered works it would show when opened.
  const filtered = s.availableOnly && !showRemoved ? gallery.filter(a=>!a.metadata.sold) : gallery;
  const byTab = Object.fromEntries(tabs.map(key=>[key, groupWorks(filtered, key)]));
  const visible = byTab[subset] ?? byTab.all;
  const inGallery = filtered === gallery ? visible : groupWorks(gallery, subset);
  const countLayout = 'inline-flex items-baseline gap-1.5 ' + (he ? '' : 'flex-row-reverse ');
  // Keep the original works together above the additions, even after a manifest rebuild.
  const prioritized = visible.filter(a=>a.metadata.position>0).sort((a,b)=>a.metadata.position-b.metadata.position);
  const first = prioritized.concat(visible.filter(a => !a.metadata.position && original.includes(a.src))
    .sort((a,b) => original.indexOf(a.src) - original.indexOf(b.src)));
  const later = visible.filter(a => !a.metadata.position && !original.includes(a.src));
  const allOils = oil && subset === 'all';
  const rows = allOils && !showRemoved
    ? gatherSeries([first, later], s.oilSeries['red-flowers'])
    : oil && !allOils ? [first.concat(later)] : [first, later];
  const artworks = rows.flat();
  const groups = useOilColumns(allOils, rows[0].length, rows[1]?.length);
  return <section className="mt-6 md:mt-0" dir={he?'rtl':'ltr'}>
    <h1 className="text-zinc-900 text-2xl mb-3">
      <span className={countLayout}>
        {showRemoved ? (he?'ציורים שהוסרו':'Removed paintings') : text(heading)}
        {additional && loaded && !showRemoved && <WorkCount count={visible.length}/>}
      </span>
    </h1>
    {!showRemoved && <nav className={'flex items-center gap-x-5 gap-y-3 mb-5 flex-wrap '+
      (s.canChoose?'sticky top-0 z-10 border-y border-zinc-200 py-2':'')}>
      {!additional && tabs.map(key => <a key={key} href={'#'+key}
        aria-current={subset === key ? "true" : undefined}
        onClick={e=>{
          setSubset(key);
          if (s.canChoose) e.currentTarget.closest('section').scrollIntoView({block:'start'});
        }}
        className={countLayout + (subset === key ? '' : 'text-zinc-600 hover:text-black')}>
        <span className={subset === key ? 'underline underline-offset-4' : undefined}>
          {key === 'lighthouse' ? <>{text('fromBook')} <cite className="italic">{text(key)}</cite></>
            : key === 'review' ? (he?'הקבצים האחרונים':'Recent files') : text(key)}
        </span>
        {loaded && <WorkCount count={byTab[key].length}/>}
      </a>)}
      <label className="flex items-center gap-2 cursor-pointer text-base text-zinc-800">
        <input type="checkbox" className="w-4 h-4 cursor-pointer accent-teal-900"
          checked={s.availableOnly} onChange={e=>s.setAvailableOnly(e.target.checked)}/>
        {he?'זמינים לרכישה בלבד':'Available for purchase only'}
      </label>
      {loaded && <span className="sr-only" role="status">
        {he ? 'עבודות בתצוגה' : 'Works shown'} {visible.length}
      </span>}
    {s.canChoose && <div className="flex items-center gap-3 text-sm">
      <button type="button" disabled={s.saving} onClick={()=>s.setChoosing(!s.choosing)}
        className="cursor-pointer rounded bg-teal-900 px-3 py-2 text-white">
        {s.choosing ? (he?'סיום סימון':'Finish selecting') : (he?'סימון לקבוצות':'Select series')}
      </button>
      <span role="status" className={s.failed?'text-red-800':'text-zinc-600'}>
        {s.failed ? (he?'השמירה נכשלה':'Save failed') : s.saving ? (he?'שומר…':'Saving…') : (he?'נשמר במחשב':'Saved locally')}
      </span>
    </div>}
    </nav>}
    {oil && subset !== 'all' && s.ready && items.length > 0 && !inGallery.length && <p className="my-6">
      {he?'עדיין לא נבחרו ציורים לקבוצה זו.':'No paintings selected for this series yet.'}{' '}
      <a href="#all" className="underline underline-offset-4">{he?'חזרה לכל העבודות':'Back to all works'}</a>
    </p>}
    {s.canEdit && <div className="sticky top-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-1 mb-5 bg-neutral-50 py-2 border-y border-zinc-200 text-sm">
      <button type="button" aria-pressed={s.editing} disabled={s.saving} onClick={()=>{setArchive(false);s.setEditing(!s.editing)}}
        className="cursor-pointer rounded px-3 py-2 text-white bg-teal-900">
        {s.editing ? (he?'סיום סימון':'Finish selecting') : (he?'סימון ציורים':'Select paintings')}
      </button>
      <Link href="/additional" onClick={()=>setArchive(false)} className="underline underline-offset-4">{text('additional')} ({additionalCount})</Link>
      <button type="button" onClick={e=>{
        s.setEditing(true);setArchive(!showRemoved);
        e.currentTarget.closest('section')?.scrollIntoView({block:'start'});
      }} className="cursor-pointer underline underline-offset-4">
        {showRemoved ? (he?'חזרה לגלריה':'Back to gallery') : (he?'הוסרו מהאתר':'Removed')+' ('+hidden.size+')'}
      </button>
      <span role="status" className="text-zinc-600">{s.saving ? (he?'שומר…':'Saving…') :
        (he?'נשמר במחשב בלבד':'Saved locally')}</span>
    </div>}
    {s.failed && <p role="alert">{he?'לא ניתן לעדכן את רשימת הבחירות. נסו שוב.':'Could not update selection. Please retry.'}</p>}
    {showRemoved && !visible.length && <p>{he?'אין ציורים שהוסרו.':'No removed paintings.'}</p>}
    {!showRemoved && s.availableOnly && inGallery.length>0 && !visible.length &&
      <p className="my-6">{he?'אין עבודות זמינות לרכישה בבחירה זו.':'No works are available in this selection.'}{' '}
        <button className="underline cursor-pointer" onClick={()=>s.setAvailableOnly(false)}>{text('all')}</button>
      </p>}
    {additional && !showRemoved && s.ready && items.length>0 && !inGallery.length && !s.failed && <div className="my-8">
      <p>{he?'עדיין אין ציורים בקטגוריה זו.':'There are no additional paintings yet.'}</p>
      {s.canEdit && <p className="mt-2">{he?'כדי לבחור עבודות, לחצו על ״סימון ציורים״ ועברו לאחת הגלריות.':'Choose “Select paintings” and open a gallery.'}</p>}
      <div className="mt-4 flex gap-6 underline underline-offset-4">
        <Link href="/oil">{text('oil')}</Link><Link href="/mixed">{text('mixed')}</Link>
      </div>
    </div>}
    {!showRemoved && subset==='lighthouse' && <p className="mb-7 text-zinc-600">{he
      ? 'צבעי מים ודיו מתוך הנובלה הגרפית מאת '+artistName.he+', שראתה אור ב־2015.'
      : 'Watercolours and ink drawings from '+artistName.en+'’s graphic novella, published in 2015.'}</p>}
    {error && <p role="alert">{he?'טעינת הציורים נכשלה. נסו לרענן את הדף.':'Could not load the paintings. Please reload.'}</p>}
    {rows.map((group,n) => group.length > 0 && <div key={n} ref={groups[n]} dir="ltr"
      className="columns-2 md:columns-3 gap-4 md:gap-10">
      {group.map((art,i) => {
        const caption = formats.outer(art.metadata, language);
        const position = i + (n ? rows[0].length : 0);
        return <div key={art.src} className="w-full mb-5 break-inside-avoid">
          <button className="block w-full cursor-zoom-in"
          onClick={() => open(position, artworks.map(a=>items.find(item=>item.src===a.src)))}>
          {oil && art.src === jerusalemImage
            ? <JerusalemThumbnail gallery paused={isOpen} title={formats.title(art.metadata,language)}/>
            : <PaintingThumbnail src={art.src} alt={formats.title(art.metadata,language)}
                loading={position<6?'eager':'lazy'} width={art.metadata?.pixelWidth}
                height={art.metadata?.pixelHeight} className="w-full h-auto"/>}
          {(caption || art.metadata.sold) && <span className="galleryCredit">
            {caption && <span dir={he?'rtl':'ltr'} className={'workTitle block text-center mt-2 '+(art.metadata.title?.[language]?'text-zinc-900':'text-sm text-zinc-600')}>{caption}</span>}
            {art.metadata.sold && <span dir="auto" className="collectionMark">
              {formats.ownership(art.metadata,language)}
            </span>}
          </span>}
          </button>
          {s.editing && <div dir={he?'rtl':'ltr'} className="text-xs text-center text-zinc-600 mt-1">
            {art.metadata.categories.includes('Oil') ? text('oil') : text('mixed')}
          </div>}
          <SelectionButton art={art}/>
        </div>
      })}
    </div>)}
  </section>
}
