import type { SVGProps } from 'react'

/**
 * Geometric Cerufox mascot emblem for Ceruden (exported as CerudenMark, CerufoxMark, and PerientMark).
 * Uses currentColor so it adapts automatically across Daylight, Hazel, and Split Atelier themes.
 */
export function PerientMark(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M4.6 2.8L9.4 6.5H14.6L19.4 2.8L20.3 10.1L21.7 13.6L16.2 16.5L12 21.4L7.8 16.5L2.3 13.6L3.7 10.1L4.6 2.8Z"
        fill="currentColor"
      />
      <path
        d="M6.2 5.9L5.8 9.2L8.0 7.6L6.2 5.9ZM17.8 5.9L16.0 7.6L18.2 9.2L17.8 5.9ZM6.8 11.4C7.9 10.8 9.2 11.1 10.0 12.1C8.8 12.3 7.6 12.1 6.8 11.4ZM17.2 11.4C16.1 10.8 14.8 11.1 14.0 12.1C15.2 12.3 16.4 12.1 17.2 11.4ZM4.5 13.6L8.7 15.8L12 19.3L15.3 15.8L19.5 13.6L14.5 14.9L13.1 17.4L12 16.2L10.9 17.4L9.5 14.9L4.5 13.6Z"
        fill="var(--perient-mark-cutout, var(--background))"
      />
    </svg>
  )
}

export const CerufoxMark = PerientMark
export const CerudenMark = PerientMark
