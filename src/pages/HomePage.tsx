import { Agreement } from '@/components/sections/Agreement'
import { ClosingCta } from '@/components/sections/ClosingCta'
import { Experience } from '@/components/sections/Experience'
import { Hero } from '@/components/sections/Hero'
import { Manifesto } from '@/components/sections/Manifesto'
import { Process } from '@/components/sections/Process'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function HomePage() {
  useDocumentTitle()

  return (
    <>
      <Hero />
      <Manifesto />
      <Process />
      <Experience />
      <Agreement />
      <ClosingCta />
    </>
  )
}
