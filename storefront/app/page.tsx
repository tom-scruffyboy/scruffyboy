import Link from 'next/link';

export default function Home() {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '48px 24px' }}>
      <p style={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: 11, color: 'var(--orange-deep)' }}>
        headless commerce · phase 1
      </p>
      <h1 className="display" style={{ fontSize: 40, margin: '10px 0 20px' }}>
        the house of scruffyboy
      </h1>
      <p>Storefront plumbing preview. One product is wired end-to-end:</p>
      <p style={{ marginTop: 20 }}>
        <Link className="btn btn-primary" href="/the-ornament">
          the christmas ornament →
        </Link>
      </p>
    </main>
  );
}
