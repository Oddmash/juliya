import Link from "next/link";
import InteractiveContent from "../../dist/mdx/interactive.js";
import fixture from "../../dist/mdx/owned.json";
import { Matrix } from "./matrix.js";
import "./matrix.css";

const Page = () => <main>
  <Matrix html={fixture.html}><InteractiveContent /></Matrix>
  <Link id="other-route" href="/mdx-matrix/other">Other route</Link>
</main>;

export default Page;

