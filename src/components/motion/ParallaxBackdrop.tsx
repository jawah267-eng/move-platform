import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { cn } from '@/lib/cn'
import type { ImageAsset } from '@/lib/images'
import { SmartImage } from '@/components/ui/SmartImage'

type ParallaxBackdropProps = {
  asset: ImageAsset
  className?: string
  sizes?: string
}

export function ParallaxBackdrop({ asset, className, sizes = '100vw' }: ParallaxBackdropProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], ['-6%', '6%'])

  return (
    <div ref={containerRef} className={cn('absolute inset-0 overflow-hidden', className)}>
      <motion.div
        style={reduceMotion ? undefined : { y }}
        className="absolute -inset-y-[8%] inset-x-0"
      >
        <SmartImage asset={asset} sizes={sizes} className="h-full w-full object-cover" />
      </motion.div>
    </div>
  )
}
