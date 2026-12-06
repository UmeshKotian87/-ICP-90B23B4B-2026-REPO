export default function SetupGuide() {
  return (
    <main className="auth">
      <div className="card setup">
        <h1>One quick setup step</h1>
        <p>This dashboard needs a free OpenWeatherMap API key.</p>
        <ol>
          <li>Create a free account at <a href="https://openweathermap.org/api" target="_blank" rel="noopener noreferrer">openweathermap.org</a>.</li>
          <li>Open <strong>My API keys</strong> and copy your key.</li>
          <li>In the project folder, copy <code>.env.example</code> to <code>.env</code> and paste the key after <code>VITE_OWM_API_KEY=</code>.</li>
          <li>Stop the dev server (<code>Ctrl+C</code>) and run <code>npm run dev</code> again.</li>
        </ol>
        <p className="muted">New keys can take up to a couple of hours to activate.</p>
      </div>
    </main>
  );
}
