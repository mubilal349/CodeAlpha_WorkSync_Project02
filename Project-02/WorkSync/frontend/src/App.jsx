function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10 text-foreground">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">
            W
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">WorkSync</h1>
            <p className="text-xs text-muted-foreground">
              Better teamwork, together.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-primary">
            YOUR WORKSPACE STARTS HERE
          </p>

          <h2 className="text-3xl font-bold tracking-tight">
            Bring your team&apos;s work together.
          </h2>

          <p className="text-sm leading-6 text-muted-foreground">
            Plan projects, organize tasks, collaborate with your team, and keep
            everything moving forward.
          </p>
        </div>

        <div className="mt-8 rounded-xl border border-border bg-muted p-4">
          <p className="text-sm font-medium">Your foundation is ready.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            We&apos;ll build your WorkSync workspace step by step.
          </p>
        </div>
      </section>
    </main>
  );
}

export default App;
