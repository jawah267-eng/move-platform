import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { cn } from '@/lib/cn'
import type { ImageAsset } from '@/lib/images'
import { EASE } from '@/lib/motion'
import { SmartImage } from '@/components/ui/SmartImage'

type ImageRevealProps = {
  asset: ImageAsset
  className?: string
  imgClassName?: string
  sizes?: string
  priority?: boolean
  parallax?: boolean
}

export function ImageReveal({
  asset,
  className,
  imgClassName,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  priority = false,
  parallax = true,
}: ImageRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], ['-3.5%', '3.5%'])

  return (
    <div ref={containerRef} className={cn('relative overflow-hidden bg-stone/50', className)}>
      <motion.div
        initial={reduceMotion ? { clipPath: 'inset(0 0 0% 0)' } : { clipPath: 'inset(0 0 100% 0)' }}
        whileInView={{ clipPath: 'inset(0 0 0% 0)' }}
        viewport={{ once: true, margin: '-8% 0px' }}
        transition={{ duration: 1.15, ease: EASE }}
        className="absolute inset-0"
      >
        <motion.div
          style={reduceMotion || !parallax ? undefined : { y }}
          className="absolute -inset-y-[4%] inset-x-0"
        >
          <SmartImage
            asset={asset}
            sizes={sizes}
            priority={priority}
            className={cn('h-full w-full object-cover', imgClassName)}
          />
        </motion.div>
      </motion.div>
    </div>
  )
}
