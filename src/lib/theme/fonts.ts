import { Anek_Latin, Forum, Hind, Laila, Mukta, Rozha_One, Shrikhand, Yatra_One } from "next/font/google";

// All eight are declared, but preload is off: the browser only downloads the ones the active theme uses.
const shrikhand = Shrikhand({ weight: "400", subsets: ["latin"], variable: "--font-shrikhand", preload: false, display: "swap" });
const anek = Anek_Latin({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-anek", preload: false, display: "swap" });
const rozha = Rozha_One({ weight: "400", subsets: ["latin", "devanagari"], variable: "--font-rozha", preload: false, display: "swap" });
const mukta = Mukta({ weight: ["400", "600", "700"], subsets: ["latin", "latin-ext", "devanagari"], variable: "--font-mukta", preload: false, display: "swap" });
const forum = Forum({ weight: "400", subsets: ["latin"], variable: "--font-forum", preload: false, display: "swap" });
const hind = Hind({ weight: ["400", "500", "600"], subsets: ["latin", "latin-ext"], variable: "--font-hind", preload: false, display: "swap" });
const yatra = Yatra_One({ weight: "400", subsets: ["latin"], variable: "--font-yatra", preload: false, display: "swap" });
const laila = Laila({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-laila", preload: false, display: "swap" });
export const fontVariables = [shrikhand, anek, rozha, mukta, forum, hind, yatra, laila].map((f) => f.variable).join(" ");
