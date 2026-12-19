import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, IBM_Plex_Mono } from "next/font/google";
import { Masthead } from "@/components/Masthead";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import "./globals.css";
import {BackgroundAudio} from "@/components/BackgroundAudio";

const serif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const mono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MindShelf — English Across Subjects",
    template: "%s · MindShelf",
  },
  description:
    "A quiet visual library of English lessons across subjects, with interactive checkpoints and vocabulary review.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e7e0d5" },
    { media: "(prefers-color-scheme: dark)", color: "#141518" },
  ],
};

// Runs before first paint so a manually chosen theme never flashes.
const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${serif.variable} ${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-bg text-ink">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Masthead />
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="border-t hairline mt-16">
          <div className="mx-auto max-w-6xl px-5 py-6 flex flex-wrap gap-x-6 gap-y-2 justify-between">
            <p className="label">MindShelf · English Across Subjects</p>
            <p className="label">Lessons synced from Google Sheet</p>
          </div>
        </footer>
      import { BackgroundAudio } from "@/components/BackgroundAudio";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <BackgroundAudio />
      </body>
    </html>
  );
}
      </body>
    </html>
  );
}
