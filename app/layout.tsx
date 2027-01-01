import { Metadata }  from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { inter, manrope } from "@/app/ui/fonts";
import "@/app/globals.css";
import Header from "@/app/ui/header/header";
import Footer from "./ui/footer/Footer";
import CookieBanner from "@/app/ui/CookieBanner";


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "cyrillic"],
});

export const metadata:  Metadata = {
  title: {
		template: "%s | Green Pato",
		default: "Green Pato",
	},
  description: "Official website of Green Pato"
};

export default function RootLayout({
  children,
	modal, // This corresponds to the @modal folder
  modalCheckout,
}: {
  children: React.ReactNode;
	modal: React.ReactNode;
  modalCheckout: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className={`${manrope.className} antialiased text-base font-normal`}>
        <Header />
          <main className="flex justify-center w-full pt-72 lg:pt-44">
            {children}
          </main>
					{modal} 
          {modalCheckout}
				<Footer />
        <CookieBanner />
      </body>
    </html>
  );
}
