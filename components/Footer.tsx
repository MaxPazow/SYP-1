export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="sticky bottom-0 z-30 border-t bg-background/80 backdrop-blur">
      <div className="container flex h-14 items-center justify-between text-xs sm:text-sm text-muted-foreground">
        <p>&copy; {year} Shield Your Peace</p>
        <p>Guard your calm, one breath at a time.</p>
      </div>
    </footer>
  );
}
