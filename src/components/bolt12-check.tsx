export function Bolt12SuccessCheck() {
  const stars = [
    { sx: "-28px", sy: "-24px", color: "#D9A441", size: 12, delay: "0.14s" },
    { sx: "30px", sy: "-22px", color: "#8DC09D", size: 11, delay: "0.22s" },
    { sx: "-30px", sy: "20px", color: "#8DC09D", size: 10, delay: "0.28s" },
    { sx: "28px", sy: "22px", color: "#D9A441", size: 13, delay: "0.18s" },
    { sx: "0px", sy: "-34px", color: "#F4DBA2", size: 9, delay: "0.26s" },
    { sx: "34px", sy: "2px", color: "#F4DBA2", size: 9, delay: "0.32s" },
  ] as const;

  return (
    <div className="bolt12-success-badge" aria-hidden="true">
      <span className="bolt12-success-ring" />
      <span className="bolt12-success-ring bolt12-success-ring-gold" />
      {stars.map((s, idx) => (
        <svg
          key={idx}
          width={s.size}
          height={s.size}
          viewBox="0 0 16 16"
          fill={s.color}
          className="bolt12-star"
          style={{
            ["--sx" as string]: s.sx,
            ["--sy" as string]: s.sy,
            animationDelay: s.delay,
          }}
        >
          <path d="M8 0.5L9.8 6.2L15.5 8L9.8 9.8L8 15.5L6.2 9.8L0.5 8L6.2 6.2Z" />
        </svg>
      ))}
      <div className="bolt12-success-circle">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path
            d="M6.8 14.8L11.6 19.6L21.4 9.2"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="bolt12-success-check"
          />
        </svg>
      </div>
    </div>
  );
}

export function Bolt12MiniCheck() {
  return (
    <span aria-hidden="true" className="bolt12-mini-check">
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
        <path
          d="M3.2 8.4L6.4 11.6L12.8 4.8"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="bolt12-mini-check-path"
        />
      </svg>
    </span>
  );
}
