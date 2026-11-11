import Link from "next/link";

// Placeholder while the new landing page is built.
export default function Home() {
  return (
    <main style={{ padding: 48 }}>
      <h1>Exit Interview</h1>
      <p>Know why every line of code exists.</p>
      <Link href="/app">Open the app</Link>
    </main>
  );
}
