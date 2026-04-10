import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { Inter } from "next/font/google";
import Head from "next/head";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={`${inter.variable} ${inter.className} font-sans`}>
      <Head>
        <title>Loom</title>
        <meta name="application-name" content="Loom" />
      </Head>
      <Component {...pageProps} />
    </div>
  );
}
