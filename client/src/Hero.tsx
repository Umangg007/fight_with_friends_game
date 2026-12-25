export default function Hero({ side }: { side: 0 | 1 }) {
  return <span aria-hidden="true" className={`rival-face rival-face-${side}`} />;
}
