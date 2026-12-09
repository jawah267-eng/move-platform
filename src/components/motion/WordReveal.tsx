import type { ElementType } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { EASE } from '@/lib/motion'

type WordRevealProps = {
  text: string
  className?: string
  delay?: number
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
}

export function WordReveal({ text, className, delay = 0, as = 'h2' }: WordRevealProps) {
  const reduceMotion = useReducedMotion()
  const Tag = as as ElementType
  const words = text.split(' ')

  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <span
            key={`${word}-${index}`}
            className="inline-block overflow-hidden pb-[0.12em] align-bottom -mb-[0.12em] rtl:pb-[0.26em] rtl:-mb-[0.26em]"
          >
            <motion.span
              className="inline-block"
              initial={reduceMotion ? { y: '0%' } : { y: '112%' }}
              whileInView={{ y: '0%' }}
              viewport={{ once: true, margin: '-12% 0px' }}
              transition={{
                duration: 0.9,
                delay: delay + index * 0.035,
                ease: EASE,
              }}
            >
              {word}
              {index < words.length - 1 ? '\u00A0' : ''}
            </motion.span>
          </span>
        ))}
      </span>
    </Tag>
  )
}
