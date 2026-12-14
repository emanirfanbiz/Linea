import ContactForm from './ContactForm.jsx';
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

        <ContactForm />
      </div>
    </section>
  );
}