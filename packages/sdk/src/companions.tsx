export function Body({ p, accent, color }: { p: string; accent: string; color: string }) {
  return p === 'mochi' ? (
    <>
      <path
        d="M14 48L17 14Q20 9 38 25Q50 22 62 25Q80 9 83 14L86 48Q94 82 50 82T14 48"
        fill={color}
        stroke="#b97660"
        stroke-width="2"
      />
      <path fill={accent} d="M22 23L32 30L21 37M78 23L68 30L79 37" />
      <ellipse cx="26" cy="59" rx="6" ry="3" fill={accent} />
      <ellipse cx="74" cy="59" rx="6" ry="3" fill={accent} />
    </>
  ) : p === 'boo' ? (
    <>
      <path
        d="M16 79V49C16 1 84 1 84 49V79Q81 89 73 81T57 81T41 81T25 81Q20 86 16 79"
        fill={color}
        stroke="#aaa1e8"
        stroke-width="2"
      />
      <circle cx="27" cy="60" r="4" fill={accent} />
      <circle cx="73" cy="60" r="4" fill={accent} />
    </>
  ) : (
    <>
      <circle cx="50" cy="50" r="35" fill={color} />
      <ellipse
        cx="50"
        cy="50"
        rx="47"
        ry="21"
        fill="none"
        stroke={accent}
        stroke-width="3"
        transform="rotate(-25 50 50)"
      />
    </>
  )
}
