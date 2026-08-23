export default function NotFound() {
  return (
    <main className="wrap notfound">
      <div className="inner">
        <div className="eyebrow eyebrow-row">404 · not found</div>
        <h1 className="display">this page rolled in something and ran off.</h1>
        <p>We’ll clean it up later. Everything worth buying is back in the shop.</p>
        <div className="cta-row">
          <a className="btn btn-primary btn-lg" href="/shop">
            the shop
          </a>
          <a className="btn btn-secondary btn-lg" href="/">
            back home
          </a>
        </div>
      </div>
    </main>
  );
}
