import type { JSX, ReactNode } from 'react'
import { Text } from '@mantine/core'

interface PersonDetailSectionProps {
  title: string
  children: ReactNode
}

export function PersonDetailSection({
  title,
  children,
}: PersonDetailSectionProps): JSX.Element {
  return (
    <section aria-label={title}>
      <Text fw={600} mb="xs">
        {title}
      </Text>
      {children}
    </section>
  )
}
