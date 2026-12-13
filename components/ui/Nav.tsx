"use client";
import { useEffect, useState } from "react";
import { CtaLabel } from "./CtaLabel";
import { Logo } from "./Logo";
import { Icon } from "./Icon";

const links = [
  ["#about", "About GCE"],
  ["#mentor", "Your Mentor"],
  ["#stories", "Student Stories"],
  ["#curriculum", "Curriculum"],
  ["#pricing", "Pricing"],
];

export function Nav({ minimal = false }: { minimal?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`nav${scrolled ? " scrolled" : ""}`}>
      <div className="container">
        <Logo href={minimal ? "/" : "#top"} />
        {!minimal && (
          <>
            <ul className="nav-links">
              {links.map(([h, l]) => (
                <li key={h}>
                  <a href={h}>{l}</a>
                </li>
              ))}
            </ul>
            <a href="/enroll" className="btn btn-primary" data-cta="header_get_enrolled">
              <CtaLabel short>Apply Now</CtaLabel> <Icon name="arrow" />
            </a>
          </>
        )}
        {minimal && (
          <span className="secure-note">
            <Icon name="lock" /> Secure enrollment
          </span>
        )}
      </div>
    </header>
  );
}

export function StickyCta() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => {
      const hero = document.querySelector(".hero") as HTMLElement | null;
      // Follows the reader from the end of the hero all the way down (desktop and mobile).
      const past = hero ? window.scrollY > hero.offsetTop + hero.offsetHeight * 0.6 : window.scrollY > 500;
      setShow(past);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className={`sticky-cta${show ? " show" : ""}`} aria-hidden={!show}>
      <div>
        <b>GCE Batch 10</b>
        <small>Starts Saturday, 9 January 2027</small>
      </div>
      <a href="/enroll" className="btn btn-primary" data-cta="sticky_apply" tabIndex={show ? 0 : -1}>
        <CtaLabel short>Apply Now</CtaLabel>
      </a>
    </div>
  );
}
