'use client'

import {useContext, useRef} from 'react'
import {ArrowLeft, ArrowRight, Mail} from 'lucide-react'
import {ImagePreview} from '../../../utils/ImagePreview'
import {artistName} from '../../../utils/artist'
import {formats} from '../../../utils/formats'
import {jerusalemImage, worldUrl, useWorld, DiamondCursor} from '../../components/Jerusalem'
import './enter.css'

export default function EnterPainting() {
  const {language} = useContext(ImagePreview)
  const he = language === 'he'
  const picture = useRef(null)
  const openWorld = useWorld(he, picture)
  const date = formats.date({year:'2025',month:'05'},language)
  const title = he ? 'מעל הרי ירושלים' : 'Above the mountains of Jerusalem'
  const inquiry = he
    ? 'שלום ליזה, אשמח לדעת אם הציור ״'+title+'״ זמין לרכישה, מה מחירו והאם אפשר לראות אותו מקרוב.'
    : 'Hello Liza, could you tell me whether “'+title+'” is available, its price, and if I could see it in person?'
  const mail = 'mailto:lizazabar@gmail.com?subject='+encodeURIComponent(title+' ('+date+')')+'&body='+encodeURIComponent(inquiry)
  return <article className="paintingIntro">
    <a ref={picture} className="introImage" href={worldUrl(he, 'original')} onClick={e=>openWorld(e,'original')}
       aria-label={he ? 'הצגת הציור המקורי' : 'View the original painting'}>
      <img src={jerusalemImage} alt={title} width="2461" height="3364" fetchPriority="high" draggable="false"/>
      <DiamondCursor/>
    </a>
    <section dir={he ? 'rtl' : 'ltr'}>
      <p className="introArtist">{artistName[language]}</p>
      <h1>{title}</h1>
      <p className="introDetails">{he ? 'שמן, פחם ודיו על בד' : 'Oil, charcoal and ink on canvas'} · {date}<br/>
        <bdi dir="ltr">110 × 90</bdi> {he ? 'ס״מ' : 'cm'}</p>
      <p className="introQuestions">{he ? <>
        יד מושטת אל פנים מורמות.<br/>מה רואים מהמרווח הקטן שביניהן?<br/>לאן מוביל השביל?<br/>ואיך נראית התהום שכולנו נופלים אליה?
      </> : <>
        A hand reaches toward an upturned face.<br/>What can you see through the gap between them?<br/>Where does the path lead?<br/>And what does the abyss we all fall into look like?
      </>}</p>
      <a className="enterWorld" href={worldUrl(he,'enter')} onClick={e=>openWorld(e,'enter')}>
        {he ? <>להיכנס לציור <ArrowLeft size={20}/></> : <>Enter the painting <ArrowRight size={20}/></>}
        <DiamondCursor/>
      </a>
      <p className="introNote">{he ? 'פרשנות תלת־ממדית · הנוף הורחב בעזרת בינה מלאכותית' : 'A 3D interpretation · Landscape extended with AI'}</p>
      <a className="inquireOriginal" href={mail}><Mail size={18}/>{he ? 'פנייה לליזה בעניין רכישת הציור המקורי' : 'Ask Liza about buying the original painting'}</a>
    </section>
  </article>
}
