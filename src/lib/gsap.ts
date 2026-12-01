"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

let registered = false;

export function registerGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.config({ nullTargetWarn: false });
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
  if (process.env.NODE_ENV === "development") {
    // Apenas em desenvolvimento: facilita inspeção/QA das animações no console.
    (window as unknown as { gsap: typeof gsap }).gsap = gsap;
  }
}

registerGsap();

export { gsap, ScrollTrigger, SplitText };

/** Easing exponencial usado em toda a marca. */
export const EASE_OUT = "expo.out";
export const EASE_IN_OUT = "expo.inOut";
