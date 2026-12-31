import { useEffect, useRef, type JSX } from 'react'
import { List, Stack, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import type { FamilyNotice } from '../../services/family/familyNotice.ts'

const noticePresentation = {
  error: { autoClose: 8000, color: 'red', title: 'Could not load family data' },
  loading: { autoClose: false, color: 'blue', loading: true, title: 'Loading family data' },
  success: { autoClose: 4500, color: 'teal' },
  warning: { autoClose: 8000, color: 'yellow' },
} as const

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
      ...noticePresentation[notice.kind],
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
