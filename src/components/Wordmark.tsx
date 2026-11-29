function FlowerO() {
  return (
    <svg className="wordmark-o" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <g fill="currentColor">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="20" cy="10.5" rx="7" ry="9" transform={`rotate(${a} 20 20)`} />
        ))}
      </g>
      <circle cx="20" cy="20" r="5.6" fill="var(--brown)" />
      <circle cx="20" cy="20" r="2.2" fill="var(--bg)" opacity="0.6" />
    </svg>
  );
}

export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <span className={`wordmark wordmark-${size}`} role="img" aria-label="Rootinerary">
      <span aria-hidden="true">R</span>
      <FlowerO />
      <FlowerO />
      <span aria-hidden="true">tinerary</span>
    </span>
  );
}
