import { useEffect, useRef } from 'react'

const SYNC_DELAY_MS = 250

export function useLinkSync(search: string) {
  const initialSearch = useRef(search)

  useEffect(() => {
    if (search === initialSearch.current && window.location.search === '') return
    const timeout = window.setTimeout(
      () => window.history.replaceState(null, '', `${search}${window.location.hash}`),
      SYNC_DELAY_MS,
    )
    return () => window.clearTimeout(timeout)
  }, [search])
}
