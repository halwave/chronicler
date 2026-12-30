import { useState, type JSX } from 'react'
import { Avatar } from '@mantine/core'

interface PersonAvatarProps {
  name: string
  size: 'small' | 'large'
  url: string | undefined
}

function getInitials(name: string): string {
  const nameParts = name.trim().split(/\s+/)
  const firstInitial = nameParts[0]?.[0] ?? ''
  const lastInitial =
    nameParts.length > 1 ? nameParts[nameParts.length - 1]?.[0] ?? '' : ''
  return `${firstInitial}${lastInitial}`.toUpperCase()
}

export function PersonAvatar({ name, size, url }: PersonAvatarProps): JSX.Element {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | undefined>()
  const showImage = url !== undefined && url !== failedAvatarUrl
  const avatarSize = size === 'small' ? 48 : 112

  return (
    <Avatar
      alt=""
      aria-hidden="true"
      radius="xl"
      size={avatarSize}
      src={showImage ? url : undefined}
      onError={() => setFailedAvatarUrl(url)}
    >
      {getInitials(name)}
    </Avatar>
  )
}
