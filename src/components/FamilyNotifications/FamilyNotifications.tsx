import { useEffect, useRef, type JSX } from 'react'
import { List, Stack, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import type { FamilyNotice } from '../../types/familyNotice.ts'

interface FamilyNotificationsProps {
  notice: FamilyNotice | undefined
}

export function FamilyNotifications({
  notice,
}: FamilyNotificationsProps): JSX.Element | null {
  const displayedNoticeId = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!notice || displayedNoticeId.current === notice.id) return

    if (displayedNoticeId.current !== undefined) {
      notifications.hide(`family-notice-${displayedNoticeId.current}`)
    }
    displayedNoticeId.current = notice.id

    notifications.show({
      id: `family-notice-${notice.id}`,
      autoClose:
        notice.kind === 'loading'
          ? false
          : notice.kind === 'success'
            ? 4500
            : 8000,
      color: {
        error: 'red',
        loading: 'blue',
        success: 'teal',
        warning: 'yellow',
      }[notice.kind],
      loading: notice.kind === 'loading',
      title:
        notice.kind === 'error'
          ? 'Could not load family data'
          : notice.kind === 'loading'
            ? 'Loading family data'
            : undefined,
      message: (
        <Stack gap={4}>
          <Text size="sm">{notice.message}</Text>
          {notice.issues.length > 0 && (
            <List mt="xs" size="sm">
              {notice.issues.map((issue, index) => (
                <List.Item key={`${issue.path}-${index}`}>
                  {issue.path}: {issue.message}
                </List.Item>
              ))}
            </List>
          )}
        </Stack>
      ),
    })
  }, [notice])

  return null
}
