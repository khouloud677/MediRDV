import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { api, API_URL, tokenStore } from '../../shared/api'
import { useToast } from '../../shared/toast'
import type { AppNotification } from '../../shared/types'

export const useNotificationList = () =>
  useQuery({ queryKey: ['notifications'], queryFn: async () => (await api.get<AppNotification[]>('/notifications')).data })

/**
 * Live notifications over Server-Sent Events (WebFlux notification-service).
 * The native EventSource cannot send an Authorization header, so we use fetch-event-source.
 */
export function useNotificationStream() {
  const qc = useQueryClient()
  const toast = useToast()

  useEffect(() => {
    const ctrl = new AbortController()
    fetchEventSource(`${API_URL}/notifications/stream`, {
      headers: { Authorization: `Bearer ${tokenStore.get()}` },
      signal: ctrl.signal,
      openWhenHidden: true,
      async onopen(res) {
        if (res.status === 401 || res.status === 403) throw new Error('unauthorized') // stop retrying
      },
      onmessage(ev) {
        if (ev.event !== 'notification' || !ev.data) return
        const n = JSON.parse(ev.data) as AppNotification
        toast(n.message, 'info')
        qc.invalidateQueries({ queryKey: ['notifications'] })
        qc.invalidateQueries({ queryKey: ['appointments'] })
        qc.invalidateQueries({ queryKey: ['slots'] })
      },
      onerror(err) {
        if ((err as Error).message === 'unauthorized') throw err
        return 5000 // retry in 5 s
      },
    }).catch(() => {})
    return () => ctrl.abort()
  }, [qc, toast])
}
