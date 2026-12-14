export default function ProjectDetails({ project }) {
  return (
    <aside className="analysis-details" aria-live="polite">
      <p className="analysis-short">{project.short}</p>
      <h3>{project.title}</h3>
      <p className="analysis-desc">{project.text}</p>
      <ul className="tags">
        {project.tech.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </aside>
  );
}
