'use client'

import {useContext, useEffect, useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, Maximize, X, ChevronLeft, ChevronRight} from 'lucide-react'
import Link from 'next/link'
import {ImagePreview} from '../../utils/ImagePreview'
import {formats} from '../../utils/formats'
import {classify} from '../../utils/curation.mjs'
import Socials from '../components/socials'
import './home.css'

const featured = ['rachel-leah','icon','gates','stones'].map(name=>'/images/'+name+'.jpg')
const pad = n => String(n).padStart(2,'0')

function inquiry(title,year,he) {
  const message = he
    ? 'שלום ליזה, אשמח לדעת אם הציור ״'+title+'״ זמין לרכישה, מה מחירו והאם אפשר לראות אותו מקרוב.'
    : 'Hello Liza, could you tell me whether “'+title+'” is available, its price, and if I could see it in person?'
  return 'mailto:lizazabar@gmail.com?subject='+encodeURIComponent(title+' ('+year+')')+'&body='+encodeURIComponent(message)
}

function Showcase({works,language}) {
  const he = language==='he'
  const tr = (h,e)=>he?h:e
  const [index,setIndex] = useState(()=>{
    const n = Number(location.hash.match(/^#work-([0-9]+)$/)?.[1])
    return n>0 && n<=works.length ? n-1 : 0
  })
  const [zoom,setZoom] = useState(false)
  const [quiet,setQuiet] = useState(false)
  const dialog = useRef(null)
  const timer = useRef(null)
  const native = useRef(false)
  const choice = index % works.length
  const work = works[choice]
  const m = work.metadata
  const title = formats.title(m,language)
  const prev = tr('הקודם','Previous')
  const next = tr('הבא','Next')
  const back = he?<ArrowRight size={19}/>:<ArrowLeft size={19}/>
  const forward = he?<ArrowLeft size={19}/>:<ArrowRight size={19}/>
  const full = tr('מסך מלא','Full screen')
  const wake = () => {
    clearTimeout(timer.current)
    setQuiet(false)
    timer.current = setTimeout(()=>setQuiet(true),2600)
  }
  const go = n => {
    const target = (n+works.length)%works.length
    setIndex(target)
    window.history.replaceState(null,'','#work-'+(target+1))
    setZoom(false)
    if(dialog.current?.open) wake()
  }
  function open() {
    dialog.current.showModal()
    wake()
    const root=document.documentElement
    if(document.fullscreenEnabled && !document.fullscreenElement){
      root.requestFullscreen?.().catch(()=>{}) // The dialog also fills browsers without native fullscreen.
    }
  }
  function closed() {
    clearTimeout(timer.current)
    setZoom(false)
    if(native.current && document.fullscreenElement) document.exitFullscreen().catch(()=>{})
    native.current=false
  }
  useEffect(()=>{
    const panel=dialog.current
    const changed=()=>{
      if(!panel.open) return
      if(document.fullscreenElement) native.current=true
      else if(native.current) panel.close()
    }
    document.addEventListener('fullscreenchange',changed)
    return ()=>{
      document.removeEventListener('fullscreenchange',changed)
      clearTimeout(timer.current)
      if(native.current && document.fullscreenElement) document.exitFullscreen().catch(()=>{})
    }
  },[])
  useEffect(()=>{
    const keys=e=>{
      if(e.altKey || e.ctrlKey || e.metaKey) return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        go(choice+((e.key==='ArrowLeft')===he?1:-1))
      }
      if(e.key==='Escape' && dialog.current.open) dialog.current.close()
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
        <p><bdi dir="ltr">{m.height} × {m.width}</bdi> {tr('ס״מ','cm')}　·　{m.year}</p>
      </div>
      <div className="workActions">
        {m.sold?<span>{formats.ownership(m,language)}</span>:
          <a href={inquiry(title,m.year,he)}>{tr('לבירור מחיר וזמינות','Price and availability')} {forward}</a>}
        <button type="button" onClick={open}><Maximize size={17}/>{full}</button>
      </div>
      <div className="miniatures" role="group" aria-label={tr('בחירת ציור','Choose painting')}>
        {works.map((art,i)=><button key={art.src} type="button"
          aria-pressed={choice===i} onClick={()=>go(i)}
          title={formats.title(art.metadata,language)}>
          <img alt={formats.title(art.metadata,language)} src={art.src}/>
        </button>)}
      </div>
      <div className="paging">
        <button type="button" onClick={()=>go(choice-1)}>{back}{prev}</button>
        <span dir="ltr">{pad(choice+1)}　/　{pad(works.length)}</span>
        <button type="button" onClick={()=>go(choice+1)}>{next}{forward}</button>
      </div>
    </section>
    <button className="canvas" type="button" onClick={open} aria-label={full+' — '+title}>
      <img src={work.src} alt={title} fetchPriority="high"/>
    </button>
    <dialog className={'blackRoom'+(quiet?' quiet':'')} ref={dialog} aria-label={title}
      onClose={closed} onPointerMove={wake} onPointerDown={wake} onKeyDown={wake}>
      <div className="zoomArea" key={work.src}>
        <img className={zoom?'magnified':''} alt={title} src={work.src} onClick={e=>{
          const img=e.currentTarget
          const rect=img.getBoundingClientRect()
          const x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height
          setZoom(!zoom)
          if(!zoom) requestAnimationFrame(()=>img.parentElement?.scrollTo(x*img.width-innerWidth/2,y*img.height-innerHeight/2))
        }}/>
      </div>
      <button type="button" className="exitRoom" aria-label={tr('סגירה','Close')} onClick={()=>dialog.current.close()}><X/></button>
      <button type="button" className="toLeft" aria-label={he?next:prev} onClick={()=>go(choice+(he?1:-1))}><ChevronLeft/></button>
      <button type="button" className="toRight" aria-label={he?prev:next} onClick={()=>go(choice+(he?-1:1))}><ChevronRight/></button>
    </dialog>
  </div>
}

export default function Home() {
  const {selection,language}=useContext(ImagePreview)
  const [items,setItems]=useState([])
  const [failed,setFailed]=useState(false)
  const he=language==='he'
  useEffect(()=>{
    fetch('/artworks.json',{cache:'no-cache'}).then(r=>r.json()).then(list=>{
      const byPath=new Map(list.map(a=>[a.src,a]))
      const old=list.filter(a=>a.metadata.categories.includes('Best')).map(a=>a.src)
      setItems([...new Set([...featured,...old])].map(src=>byPath.get(src)).filter(Boolean))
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
