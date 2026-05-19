export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-300 mb-2">404</h1>
        <p className="text-gray-500">Pagina niet gevonden</p>
        <a href="/" className="text-primary text-sm mt-4 inline-block underline">Terug naar home</a>
      </div>
    </div>
  );
}
