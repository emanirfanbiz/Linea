import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { FOOTER_COLUMNS } from '../../config/nav.js';
import { EASE } from '../../lib/motion.js';
import { underlineLink } from '../../lib/classes.js';
import Wordmark from './Wordmark.jsx';
import NewsletterForm from './NewsletterForm.jsx';

// Oxblood footer with the big outlined wordmark (M9). The newsletter field
// arrives in Phase 9 together with its backend. Links without a page yet
// render as plain text.
export default function Footer() {
  return (
    <footer data-surface="dark" className="overflow-hidden bg-oxblood text-white">
      <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-16 lg:px-10">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Wordmark />
            <p className="mt-4 text-[15px] leading-relaxed text-rose">
              Fine-line jewelry in gold vermeil and sterling silver, made to be worn every day.
            </p>
            <p className="t-caption mt-8 text-rose">Join the list</p>
<NewsletterForm className="mt-3" />
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="t-caption text-rose">{column.title}</h2>
              <ul className="mt-5 space-y-2.5 text-[14px]">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link to={link.to} className={underlineLink}>
                        {link.label}
                      </Link>
                    ) : (
                      <span className="text-rose/60">{link.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="mt-16 border-t border-white/10 pt-6 text-[13px] text-rose/80">
          © {new Date().getFullYear()} LINEA. Photos from Unsplash.
        </p>
      </div>

      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
        <motion.p
          initial={{ y: '40%' }}
          whileInView={{ y: '0%' }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: EASE }}
          className="outline-wordmark text-center font-extrabold leading-[0.8] tracking-tight"
          style={{ fontSize: 'clamp(6rem, 24vw, 22rem)' }}
        >
          LINEA
        </motion.p>
      </div>
    </footer>
  );
}
