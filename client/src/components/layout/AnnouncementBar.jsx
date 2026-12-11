const MESSAGES = ['Free shipping on orders $100+', 'Complimentary gift wrap', '30-day returns'];

// Burgundy strip above the header. Phones show the first message only.
export default function AnnouncementBar() {
  return (
    <div data-surface="dark" className="bg-burgundy text-white">
      <ul className="mx-auto flex h-[var(--bar-h)] max-w-[1440px] items-center justify-center gap-6 px-4 text-[11px] font-semibold uppercase tracking-[0.14em]">
        {MESSAGES.map((message, index) => (
          <li key={message} className={`${index === 0 ? 'flex' : 'hidden sm:flex'} items-center gap-6`}>
            {index > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-gold" />}
            <span>{message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
