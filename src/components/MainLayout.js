'use client'
import {ViewerPainting} from './Painting'

import "./navigation.css";
import {usePaintingSwipe} from './usePaintingSwipe'
import {usePaintingVersion} from './usePaintingVersion'
import "./viewer.css";
import FullscreenArtwork from "./FullscreenArtwork";
import localFont from "next/font/local";
import "../app/globals.css";
import Link from "next/link";
import { usePathname } from 'next/navigation';
import { useContext, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Globe, Maximize, Menu } from "lucide-react";
import { formats } from "../../utils/formats";

import { STRINGS } from "../../utils/STRINGS";
import {artistName} from '../../utils/artist'
import { ImagePreview } from "../../utils/ImagePreview";
import { useSelection, SelectionButton } from "./selection";
import { classify } from "../../utils/curation.mjs";


const playfair = localFont({
  src: "../fonts/playfairdisplay.woff2",
  variable: "--font-heading",
  weight: "400 700",
});

const lora = localFont({
  src: "../fonts/lora.woff2",
  variable: "--font-body",
  weight: "400 500",
});

const notoSerifHebrew = localFont({
  src: "../fonts/notoserifhebrew.woff2",
  variable: "--font-hebrew",
  weight: "400 700",
});

const routes = ['home', 'enter', 'oil', 'mixed', 'books', 'additional', 'about', 'contact'];

function SiteHeader() {
  const {language,setLanguage} = useContext(ImagePreview);
  const pathname = usePathname();
  const he = language === 'he';
  const [expanded, setExpanded] = useState(false)
  const header = useRef(null)
  const menu = useRef(null)
  useEffect(() => setExpanded(false), [pathname])
  useEffect(() => {
    if (!expanded) return
    function dismiss(e) {
      if (!header.current?.contains(e.target)) setExpanded(false)
    }
    function escape(e) {
      if (e.key === 'Escape') {
        setExpanded(false)
        menu.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [expanded])
  const labels = he ? {oil:'ציורי השמן',about:'על האומנית',contact:'צור קשר'} : {about:'About the artist'};
  return <header ref={header} className="siteHeader" dir={he?'rtl':'ltr'}>
    <button ref={menu} type="button" className="menuButton" aria-expanded={expanded}
      aria-controls="mainLinks" aria-label={he?'תפריט':'Menu'} onClick={()=>setExpanded(v=>!v)}>
      {expanded ? <X size={23}/> : <Menu size={23}/>}
    </button>
    <Link href="/" onClick={()=>setExpanded(false)} className="signature">{artistName[language]}</Link>
    <nav id="mainLinks" onClick={()=>setExpanded(false)} aria-label={he?'תפריט ראשי':'Main navigation'}>
      {routes.map(key=>{
        const url = key==='home' ? '/' : '/'+key;
        return <Link key={key} href={url} aria-current={pathname===url?'page':undefined}>
          {labels[key] || STRINGS.titles[key][language]}
        </Link>
      })}
      <a className="managementLink" href="https://liza-art-journal-d71a.web.app/" rel="noreferrer noopener"
        title={he?'כניסה ליומן הפרטי באמצעות Google':'Sign in to the private journal with Google'}>
        {he?'ניהול אתר':'Site management'}
      </a>
    </nav>
    <button type="button" className="locale" onClick={()=>{setExpanded(false);setLanguage(he?'en':'he')}}>
      <Globe size={16} strokeWidth={1.5}/>{he?'English':'עברית'}
    </button>
  </header>
}

function ArtworkViewer({art, multiple, prev, next, close}) {
  const {language, selection} = useContext(ImagePreview)
  const he = language === 'he'
  const panel = useRef(null)
  const [fullscreen, setFullscreen] = useState(false)
  const version = usePaintingVersion(art.src, he)
  const swipe = usePaintingSwipe(fullscreen ? null : art.src, multiple ? prev : null, multiple ? next : null, null, 'viewer', version.toggle)
  const [imageOnly, setImageOnly] = useState(false)
  const metadata = art.metadata && classify(art, selection.curation).metadata
  const title = formats.title(metadata, language)
  const details = formats.details(metadata, language, false)
  const ownership = formats.ownership(metadata, language)
  const toggleLabel = imageOnly
    ? (he ? 'הצגת פרטים' : 'Show details')
    : (he ? 'הצגת הציור בלבד' : 'View image only')

  useEffect(() => {
    if (fullscreen) return
    const dialog = panel.current
    dialog.showModal()
    return () => dialog.close()
  }, [fullscreen])

  function navigate(event) {
    if (!multiple || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      if (event.key === 'ArrowLeft') prev()
      else next()
    }
  }

  if (fullscreen) return <FullscreenArtwork onExit={() => setFullscreen(false)}
    version={version} title={title} he={he} left={multiple ? prev : null} right={multiple ? next : null}/>

  return (
  <dialog ref={panel} className="artViewer" dir="ltr"
    aria-label={title || (he ? 'תצוגה מוגדלת' : 'Image preview')}
    onCancel={close} onKeyDown={navigate}>
    {!imageOnly && <div className="viewerToolbar">
      <button type="button" className="viewerFull" onClick={() => setFullscreen(true)}>
        <Maximize size={17}/>{he ? 'מסך מלא' : 'Full screen'}
      </button>
      <button type="button" className="viewerClose" onClick={close}
        aria-label={he ? 'סגירה' : 'Close'}><X size={24}/></button>
    </div>}
    <div className="viewerStage">
      <button type="button" className="viewerImage" {...swipe}
        aria-label={version.label || toggleLabel}
        onClick={() => setImageOnly(value => !value)}>
        <ViewerPainting key={art.src} version={version} title={title}/>
      </button>
      {!imageOnly && multiple && <>
        <button type="button" className="viewerControl viewerPrev" onClick={prev}
          aria-label={he ? 'הקודם' : 'Previous'}><ChevronLeft size={32}/></button>
        <button type="button" className="viewerControl viewerNext" onClick={next}
          aria-label={he ? 'הבא' : 'Next'}><ChevronRight size={32}/></button>
      </>}
    </div>
    {!imageOnly && <>
      {(title || details || ownership) && <div className="viewerCaption" dir={he ? 'rtl' : 'ltr'} aria-live="polite">
        {title && <strong>{title}</strong>}
        {(version.stage || details) && <span className="stageDetails">
          <span style={{visibility: version.active ? 'hidden' : 'visible'}}>{details}</span>
          {version.stage && <span>{version.stage}</span>}
        </span>}
        {ownership && <span className="collectionMark">{ownership}</span>}
      </div>}
      <SelectionButton art={art} large/>
    </>}
  </dialog>
  )
}

export default function RootLayout({ children }) {
  const selection = useSelection()
  const [artworks, setArtworks] = useState([])
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewIndex, setPreviewIndex] = useState(0)
  const pathname = usePathname();

  const [language, setLanguage] = useState("en");

  useEffect(() => {
    const stored = localStorage.getItem("userLocale");
    if (stored === 'he' || stored === 'en') setLanguage(stored);
    else if (location.hostname === '127.0.0.1' || navigator.language.startsWith('he')) setLanguage('he');
  }, []);

  useEffect(() => {
    localStorage.setItem("userLocale", language);
  }, [language]);


  const prev = () => {
    setPreviewIndex(previewIndex == 0 ? artworks.length - 1 : previewIndex - 1)
  }

  const next = () => {
    setPreviewIndex((previewIndex + 1) % (artworks.length))
  }

  const close = () => {
    setPreviewOpen(false)
  }

  useEffect(() => { setPreviewOpen(false) }, [pathname])

  return (
    <ImagePreview.Provider value={{
      open: (index, artworks) => {
        setPreviewOpen(true)
        setArtworks(artworks)
        setPreviewIndex(index)
      },
      isOpen: previewOpen,
      selection,
      language: language,
      setLanguage: setLanguage
    }}>
      <html lang={language}>
        <body
          className={`${playfair.variable} ${lora.variable} ${notoSerifHebrew.variable} antialiased max-h-full bg-neutral-50 text-neutral-900`}
        >
          <SiteHeader/>
          <main className={pathname==='/'?'homePage':pathname==='/enter'?'paintingPage':'innerPage'} dir="ltr">
            {children}
            {previewOpen && <ArtworkViewer art={artworks[previewIndex]}
              multiple={artworks.length > 1} prev={prev} next={next} close={close}/>}
          </main>
        </body>
      </html>
    </ImagePreview.Provider>
  );
}

