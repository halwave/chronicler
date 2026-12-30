import type { JSX } from 'react'
import { Avatar } from '@mantine/core'

interface PersonAvatarProps {
  name: string
  size: 'small' | 'large'
  url: string | undefined
}

export function PersonAvatar({ name, size, url }: PersonAvatarProps): JSX.Element {
  const avatarSize = size === 'small' ? 48 : 112

  return (
    <Avatar
      alt=""
      aria-hidden="true"
      name={name}
      radius="xl"
      size={avatarSize}
      src={url}
    />
  )
}
