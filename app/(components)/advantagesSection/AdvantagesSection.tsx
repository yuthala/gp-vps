"use client";

import { Advantages } from "../../lib/definitions";
import Heading from "../../ui/Heading";
import Link from "next/link";

const cards: Advantages[] = [
	{iconSrc: '/advantagesSection/adv-1.svg', iconWidth: 40, iconHeight: 40, heading: 'Собственное производство', description: (
		<>
			Мы являемся производителем. Многие люди уже оценили качество нашей продукции и стали нашими постоянными покупателями. На этом сайте вы можете приобрести продукцию <span style={{color: 'var(--secondary)'}}>green pato</span> без посредников, напрямую.
		</>
	)},
	{iconSrc: '/advantagesSection/adv-2.svg', iconWidth: 48, iconHeight: 48, heading: 'Удобная доставка по РФ', description: 'Оперативно и бережно доставим ваш заказ в любой регион России через сервис Яндекс Доставка. На этапе оформления заказа укажите удобный вам ПВЗ Яндекс - мы сразу покажем расчет стоимости доставки и сроки. Покупайте быстро и удобно с сервисом Яндекс Доставка!'},
	{iconSrc: '/advantagesSection/adv-3.svg', iconWidth: 40, iconHeight: 40, heading: 'Широкий ассортимент', description: (
      <>
        В нашем ассортименте вы найдете лучшие сорта чеснока, лука и шалота. 
        Год от года ассортимент может быть различным. 
        С актуальным ассортиментом вы можете ознакомиться в {' '}
        <Link href="/catalog" className=" underline hover:text-(--secondary)">
          Каталоге
        </Link>.
      </>
    )},
	{iconSrc: '/advantagesSection/adv-4.svg', iconWidth: 30, iconHeight: 30, heading: 'Больше - выгоднее', description: 'У нас можно приобрести небольшие упаковки, если вы хотите познакомиться с нашей продукцией. Чем больше упаковка, тем более выгодна для вас покупка. Покупайте больше по выгодной цене!'}
]

export default function AdvantagesSection() {
  return (
    <section className="flex justify-center w-full pb-16">
      <div className="max-w-6xl mx-auto px-4">
        <Heading level={2} className="advantages-heading pb-4 sm:pb-8 lg:pb-12">Здесь вы можете приобрести оригинальную продукцию <span className="text-3xl lg:text-4xl lowercase font-bold text-(--secondary)">green pato</span></Heading>

				<div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 text-foreground font-light text-lg leading-[1.3] auto-rows-fr">
						{cards.map((card) => {
								return (
										<div key={card.heading} className="p-4 border border-gray-400 rounded flex flex-col items-center text-center"> 
												<img src={card.iconSrc} alt={`Icon advantage ${card.heading}`} width={card.iconWidth ?? 40} height={card.iconHeight ?? 40} className="mb-4" />
												<Heading level={4} className="py-2">{card.heading}</Heading>
												<p className="advantages-text mt-2">{card.description}</p>
										</div>
								)
						})}
				</div>
      </div>
    </section>
  );
}
