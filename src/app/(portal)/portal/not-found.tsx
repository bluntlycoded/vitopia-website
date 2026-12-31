import { at } from "@/lib/portal";
import Link from "@/components/shared/Link";
import "./portal.css";
export default function NotFound() { return <div className="site portal"><main className="page"><section className="sheet"><h1>This page does not exist</h1><p>Check the address, or start again from the first page.</p><Link className="btn" href={at("/")}>Go to the first page</Link></section></main></div>; }
