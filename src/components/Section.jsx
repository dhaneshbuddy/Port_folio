import useReveal from "../hooks/useReveal";

export default function Section({ id, title, children }) {
  const ref = useReveal(0.08);
  return (
    <section id={id} ref={ref} className="section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
