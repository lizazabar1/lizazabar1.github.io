'use client'

import "./navigation.css";
import localFont from "next/font/local";
import "../app/globals.css";
import Link from "next/link";
import { usePathname } from 'next/navigation';
import { useContext, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Globe } from "lucide-react";
import { formats } from "../../utils/formats";

import { STRINGS } from "../../utils/STRINGS";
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

const routes = ['home', 'oil', 'mixed', 'books', 'additional', 'about', 'contact'];

function SiteHeader() {
  const {language,setLanguage} = useContext(ImagePreview);
  const pathname = usePathname();
  const he = language === 'he';
  const labels = he ? {oil:'ציורי השמן',about:'על האומנית',contact:'צור קשר'} : {about:'About the artist'};
  return <header className="siteHeader" dir={he?'rtl':'ltr'}>
    <Link href="/" className="signature">{he?'ליזה זברסקי':'Liza Zabarsky'}</Link>
    <nav aria-label={he?'תפריט ראשי':'Main navigation'}>
      {routes.map(key=>{
        const url = key==='home' ? '/' : '/'+key;
        return <Link key={key} href={url} aria-current={pathname===url?'page':undefined}>
          {labels[key] || STRINGS.titles[key][language]}
        </Link>
      })}
    </nav>
    <button type="button" className="locale" onClick={()=>setLanguage(he?'en':'he')}>
      <Globe size={16} strokeWidth={1.5}/>{he?'English':'עברית'}
    </button>
  </header>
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
          <main className={pathname==='/'?'homePage':'innerPage'} dir="ltr">
            {children}
            {previewOpen &&
              <div className="fixed inset-0 h-dvh w-screen z-50 pointer-events-none" dir="ltr">
                <div className="absolute h-screen w-screen -z-5 bg-black/90 pointer-events-auto" dir="ltr" onClick={close}></div>
                <div className="flex-1 flex-col max-h-screen z-10">
                <div className="flex items-center flex-none">
                  <SelectionButton art={artworks[previewIndex]} large/>
                  <button
                    onClick={close}
                    aria-label={language==='he'?'סגירה':'Close'}
                    className=" pointer-events-auto flex-none flex items-center justify-center ml-auto z-20"
                  >
                    <X size={36} color="#DDDDDD" />
                  </button>
                </div>
                <div className="flex grow-1 items-center w-full gap-5 pt-0">

                  <button
                    onClick={prev}
                    className=" pointer-events-auto  absolute -translate-y-1/2 md:translate-y-0 top-1/2 md:static flex-none flex items-center justify-center z-20"
                  >
                    <ChevronLeft size={36} color="#DDDDDD" />
                  </button>

                  <div className="scale-96 md:scale-100 -translate-y-1/2 md:translate-y-0 top-[56%] md:static md:flex-1 md:justify-center md:text-center md:flex-col md:gap-4.5">
                    <img
                      src={artworks[previewIndex].src}
                      alt={artworks[previewIndex].metadata?.title[language] || ""}
                      style={selection.editing ? {maxHeight:'calc(100dvh - 230px)'} : undefined}
                      className="pointer-events-auto grow-0 w-screen max-h-[calc(100dvh-154px)] object-contain left-0 right-0 md:w-auto md:mx-auto md:max-w-[calc(100vw-120px)] shadow-lg shadow-black/70"
                    />
                    {artworks[previewIndex].metadata && <>
                      <h1 className=" left-0 right-0 md:mt-1 mt-5 text-center md:translate-0 bottom-10 md:text-2xl text-neutral-50" style={{ textShadow: "0px 2px 4px rgba(255,255,255,0.5)", "fontSize": "1.2rem", fontWeight: 700 }}>
                        {formats.title(artworks[previewIndex].metadata, language)}
                      </h1>
                      <h1 dir="auto" className=" left-0 right-0  text-center md:translate-0 bottom-30 md:text-2xl text-neutral-50" style={{ textShadow: "0px 2px 4px rgba(255,255,255,0.5)", "fontSize": "1.2rem" }}>
                        {formats.details(classify(artworks[previewIndex],selection.curation).metadata, language)}
                      </h1>
                    </>
                    }
                  </div>
                  <button
                    onClick={next}
                    className=" pointer-events-auto absolute -translate-y-1/2 md:translate-y-0 top-1/2 md:static right-0 flex-none flex items-center justify-center z-20"
                  >
                    <ChevronRight size={36} color="#DDDDDD" />
                  </button>
</div>
                </div>
              </div>
            }
          </main>
        </body>
      </html>
    </ImagePreview.Provider>
  );
}

