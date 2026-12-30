import '@fontsource-variable/geist'
import './globals.css'

export const metadata = {
  title: 'StrataIQ — IFC Viewer',
  description: 'Open and explore an IFC model locally in your browser.',
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
