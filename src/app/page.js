'use client'
import Painting, {PaintingThumbnail, ZoomPointer} from '../components/Painting'

import {phoneView, usePaintingSwipe} from '../components/usePaintingSwipe'
import {useMobileSlideshow} from '../components/useMobileSlideshow'
import {useCallback, useContext, useEffect, useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, Maximize, Pause, Play} from 'lucide-react'
import Link from 'next/link'
import {ImagePreview} from '../../utils/ImagePreview'
import {formats} from '../../utils/formats'
import {classify} from '../../utils/curation.mjs'
import Socials from '../components/socials'
import FullscreenArtwork from '../components/FullscreenArtwork'
import {usePaintingVersion} from '../components/usePaintingVersion'
import {jerusalemImage, JerusalemThumbnail, useWorld, DiamondCursor} from '../components/Jerusalem'
import './home.css'

const pad = n => String(n).padStart(2,'0')

// Touchscreens scroll the strip natively. Allow the same gesture with a
// mouse in the phone preview, without turning a drag into a selection.
function useStripDrag(setPlaying) {
  const drag = useRef(null)
  const dragged = useRef(false)
  const touchStart = useRef(null)
  return {
    // Native scrolling can cancel pointer events before the first move.
    onTouchStart(e) { touchStart.current = e.touches[0] },
    onTouchMove(e) {
      const start = touchStart.current
      if (!start || e.touches.length !== 1 || !matchMedia(phoneView).matches) return
      const dx = Math.abs(e.touches[0].clientX - start.clientX)
      const dy = Math.abs(e.touches[0].clientY - start.clientY)
      if (dx > 6 && dx > dy) {
        touchStart.current = null
        setPlaying(false)
      }
    },
    onPointerDown(e) {
      dragged.current = false
      if (e.pointerType !== 'mouse' || e.button !== 0 || !matchMedia(phoneView).matches) return
      drag.current = {x:e.clientX, scroll:e.currentTarget.scrollLeft, id:e.pointerId}
    },
    onPointerMove(e) {
      const start = drag.current
      if (!start || e.pointerId !== start.id || !(e.buttons & 1)) return
      const dx = e.clientX - start.x
      if (!dragged.current && Math.abs(dx) < 6) return
      if (!dragged.current) {
        dragged.current = true
        setPlaying(false)
        e.currentTarget.setPointerCapture(e.pointerId)
      }
      e.currentTarget.scrollLeft = start.scroll - dx
    },
    onPointerUp() { drag.current = null },
    onPointerCancel() { drag.current = null },
    onClickCapture(e) {
      if (dragged.current && e.detail) {
        e.preventDefault()
        e.stopPropagation()
        dragged.current = false
      }
    },
    onDragStart(e) {
      if (matchMedia(phoneView).matches) e.preventDefault()
    }
  }
}

function inquiry(title,year,he) {
  const message = he
    ? 'שלום ליזה, אשמח לדעת אם הציור ״'+title+'״ זמין לרכישה, מה מחירו והאם אפשר לראות אותו מקרוב.'
    : 'Hello Liza, could you tell me whether “'+title+'” is available, its price, and if I could see it in person?'
  return 'mailto:lizazabar@gmail.com?subject='+encodeURIComponent(title+' ('+year+')')+'&body='+encodeURIComponent(message)
}

// A new fullscreen session always opens on the finished work.
function HomeFullscreen({src, he, ...controls}) {
  const version = usePaintingVersion(src, he)
  return <FullscreenArtwork {...controls} he={he} version={version}/>
}

function Showcase({works,language}) {
  const he = language==='he'
  const tr = (h,e)=>he?h:e
  const [index,setIndex] = useState(()=>{
    const n = Number(location.hash.match(/^#work-([0-9]+)$/)?.[1])
    return n>0 && n<=works.length ? n-1 : 0
  })
  const [fullscreen, setFullscreen] = useState(false)
  const choice = index % works.length
  const work = works[choice]
  const hasWorld = work.src === jerusalemImage
  const m = work.metadata
  const title = formats.title(m,language)
  const prev = tr('הקודם','Previous')
  const next = tr('הבא','Next')
  const back = he?<ArrowRight size={19}/>:<ArrowLeft size={19}/>
  const forward = he?<ArrowLeft size={19}/>:<ArrowRight size={19}/>
  const full = tr('מסך מלא','Full screen')
  const open = () => setFullscreen(true)
  const canvas = useRef(null)
  const rail = useRef(null)
  const advance = useCallback(n => {
    const target = (n+works.length)%works.length
    setIndex(target)
    window.history.replaceState(null,'','#work-'+(target+1))
  }, [works.length])
  const [playing, setPlaying] = useMobileSlideshow(canvas, choice, advance)
  const openWorld = useWorld(he, canvas, hasWorld && !fullscreen, playing)
  const stripDrag = useStripDrag(setPlaying)
  function revealPainting() {
    // The showcase starts directly below the sticky header.
    if (window.scrollY > 0 && !document.querySelector('dialog[open]')) {
      window.scrollTo({top:0, behavior:'instant'})
    }
  }
  const go = n => {
    if (matchMedia(phoneView).matches) {
      setPlaying(false)
      revealPainting()
    }
    advance(n)
  }
  function togglePlayback() {
    if (!playing) revealPainting()
    setPlaying(v=>!v)
  }
  const left = () => go(choice+(he?1:-1))
  const right = () => go(choice+(he?-1:1))
  const swipe = usePaintingSwipe(fullscreen ? null : work.src, left, right, () => setPlaying(false))
  const playLabel = playing ? tr('השהיית המצגת','Pause slideshow') : tr('הפעלת המצגת','Play slideshow')

  useEffect(()=>{
    const strip = rail.current
    function follow() {
      if (!matchMedia(phoneView).matches) return
      const item = strip.children[choice]
      const card = item.getBoundingClientRect()
      const bounds = strip.getBoundingClientRect()
      if (card.left < bounds.left-1 || card.right > bounds.right+1) {
        strip.scrollBy({left:card.left-bounds.left+(card.width-bounds.width)/2, behavior:'instant'})
      }
    }
    follow()
    window.addEventListener('resize',follow)
    return ()=>window.removeEventListener('resize',follow)
  },[choice,he])
  useEffect(()=>{
    const keys=e=>{
      if(e.altKey || e.ctrlKey || e.metaKey) return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        go(choice+((e.key==='ArrowLeft')===he?1:-1))
      }
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  })

  return <div className="showcase">
    <section className="folio">
      <div className="workInfo" aria-live="polite">
        <div className="collectionName">{tr('עבודות נבחרות','Selected paintings')}</div>
        <h1 className={title.length>15?'longTitle':''}>{title}</h1>
        <p>{m.technique[language]}</p>
        <p>{m.height && m.width && <><span className="whitespace-nowrap"><bdi dir="ltr">{m.height} × {m.width}</bdi> {tr('ס״מ','cm')}</span>{m.year && ' · '}</>}<span className="whitespace-nowrap">{formats.date(m,language)}</span></p>
      </div>
      <div className="workActions">
        {m.sold?<span className="collectionMark">{formats.ownership(m,language)}</span>:
          <a href={inquiry(title,formats.date(m,language),he)}>{tr('לבירור מחיר וזמינות','Price and availability')} {forward}</a>}
        <button className="playToggle" type="button" aria-label={playLabel} title={playLabel}
          onClick={togglePlayback}>{playing?<Pause size={15}/>:<Play size={15}/>}</button>
        <button type="button" onClick={open}><Maximize size={17}/>{full}</button>
      </div>
      <div className="miniatures" ref={rail} {...stripDrag} role="group" aria-label={tr('בחירת ציור','Choose painting')}>
        {works.map((art,i)=><button key={art.src} type="button"
          aria-pressed={choice===i} onClick={()=>go(i)}
          title={formats.title(art.metadata,language)}>
          {art.src === jerusalemImage
            ? <><JerusalemThumbnail title={formats.title(art.metadata,language)}/><DiamondCursor/></>
            : <PaintingThumbnail size="small" alt={formats.title(art.metadata,language)} src={art.src}/>}
        </button>)}
      </div>
      <div className="paging">
        <button type="button" aria-label={prev} onClick={()=>go(choice-1)}>{back}<span>{prev}</span></button>
        <span dir="ltr">{pad(choice+1)}　/　{pad(works.length)}</span>
        <button type="button" aria-label={next} onClick={()=>go(choice+1)}><span>{next}</span>{forward}</button>
      </div>
    </section>
    <button className="canvas" ref={canvas} {...swipe} type="button"
      onClick={hasWorld ? openWorld : open}
      aria-label={(hasWorld ? tr('כניסה למודל התלת־ממדי','Enter the 3D scene') : full)+' — '+title}>
      {!fullscreen && <Painting size={swipe['data-detail']?'large':'view'} src={work.src} alt={title} fetchPriority="high"/>}
      {!fullscreen && (hasWorld ? <DiamondCursor/> : <ZoomPointer src={work.src}/>)}
    </button>
    {fullscreen && <HomeFullscreen onExit={()=>setFullscreen(false)}
      src={work.src} title={title} he={he} leftIsNext={he} left={left} right={right}/>}
  </div>
}

export default function Home() {
  const {selection,language}=useContext(ImagePreview)
  const [items,setItems]=useState([])
  const [failed,setFailed]=useState(false)
  const he=language==='he'
  useEffect(()=>{
    fetch('/artworks.json',{cache:'no-cache'}).then(r=>r.json()).then(list=>{
      const home = list.filter(a=>a.metadata.homeOrder).sort((a,b)=>a.metadata.homeOrder-b.metadata.homeOrder)
      // Apply the requested swap only while the catalog still has the previous pair.
      if (home[3]?.src === '/images/gates.jpg' && home[5]?.src === jerusalemImage) {
        [home[3], home[5]] = [home[5], home[3]]
      }
      setItems(home)
    }).catch(()=>setFailed(true))
  },[])
  const works=items.filter(a=>!selection.curation.removed.includes(a.src)).map(a=>classify(a,selection.curation))
  return <div className="portfolio" dir={he?'rtl':'ltr'}>
    {failed?<p role="alert">{he?'הציורים לא נטענו. נסו לרענן את העמוד.':'Unable to load paintings. Please refresh.'}</p>:
      selection.ready && works.length?<Showcase works={works} language={language}/>:<div className="showcase" aria-busy="true"/>}
    <aside className="artistNote">
      <h2><Link href="/about">{he?'על האומנית':'About the artist'} {he?'←':'→'}</Link></h2>
      <div>
        <blockquote>{he?'״גם בעבודות שבהן לא רואים את שכבת הדיו, היא קיימת שם מתחת לעור הצבע.״':'“Even in works where the ink layer cannot be seen, it still lives beneath the skin of the paint.”'}</blockquote>
      </div>
    </aside>
    <footer><Socials/><a href="mailto:lizazabar@gmail.com">lizazabar@gmail.com</a></footer>
  </div>
}
