// Linie przerywane do pisania ręcznego: n stałych linii albo (fill) tyle, ile się zmieści do dołu kartki.
export default function WriteLines({ n = 0, fill = false }) {
  const count = fill ? 30 : n
  return (
    <div className={`write-lines${fill ? ' fill' : ''}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <i key={i} />)}
    </div>
  )
}
