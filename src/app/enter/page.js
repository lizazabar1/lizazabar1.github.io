'use client'

import {useContext, useRef, useState, useEffect} from 'react'
import {ArrowLeft, ArrowRight, Mail} from 'lucide-react'
import {ImagePreview} from '../../../utils/ImagePreview'
import {artistName} from '../../../utils/artist'
import {formats} from '../../../utils/formats'
import {jerusalemImage, JerusalemThumbnail, worldUrl, useWorld, DiamondCursor} from '../../components/Jerusalem'
import './enter.css'
import './chooser.css'

export default function EnterPainting() {
  const {language} = useContext(ImagePreview)
  const he = language === 'he'
  const [work,setWork] = useState('jerusalem')
  useEffect(()=>{
    function select() {
      setWork(location.hash==='#kapara' ? 'kapara' : 'jerusalem')
      window.scrollTo(0,0)
    }
    select()
    window.addEventListener('hashchange',select)
    return ()=>window.removeEventListener('hashchange',select)
  },[])
  const kapara = work==='kapara'
  const picture = useRef(null)
  const openWorld = useWorld(he, picture, true, false, work)
  const date = formats.date({year:'2025',month:kapara?'02':'05'},language)
  const titles = {jerusalem:he?'מעל הרי ירושלים':'Above the mountains of Jerusalem',kapara:he?'כפרה':'The cow'}
  const title = titles[work]
  const technique = kapara ? (he?'צבעי שמן ודיו על בד':'Oil and ink on canvas') : (he?'שמן, פחם ודיו על בד':'Oil, charcoal and ink on canvas')
  const note = kapara
    ? (he?'מסע תלת־ממדי בין שני ציורים · הנוף והצד הנסתר הושלמו בעזרת בינה מלאכותית':'A 3D journey between two paintings · The landscape and hidden side were completed with AI')
    : (he?'פרשנות תלת־ממדית · הנוף הורחב בעזרת בינה מלאכותית':'A 3D interpretation · Landscape extended with AI')
  const inquiry = he
    ? 'שלום ליזה, אשמח לדעת אם הציור ״'+title+'״ זמין לרכישה, מה מחירו והאם אפשר לראות אותו מקרוב.'
    : 'Hello Liza, could you tell me whether “'+title+'” is available, its price, and if I could see it in person?'
  const mail = 'mailto:lizazabar@gmail.com?subject='+encodeURIComponent(title+' ('+date+')')+'&body='+encodeURIComponent(inquiry)
  return <article className="paintingIntro" data-work={work}>
    <a ref={picture} className="introImage" href={worldUrl(he, 'original',work)} onClick={e=>openWorld(e,'original')}
       aria-label={he ? 'הצגת הציור המקורי' : 'View the original painting'}>
      <img key={work} src={kapara?'/kapara/painting.jpg':jerusalemImage} alt={title} width={kapara?4039:2461} height={kapara?3388:3364} fetchPriority="high" draggable="false"/>
      <DiamondCursor/>
    </a>
    <section dir={he ? 'rtl' : 'ltr'}>
      <p className="introArtist">{artistName[language]}</p>
      <h1 aria-live="polite">{title}</h1>
      <p className="introDetails">{technique} · {date}<br/>
        <bdi dir="ltr">{kapara?'60 × 50':'110 × 90'}</bdi> {he ? 'ס״מ' : 'cm'}</p>
      <p className="introQuestions">{kapara ? (he ? <>
        שתי כפות ידיים נחות על האבנים.<br/>מה רואה הפרה מעבר למסגרת?<br/>לאן מוביל הערוץ שבין המצוקים?<br/>ומי נופל מן השמיים מעל הרי ירושלים?
      </> : <>
        Two hands rest on the stones.<br/>What does the cow see beyond the frame?<br/>Where does the ravine between the cliffs lead?<br/>And who is falling from the sky above the mountains of Jerusalem?
      </>) : he ? <>
        יד מושטת אל פנים מורמות.<br/>מה רואים מהמרווח הקטן שביניהן?<br/>לאן מוביל השביל?<br/>ואיך נראית התהום שכולנו נופלים אליה?
      </> : <>
        A hand reaches toward an upturned face.<br/>What can you see through the gap between them?<br/>Where does the path lead?<br/>And what does the abyss we all fall into look like?
      </>}</p>
      <a className="enterWorld" href={worldUrl(he,'enter',work)} onClick={e=>openWorld(e,'enter')}>
        {he ? <>להיכנס לציור <ArrowLeft size={20}/></> : <>Enter the painting <ArrowRight size={20}/></>}
        <DiamondCursor/>
      </a>
      <p className="introNote">{note}</p>
      <a className="inquireOriginal" href={mail}><Mail size={18}/>{he ? 'פנייה לליזה בעניין רכישת הציור המקורי' : 'Ask Liza about buying the original painting'}</a>
      <div className="paintingChooser" role="navigation" aria-label={he?'בחירת ציור':'Choose a painting'}>
        {Object.entries(titles).map(([id,label])=>
          <a key={id} href={'#'+id} aria-current={work===id?'page':undefined} title={label}>
            {id==='jerusalem'?<JerusalemThumbnail title={label}/>:<img src="/variants/small/kapara%202.jpg.webp" alt=""/>}
            <span>{label}</span>
          </a>)}
      </div>
    </section>
  </article>
}
