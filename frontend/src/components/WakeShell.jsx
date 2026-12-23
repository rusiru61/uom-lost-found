/** The full-screen frame shared by the server check and the wake page, so moving between them doesn't flash. */
function WakeShell({ children }) {
  return (
    <div className="min-h-screen bg-backdrop p-3 md:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-3xl flex-col items-center justify-center rounded-[2rem] bg-cream px-6 py-16 text-center md:min-h-[calc(100vh-4rem)] md:rounded-[2.5rem]">
        <p className="mb-8 text-sm font-extrabold tracking-tight">UoM Lost&amp;Found</p>
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}

export default WakeShell;