export default function Loading() {
  return (
    <div className="wrap loading-route" role="status">
      <span className="sr">Loading RetinaScope…</span>
      <div className="sk nav-placeholder" />
      <div className="hero">
        <div className="sk-lines">
          <i className="sk" />
          <i className="sk" />
          <i className="sk" />
        </div>
        <div className="sk eye-placeholder" />
      </div>
    </div>
  );
}
