import localFont from "next/font/local";
import { TranslatedLanding } from "../../components/translated-landing";

const display = localFont({
	src: "../fonts/kowrap-display.woff2",
	variable: "--landing-display",
	weight: "100 900",
	display: "swap",
	adjustFontFallback: false,
});

const Page = () => <TranslatedLanding locale="ko" displayClass={display.variable} />;

export default Page;
