'use client'

import {useContext, useEffect, useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, Maximize} from 'lucide-react'
import Link from 'next/link'
import {ImagePreview} from '../../utils/ImagePreview'
import {formats} from '../../utils/formats'
import {classify} from '../../utils/curation.mjs'
import Socials from '../components/socials'
import FullscreenArtwork from '../components/FullscreenArtwork'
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
  const fullscreen = useRef(null)
  const choice = index % works.length
  const work = works[choice]
  const m = work.metadata
  const title = formats.title(m,language)
  const prev = tr('הקודם','Previous')
  const next = tr('הבא','Next')
  const back = he?<ArrowRight size={19}/>:<ArrowLeft size={19}/>
  const forward = he?<ArrowLeft size={19}/>:<ArrowRight size={19}/>
  const full = tr('מסך מלא','Full screen')
  const open = () => fullscreen.current.open()
  const go = n => {
    const target = (n+works.length)%works.length
    setIndex(target)
    window.history.replaceState(null,'','#work-'+(target+1))
  }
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
    <FullscreenArtwork ref={fullscreen} src={work.src} title={title} he={he} leftIsNext={he}
      left={()=>go(choice+(he?1:-1))} right={()=>go(choice+(he?-1:1))}/>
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
