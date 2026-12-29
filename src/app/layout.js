
import MainLayout from "../components/MainLayout"
import {artistName} from "../../utils/artist"

export default function Root({ children }) {
  return <MainLayout>{children}</MainLayout>
}

export const metadata = {
  title: artistName.he + " · " + artistName.en,
  description: artistName.he + " · " + artistName.en,
  openGraph: {
    title: artistName.he + " · " + artistName.en,
    description: artistName.he + " · " + artistName.en,
    url: "https://lizabar.art",
    images: [
      {
        url: "https://lizabar.art/banner.jpg",
        width: 1200,
        height: 630,
        alt: artistName.en,
      },
    ],
    type: "website",
  },
  icons: {
    icon: "/favicon.ico",
  },
};
