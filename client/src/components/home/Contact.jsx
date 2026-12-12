const field =
  'peer w-full border border-black/20 bg-white px-3 pb-2 pt-6 text-base text-black sm:text-sm placeholder-transparent focus:border-black';
const label =
  'pointer-events-none absolute left-3 top-4 origin-left text-sm text-black/60 transition-transform duration-300 ease-linea peer-focus:-translate-y-3 peer-focus:scale-75 peer-[:not(:placeholder-shown)]:-translate-y-3 peer-[:not(:placeholder-shown)]:scale-75';
const underline =
  'pointer-events-none absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-signal transition-transform duration-300 ease-linea peer-focus:scale-x-100';

function Info({ title, children }) {
  return (
    <div>
      <p className="t-caption text-rose">{title}</p>
      <p className="mt-1 text-[15px]">{children}</p>
    </div>
  );
}

export default function Contact() {
  function handleSubmit(e) {
    e.preventDefault();
    // Phase 9: POST /api/contact with honeypot + Turnstile
  }

  return (
    <section id="contact" data-surface="dark" className="bg-oxblood text-white">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-16 sm:py-24 lg:grid-cols-2 lg:gap-12 lg:px-10 lg:py-32">        <div>
          <p className="t-caption mb-3 text-gold">Contact</p>
          <h2 className="t-display">
            Questions about
            <br />a piece?
          </h2>
          <p className="mt-6 max-w-md text-rose">
            Sizing, gifting, custom requests or an order update. Send us a note and we reply within one working day.
          </p>
          <div className="mt-8 space-y-5">
            <Info title="Email">hello@linea.com</Info>
            <Info title="Hours">Mon to Fri, 9:00 to 18:00</Info>
            <Info title="Studio">Your city, by appointment</Info>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white p-6 text-black lg:p-8">
          <h3 className="t-sub mb-6">Send us a message</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="relative">
              <input id="c-name" name="name" type="text" required maxLength={80} placeholder=" " autoComplete="name" className={field} />
              <label htmlFor="c-name" className={label}>Name</label>
              <span aria-hidden="true" className={underline} />
            </div>
            <div className="relative">
              <input id="c-email" name="email" type="email" required maxLength={120} placeholder=" " autoComplete="email" className={field} />
              <label htmlFor="c-email" className={label}>Email</label>
              <span aria-hidden="true" className={underline} />
            </div>
          </div>
          <div className="relative mt-4">
            <select id="c-topic" name="topic" defaultValue="order" className={field}>
              <option value="order">Order or delivery</option>
              <option value="sizing">Sizing</option>
              <option value="gifting">Gifting</option>
              <option value="custom">Custom request</option>
            </select>
            <label htmlFor="c-topic" className="pointer-events-none absolute left-3 top-4 origin-left -translate-y-3 scale-75 text-sm text-black/60">
              Topic
            </label>
          </div>
          <div className="relative mt-4">
            <textarea id="c-message" name="message" required maxLength={1000} rows={5} placeholder=" " className={field} />
            <label htmlFor="c-message" className={label}>Message</label>
            <span aria-hidden="true" className={underline} />
          </div>
          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[16rem] text-xs text-black/60">We only use your details to reply to this message.</p>
            <button type="submit" className="t-caption group relative w-full overflow-hidden rounded-full bg-signal px-7 py-3 text-white sm:w-auto">
              <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-crimson transition-transform duration-500 ease-linea group-hover:scale-x-100" />
              <span className="relative">Send message →</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}