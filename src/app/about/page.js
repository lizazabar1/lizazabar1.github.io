'use client'

import { useContext, useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import Link from 'next/link'
import { ImagePreview } from '../../../utils/ImagePreview'
import {artistName} from '../../../utils/artist'
import './about.css'

const portraits = [
  {id:'531'},
  {id:'603', position:'50% 80%'},
  {id:'808', position:'55% 50%', scale:1.11},
  {id:'056', position:'50% 26%'},
  {id:'337', position:'50% 0%', scale:1.48, origin:'31% 19%'},
  {id:'608'},
  {id:'original', src:'/liza-zabarsky.png', filter:'contrast(115%)'}
]

function nextPortrait(images, current, manual = false) {
  for (let step = 1; step < images.length; step++) {
    const next = (current + step) % images.length
    const image = images[next]
    if (!image.complete && !manual) return
    if (image.complete && !image.naturalWidth) continue
    return {current:next, previous:current}
  }
}

function ArtistPortraits({ he, name }) {
  const frame = useRef(null)
  const [{current, previous}, setSlide] = useState({current:0, previous:null})
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const images = frame.current.querySelectorAll('img')
    let timer
    function schedule() {
      clearInterval(timer)
      if (document.hidden) return
      timer = setInterval(() => {
        const next = nextPortrait(images, current)
        if (next) setSlide(next)
      }, 4000)
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [current, paused])

  function advance() {
    setPaused(true)
    const next = nextPortrait(frame.current.querySelectorAll('img'), current, true)
    if (next) setSlide(next)
  }
  const nextLabel = paused
    ? (he ? 'לתמונה הבאה' : 'Next portrait')
    : (he ? 'לתמונה הבאה ועצירת הסבב' : 'Next portrait and pause slideshow')
  const action = paused
    ? (he ? 'המשך הצגת הדיוקנאות' : 'Resume portraits')
    : (he ? 'השהיית הדיוקנאות' : 'Pause portraits')
  return <div className="artistPortrait" ref={frame}>
    {portraits.map(({id, src, position, scale, origin, filter}, i) =>
      <img key={id} src={src || '/portraits/' + id + '.webp'}
        fetchPriority={i === 0 ? 'high' : 'low'}
        alt={i === current ? (he ? 'דיוקן של ' : 'Portrait of ') + name : ''}
        className={i === current ? 'current' : i === previous ? 'previous' : ''}
        style={{objectPosition:position, scale, transformOrigin:origin, filter}} />
    )}
    <button className="portraitNext" type="button" aria-label={nextLabel} title={nextLabel} onClick={advance}/>
    <button className="portraitToggle" data-paused={paused} type="button" aria-label={action} title={action} onClick={()=>setPaused(!paused)}>
      {paused ? <Play size={16}/> : <Pause size={16}/>}
    </button>
  </div>
}

function Biography({ he }) {
  return he ? <>
    <p className="artistLead">
      ב<Link href="/#work-1">״רחל ולאה״</Link> שתי נשים מביטות זו בזו. יד אחת נחה על לחי, אחרת על כתף. ב<Link href="/#work-3">״שערים״</Link> קהל שלם מקיף כתם של אור. הכמיהה לקרבה נוכחת בציורים של {artistName.he} גם במחווה הקטנה שבין שתיים וגם בתנועה של המון.
    </p>
    <p>
      ליטבק זברסקי היא ציירת, סופרת ומורה לאמנות. היא נולדה בקייב ב־1980 ועלתה לישראל עם משפחתה ב־1990. היא בוגרת המחלקה לתקשורת חזותית במנשר לאמנות בתל אביב.
    </p>
    <p>
      ליטבק זברסקי מציירת מתוך הדמיון. בציוריה נפגשים אנשים ובעלי חיים בנופים שנעים בין המוכר לזר. בעבודותיה על נייר היא משלבת דיו וצבעי מים. על בד היא בונה רשת של קווי דיו ומניחה עליה שכבות של צבעי שמן. בשנים האחרונות הצטרף גם הפחם.
    </p>
    <p>
      על הציורים לנובלה הגרפית <Link href="/books">״להעיר את שומר המגדלור״</Link> (2015) זכתה בפרס יורי שטרן לאמנות פלסטית לשנת 2016. ב־2019 ראה אור ספר הילדים שלה ״הכוכב של מורו״.
    </p>
    <p>
      בין תערוכות היחיד שלה ״פתוח סגור פתוח״ בגלריה טובה אוסמן בתל אביב (2016), ״צבעי המילים״ בברלין (2018) ו<a href="https://artistshouse.org.il/exhibition/הדרך-לאן/">״הדרך לאן?״</a> בבית האמנים בתל אביב (2025), באוצרות אינה ארואטי.
    </p>
  </> : <>
    <p className="artistLead">
      In <Link href="/#work-1">Rachel and Leah</Link>, two women look at each other. One hand rests on a cheek, another on a shoulder. In <Link href="/#work-3">Gates</Link>, a crowd gathers around a patch of light. A longing for closeness runs through {artistName.en}’s paintings, from a small gesture between two people to the movement of a crowd.
    </p>
    <p>
      Litvak Zabarsky is a painter, writer and art teacher. Born in Kyiv in 1980, she moved to Israel with her family in 1990. She graduated in visual communication from the Minshar School of Art in Tel Aviv.
    </p>
    <p>
      Litvak Zabarsky paints from imagination. People and animals meet in landscapes that hover between the familiar and the strange. On paper, she combines ink and watercolour. On canvas, she lays oil paint over a web of ink lines. In recent years, she has begun working with charcoal as well.
    </p>
    <p>
      Her paintings for the graphic novella <Link href="/books">Awaken the Lighthouse Guardian</Link> (2015) earned her the 2016 Yuri Stern Prize for Visual Arts. Her children’s book <em>Morrow’s Star</em> appeared in 2019.
    </p>
    <p>
      Her solo exhibitions include <em>Open Closed Open</em> at Tova Osman Gallery in Tel Aviv (2016), <em>The Colours of Words</em> in Berlin (2018) and <a href="https://artistshouse.org.il/exhibition/הדרך-לאן/">Where Does the Road Lead?</a> at the Artists’ House in Tel Aviv (2025), curated by Ina Aroeti.
    </p>
  </>
}

function ArtistStatement({ he }) {
  return he ? <>
    <p>עבודתי מתחילה בדיו ובציפורן. אני מקווקוות עד שנוצרת רשת צפופה של קווים על הבד.</p>
    <p>התהליך לוקח לעיתים שבועות, עד שאני מרגישה שהשלד נבנה. אחר כך אני עוברת לצבעי שמן. לעיתים השמן מדולל ושקוף, כך שאפשר לראות דרכו את הקווקווים, ולעיתים הוא מכסה אותם לגמרי. גם בעבודות שבהן לא רואים את שכבת הדיו, היא קיימת שם מתחת לעור הצבע.</p>
    <p>צבעי השמן הם העור והגידים שנקרמים על גבי סבך הקווקווים. ואז אני ״חופרת״ בתוך הצבע, מעבה אותו ומנסה לדייק בצבעוניות שלו. ככל שהצבע מגיע לחומריות עשירה יותר, כך אני מרגישה שהנשמה נכנסת לגוף הציור.</p>
    <p>מעניינים אותי מצבי מציאות מינוריים, שוליים ולעיתים גם אבסורדיים, ואני מנסה להאיר אותם ולצקת לתוכם משמעות, לעורר תקווה והתרוממות רוח. עבודותיי משקפות את המצב הפרטי והכלל־אנושי בעולם של זרות, ניכור ובדידות ומנסות ליצור קרבה, אהבה ונרטיב בעולם חסר פשר, וסדר בעולם של כאוס.</p>
    <p className="artistClosing">כשזה מצליח, העולם הופך לבית.</p>
  </> : <>
    <p>My work begins with pen and ink. I cross-hatch until a dense web of lines forms on the canvas.</p>
    <p>It can take weeks before I feel that the skeleton is in place. Then I turn to oils. Sometimes I thin the paint so that the cross-hatching shows through. At other times the paint covers it completely. Even in works where the ink layer cannot be seen, it still lives beneath the skin of the paint.</p>
    <p>The oils are the flesh and sinews that form over the tangle of lines. Then I “dig” into the paint, thickening it, trying to get the colour just right. The richer the texture of the paint becomes, the more I feel the soul entering the body of the painting.</p>
    <p>I’m drawn to small moments at the edges of everyday life, some of them absurd. I try to bring them to light, to give them meaning and to stir a sense of hope and elation. My paintings reflect both my own experience and our shared human condition in a world of estrangement, alienation and loneliness. In them I try to create closeness, love and a story in a world that makes little sense, and order in a world of chaos.</p>
    <p className="artistClosing">When it works, the world becomes a home.</p>
  </>
}

export default function About() {
  const { language } = useContext(ImagePreview)
  const he = language === 'he'
  const name = artistName[language]
  return <article className="artistPage" dir={he ? 'rtl' : 'ltr'}>
    <div className="artistIntro">
      <div className="artistName">
        <span>{he ? 'על האומנית' : 'About the artist'}</span>
        <h1>{name}</h1>
      </div>
      <ArtistPortraits he={he} name={name}/>
      <div className="artistBio"><Biography he={he}/></div>
    </div>
    <section className="artistStatement">
      <h2>{he ? 'במילים שלי' : 'In my own words'}</h2>
      <div><ArtistStatement he={he}/></div>
    </section>
    <nav className="artistLinks" aria-label={he ? 'המשך באתר' : 'Explore'}>
      <Link href="/oil">{he ? 'לציורי השמן ←' : 'Oil paintings →'}</Link>
      <Link href="/mixed">{he ? 'לטכניקה מעורבת ←' : 'Mixed technique →'}</Link>
      <Link href="/contact">{he ? 'צור קשר ←' : 'Contact →'}</Link>
    </nav>
  </article>
}
