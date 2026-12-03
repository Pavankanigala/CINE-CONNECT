import React from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard, Globe, Mail, MapPin, MessageCircle, Phone, ShieldAlert, User } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/10 bg-[#060608] text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-black">
                <Clapperboard className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold tracking-wider text-white">
                CINE<span className="text-gold-400">CONNECT</span>
              </span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-zinc-400">
              India&apos;s dedicated film and entertainment talent marketplace connecting verified
              actors, technicians, musicians, and filmmakers with production houses and casting
              directors.
            </p>
            <div className="flex items-start gap-2.5 rounded-xl border border-gold-500/20 bg-gold-500/5 p-3 text-xs text-zinc-300">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              <span>
                Basic talent registration is always free. CineConnect verifies recruiters and
                moderates casting calls to prevent scams, and never guarantees employment or film
                roles.
              </span>
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-widest text-white">
              Marketplace
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/discover" className="hover:text-gold-400">
                  Discover Film Talent
                </Link>
              </li>
              <li>
                <Link to="/opportunities" className="hover:text-gold-400">
                  Latest Casting Calls
                </Link>
              </li>
              <li>
                <Link to="/productions" className="hover:text-gold-400">
                  Registered Productions
                </Link>
              </li>
              <li>
                <Link to="/register?role=talent" className="hover:text-gold-400">
                  Register as Talent (Free)
                </Link>
              </li>
              <li>
                <Link to="/register?role=recruiter" className="hover:text-gold-400">
                  Hire Film Crew &amp; Cast
                </Link>
              </li>
              <li>
                <Link to="/plans" className="hover:text-gold-400">
                  Spotlight &amp; Studio Plans
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-widest text-white">
              Contact &amp; Social
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2 text-zinc-200 font-medium">
                <User className="h-4 w-4 shrink-0 text-gold-400" />
                <span>Pavankumar Kanigala</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-gold-400" />
                <a href="tel:+918919300472" className="hover:text-gold-400">
                  +918919300472
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-gold-400" />
                <a href="mailto:pavankumar.k277@gmail.com" className="break-all hover:text-gold-400">
                  pavankumar.k277@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-gold-400" />
                <span>Film Nagar, Hyderabad &amp; Andheri West, Mumbai</span>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 shrink-0 text-gold-400" />
                <div className="flex gap-3">
                  <a href="#instagram" onClick={(e) => e.preventDefault()} className="hover:text-gold-400">
                    Instagram
                  </a>
                  <a href="#youtube" onClick={(e) => e.preventDefault()} className="hover:text-gold-400">
                    YouTube
                  </a>
                  <a href="#linkedin" onClick={(e) => e.preventDefault()} className="hover:text-gold-400">
                    LinkedIn
                  </a>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-zinc-500 md:flex-row">
          <div>
            <p>&copy; {new Date().getFullYear()} CineConnect Entertainment Marketplace. All rights reserved.</p>
            <p className="mt-1">Protected Contact Privacy &bull; Zero-Scam Casting Moderation</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://wa.me/918919300472?text=Hi%20Pavankumar%2C%20I%20need%20support%20on%20CineConnect."
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Support
            </a>
            <a
              href="mailto:pavankumar.k277@gmail.com?subject=CineConnect%20Support"
              className="gold-button inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
            >
              <Mail className="h-4 w-4" />
              Email Support
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
